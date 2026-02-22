"""Mock interview AI service.

Manages the lifecycle of AI-driven mock interview sessions:
  - Starting an interview (picks a problem, generates opening message)
  - Processing user messages (template-based responses)
  - Ending an interview (generates feedback and scores)

All AI responses are template-based for now (no Claude API calls).
"""

from __future__ import annotations

import logging
import random
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.mock_interview import MockInterview
from models.problem import Problem
from models.topic import Topic

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Template constants
# ---------------------------------------------------------------------------

_OPENING_TEMPLATE = (
    "Welcome to your mock {company_style}-style interview! I'm your interviewer today.\n\n"
    "Let's start with a {difficulty} problem about {topic}.\n\n"
    "**Problem: {problem_title}**\n\n"
    "{problem_description}\n\n"
    "Take a moment to understand the problem. When you're ready, walk me through your initial approach."
)

_CLARIFICATION_RESPONSES = [
    "Great question! {clarification}\n\nDoes that help clarify things? Go ahead and walk me through how you'd approach this.",
    "Sure, let me clarify. {clarification}\n\nNow, with that in mind, how would you start tackling this problem?",
    "That's a good clarification to ask -- interviewers appreciate that. {clarification}\n\nHow does this change your thinking about the approach?",
]

_APPROACH_RESPONSES = [
    (
        "Good thinking! I like that you're considering {approach_summary}. "
        "A few follow-up questions:\n\n"
        "1. What's the time complexity of this approach?\n"
        "2. Can you think of any edge cases that might break it?\n"
        "3. Is there a way to optimize the space usage?\n\n"
        "Take your time and think through these."
    ),
    (
        "Interesting approach! You're on the right track with {approach_summary}. "
        "Let me push you a bit further:\n\n"
        "- How would this handle an empty input?\n"
        "- What if the input is very large? Would your approach still be efficient?\n"
        "- Could you walk me through a small example step by step?\n\n"
        "Feel free to think out loud."
    ),
    (
        "That's a solid start! I can see you're thinking about {approach_summary}. "
        "Before you start coding, let's make sure we've covered the basics:\n\n"
        "- What data structure would be most appropriate here?\n"
        "- Have you considered the trade-offs between time and space?\n"
        "- Can you identify the key insight that makes this problem tractable?\n\n"
        "When you're ready, go ahead and start coding your solution."
    ),
]

_CODE_FEEDBACK_RESPONSES = [
    (
        "Thanks for sharing your code! Here are my observations:\n\n"
        "**Strengths:**\n"
        "- Your code is readable and well-structured\n"
        "- Good variable naming conventions\n\n"
        "**Areas for improvement:**\n"
        "- Consider handling edge cases more explicitly\n"
        "- Think about whether you can optimize the inner loop\n"
        "- Adding comments for complex logic would help readability\n\n"
        "Would you like to walk me through how your code handles the example cases?"
    ),
    (
        "I can see your solution taking shape. Let me give you some feedback:\n\n"
        "**What's working well:**\n"
        "- The overall logic flow makes sense\n"
        "- You've chosen a reasonable data structure\n\n"
        "**Things to consider:**\n"
        "- What happens with duplicate values in the input?\n"
        "- Is there a potential off-by-one error in your loop bounds?\n"
        "- Could you reduce the number of passes through the data?\n\n"
        "Try running through the examples mentally to verify your solution."
    ),
    (
        "Nice work on the implementation! Let me share some thoughts:\n\n"
        "**Positives:**\n"
        "- Clean code structure\n"
        "- Good use of built-in functions\n\n"
        "**Suggestions:**\n"
        "- Consider what your function returns for invalid input\n"
        "- Think about memory allocation -- are there any unnecessary copies?\n"
        "- The time complexity looks good, but double-check the space complexity\n\n"
        "How confident are you in the correctness of this solution?"
    ),
]

_GENERAL_RESPONSES = [
    (
        "That's an interesting point. In a real interview, it's great that you're "
        "thinking out loud like this -- it helps the interviewer understand your "
        "thought process.\n\n"
        "Can you elaborate on that idea? How would you implement it concretely?"
    ),
    (
        "I appreciate you sharing your thinking. Let me push you a bit:\n\n"
        "- What's the key constraint in this problem?\n"
        "- How does your current thinking address that constraint?\n"
        "- Are there any alternative approaches you've considered?\n\n"
        "Remember, there's often more than one valid approach."
    ),
    (
        "Good communication! In interviews, explaining your reasoning is just as "
        "important as the final solution.\n\n"
        "Let's keep going -- can you start translating your approach into code? "
        "Don't worry about getting it perfect on the first try."
    ),
]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _classify_message(message: str) -> str:
    """Classify a user message into a category for response selection.

    Returns one of: ``clarification``, ``approach``, ``code``, ``general``.
    """
    lower = message.lower().strip()

    # Check for code -- look for typical code patterns
    code_indicators = [
        "def ", "function ", "class ", "for ", "while ", "if ",
        "return ", "import ", "const ", "let ", "var ", "=>",
        "```", "int ", "void ", "public ", "private ",
    ]
    if any(indicator in message for indicator in code_indicators):
        return "code"

    # Check for clarification questions
    question_indicators = [
        "can i", "can we", "is it", "are there", "what if",
        "does the", "do we", "should i", "would it", "how about",
        "clarif", "question", "assume", "constraint",
        "what does", "what is", "what are", "how many",
    ]
    if lower.endswith("?") or any(q in lower for q in question_indicators):
        return "clarification"

    # Check for approach descriptions
    approach_indicators = [
        "approach", "i would", "i'll", "i think", "my idea",
        "first", "then", "step", "algorithm", "strategy",
        "brute force", "optimize", "use a", "we can", "we could",
        "hash", "sort", "iterate", "traverse", "recurse",
        "dynamic programming", "two pointer", "sliding window",
        "binary search", "bfs", "dfs", "stack", "queue",
        "time complexity", "space complexity", "o(n)", "o(log",
    ]
    if any(a in lower for a in approach_indicators):
        return "approach"

    return "general"


def _extract_approach_summary(message: str) -> str:
    """Extract a brief summary phrase from the user's approach description."""
    lower = message.lower()

    # Look for specific algorithm / data structure mentions
    patterns = [
        (r"hash\s*(?:map|table|set)", "a hash-based approach"),
        (r"two\s*pointer", "a two-pointer technique"),
        (r"sliding\s*window", "a sliding window approach"),
        (r"binary\s*search", "a binary search approach"),
        (r"dynamic\s*programming|dp\b", "dynamic programming"),
        (r"brute\s*force", "a brute-force approach first"),
        (r"sort", "sorting as a preprocessing step"),
        (r"recursi", "a recursive approach"),
        (r"stack", "a stack-based approach"),
        (r"queue|bfs", "a BFS/queue-based approach"),
        (r"dfs|depth.first", "a depth-first traversal"),
        (r"greedy", "a greedy strategy"),
        (r"trie", "a trie-based approach"),
        (r"graph", "modeling this as a graph problem"),
    ]
    for pattern, summary in patterns:
        if re.search(pattern, lower):
            return summary

    return "this direction"


def _generate_clarification(problem_description: str) -> str:
    """Generate a generic clarification based on the problem."""
    clarifications = [
        "Yes, you can assume the input will always be valid unless stated otherwise.",
        "The problem guarantees at least one valid solution exists.",
        "You should handle edge cases like empty inputs gracefully.",
        "The input constraints are as stated in the problem description. "
        "Focus on finding an efficient solution within those bounds.",
    ]
    return random.choice(clarifications)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

async def start_interview(
    db: AsyncSession,
    user_id: str,
    company_style: str = "General",
    difficulty: str = "Medium",
    topic: str = "Arrays",
) -> Dict[str, Any]:
    """Start a new mock interview session.

    1. Pick a random problem matching the criteria from the DB.
    2. Create a ``MockInterview`` record.
    3. Generate the interviewer's opening message (template-based).
    4. Store the opening in the conversation JSONB.
    5. Return the interview id and opening message.

    Parameters
    ----------
    db : AsyncSession
    user_id : str
    company_style : str
    difficulty : str
    topic : str

    Returns
    -------
    dict  ``{"interview_id": str, "opening_message": str, "problem_title": str}``
    """
    # ---- 1. Find a matching problem --------------------------------
    stmt = select(Problem)

    if difficulty:
        stmt = stmt.where(Problem.difficulty.ilike(difficulty))

    if topic and topic.lower() != "any":
        stmt = stmt.join(Problem.topic).where(
            func.lower(Topic.name) == topic.lower()
        )

    result = await db.execute(stmt)
    problems = result.scalars().unique().all()

    # Fallback: if no exact match, try without topic filter
    if not problems:
        stmt_fallback = select(Problem)
        if difficulty:
            stmt_fallback = stmt_fallback.where(
                Problem.difficulty.ilike(difficulty)
            )
        result_fb = await db.execute(stmt_fallback)
        problems = result_fb.scalars().unique().all()

    # Final fallback: any problem
    if not problems:
        result_any = await db.execute(select(Problem))
        problems = result_any.scalars().unique().all()

    if not problems:
        # No problems in the DB at all -- use a placeholder
        selected_problem = None
        problem_id = None
        problem_title = f"Sample {topic} Problem"
        problem_description = (
            f"Given a {topic.lower()}-related challenge, find an efficient "
            "solution that handles all edge cases.\n\n"
            "Example:\n"
            "  Input: [1, 2, 3, 4, 5]\n"
            "  Output: Depends on the specific problem\n\n"
            "Constraints:\n"
            "  - 1 <= n <= 10^5\n"
            "  - Elements can be positive or negative integers"
        )
    else:
        selected_problem = random.choice(problems)
        problem_id = selected_problem.id
        problem_title = selected_problem.title
        problem_description = selected_problem.description or (
            f"Solve this {difficulty.lower()} {topic.lower()} problem efficiently."
        )

    # ---- 2. Generate opening message --------------------------------
    opening_message = _OPENING_TEMPLATE.format(
        company_style=company_style,
        difficulty=difficulty.lower(),
        topic=topic.lower(),
        problem_title=problem_title,
        problem_description=problem_description,
    )

    # ---- 3. Create MockInterview record -----------------------------
    conversation: List[Dict[str, str]] = [
        {
            "role": "interviewer",
            "content": opening_message,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    ]

    interview = MockInterview(
        user_id=uuid.UUID(user_id),
        company_style=company_style,
        difficulty=difficulty,
        topic=topic,
        problem_id=problem_id,
        status="in_progress",
        conversation=conversation,
    )
    db.add(interview)
    await db.flush()

    return {
        "interview_id": str(interview.id),
        "opening_message": opening_message,
        "problem_title": problem_title,
    }


async def process_message(
    db: AsyncSession,
    interview_id: str,
    user_id: str,
    message: str,
) -> Dict[str, Any]:
    """Process a user message during an active interview.

    1. Load the interview.
    2. Append the user message to the conversation.
    3. Generate a template-based AI response.
    4. Return the AI response.

    Parameters
    ----------
    db : AsyncSession
    interview_id : str
    user_id : str
    message : str

    Returns
    -------
    dict  ``{"response": str, "message_type": str}``
    """
    # ---- 1. Load interview -----------------------------------------
    stmt = select(MockInterview).where(
        MockInterview.id == uuid.UUID(interview_id),
        MockInterview.user_id == uuid.UUID(user_id),
    )
    result = await db.execute(stmt)
    interview = result.scalar_one_or_none()

    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found.",
        )

    if interview.status != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This interview has already ended.",
        )

    # ---- 2. Classify the message and generate response ---------------
    message_type = _classify_message(message)
    problem_desc = ""
    if interview.conversation:
        # Extract problem description from the opening message
        opening = interview.conversation[0].get("content", "")
        problem_desc = opening

    if message_type == "clarification":
        clarification = _generate_clarification(problem_desc)
        template = random.choice(_CLARIFICATION_RESPONSES)
        ai_response = template.format(clarification=clarification)

    elif message_type == "approach":
        approach_summary = _extract_approach_summary(message)
        template = random.choice(_APPROACH_RESPONSES)
        ai_response = template.format(approach_summary=approach_summary)

    elif message_type == "code":
        ai_response = random.choice(_CODE_FEEDBACK_RESPONSES)

    else:
        ai_response = random.choice(_GENERAL_RESPONSES)

    # ---- 3. Update conversation -------------------------------------
    now_iso = datetime.now(timezone.utc).isoformat()
    conversation = list(interview.conversation or [])
    conversation.append({
        "role": "user",
        "content": message,
        "timestamp": now_iso,
    })
    conversation.append({
        "role": "interviewer",
        "content": ai_response,
        "timestamp": now_iso,
    })

    interview.conversation = conversation
    # Force SQLAlchemy to detect the JSONB mutation
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(interview, "conversation")

    await db.flush()

    return {
        "response": ai_response,
        "message_type": message_type,
    }


async def submit_code(
    db: AsyncSession,
    interview_id: str,
    user_id: str,
    code: str,
    language: str = "python",
) -> Dict[str, Any]:
    """Handle a code submission during the interview.

    Runs the code through the code executor (if available) and provides
    AI feedback on the submission.

    Parameters
    ----------
    db : AsyncSession
    interview_id : str
    user_id : str
    code : str
    language : str

    Returns
    -------
    dict  ``{"response": str, "execution_result": dict | None}``
    """
    # ---- Load interview ---------------------------------------------
    stmt = select(MockInterview).where(
        MockInterview.id == uuid.UUID(interview_id),
        MockInterview.user_id == uuid.UUID(user_id),
    )
    result = await db.execute(stmt)
    interview = result.scalar_one_or_none()

    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found.",
        )

    if interview.status != "in_progress":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This interview has already ended.",
        )

    # ---- Try to execute the code ------------------------------------
    execution_result = None
    try:
        from services.code_executor import execute_code

        # Get test cases from the problem if available
        test_cases: List[Dict[str, Any]] = []
        if interview.problem_id:
            prob_stmt = select(Problem).where(Problem.id == interview.problem_id)
            prob_result = await db.execute(prob_stmt)
            problem = prob_result.scalar_one_or_none()
            if problem and problem.examples:
                # Convert examples to test cases format
                for ex in problem.examples:
                    if isinstance(ex, dict) and "input" in ex and "expected" in ex:
                        test_cases.append({
                            "input": ex["input"],
                            "expected": ex["expected"],
                        })

        if test_cases:
            execution_result = execute_code(language, code, test_cases)
    except Exception as exc:
        logger.warning("Code execution failed: %s", exc)
        execution_result = None

    # ---- Generate AI feedback on the code ---------------------------
    code_review = random.choice(_CODE_FEEDBACK_RESPONSES)

    if execution_result:
        exec_status = execution_result.get("status", "unknown")
        passed = execution_result.get("test_cases_passed", 0)
        total = execution_result.get("test_cases_total", 0)

        if exec_status == "accepted":
            code_review = (
                f"Your solution passed all {total} test cases -- great work!\n\n"
                f"**Execution time:** {execution_result.get('runtime_ms', 'N/A')}ms\n\n"
                "Let me give you some additional feedback:\n\n"
                "**Strengths:**\n"
                "- Correct solution that handles all test cases\n"
                "- Good approach to the problem\n\n"
                "**Things to discuss:**\n"
                "- Can you explain the time and space complexity?\n"
                "- Are there alternative approaches you considered?\n"
                "- How would you handle follow-up questions from the interviewer?"
            )
        elif exec_status == "wrong_answer":
            code_review = (
                f"Your solution passed {passed}/{total} test cases. "
                "Let's think about what might be going wrong.\n\n"
                "**Suggestions:**\n"
                "- Walk through a failing test case step by step\n"
                "- Check your boundary conditions\n"
                "- Consider edge cases you might have missed\n\n"
                "Would you like to try debugging? Take another look at your code."
            )
        elif exec_status == "runtime_error":
            stderr = execution_result.get("stderr", "")
            code_review = (
                f"Your code encountered a runtime error:\n\n"
                f"```\n{stderr}\n```\n\n"
                "This is common during interviews. Take a deep breath and:\n"
                "1. Read the error message carefully\n"
                "2. Identify which line is causing the issue\n"
                "3. Think about what input might trigger this error\n\n"
                "Go ahead and fix it -- you've got this!"
            )
        elif exec_status == "time_limit":
            code_review = (
                "Your solution exceeded the time limit. This usually means "
                "the algorithm's time complexity is too high for the input size.\n\n"
                "**Consider:**\n"
                "- Is there a more efficient data structure you could use?\n"
                "- Can you eliminate any nested loops?\n"
                "- Would a different algorithmic approach bring the complexity down?\n\n"
                "Think about how to optimize, then try again."
            )

    # ---- Update conversation ----------------------------------------
    now_iso = datetime.now(timezone.utc).isoformat()
    conversation = list(interview.conversation or [])
    conversation.append({
        "role": "user",
        "content": f"[Code submission in {language}]\n```{language}\n{code}\n```",
        "timestamp": now_iso,
    })
    conversation.append({
        "role": "interviewer",
        "content": code_review,
        "timestamp": now_iso,
    })

    interview.conversation = conversation
    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(interview, "conversation")

    await db.flush()

    return {
        "response": code_review,
        "execution_result": execution_result,
    }


async def end_interview(
    db: AsyncSession,
    interview_id: str,
    user_id: str,
) -> Dict[str, Any]:
    """End an interview and generate feedback.

    1. Generate template-based feedback with scores.
    2. Update the interview status to ``completed``.
    3. Return the feedback object.

    Parameters
    ----------
    db : AsyncSession
    interview_id : str
    user_id : str

    Returns
    -------
    dict  Feedback object with scores and detailed text.
    """
    # ---- Load interview ---------------------------------------------
    stmt = select(MockInterview).where(
        MockInterview.id == uuid.UUID(interview_id),
        MockInterview.user_id == uuid.UUID(user_id),
    )
    result = await db.execute(stmt)
    interview = result.scalar_one_or_none()

    if interview is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found.",
        )

    if interview.status == "completed":
        # Already completed -- return existing feedback
        return {
            "overall_score": interview.overall_score,
            "feedback": interview.feedback,
        }

    # ---- Calculate duration -----------------------------------------
    duration_seconds = None
    if interview.conversation and len(interview.conversation) >= 2:
        try:
            start_time = datetime.fromisoformat(
                interview.conversation[0].get("timestamp", "")
            )
            end_time = datetime.now(timezone.utc)
            duration_seconds = int((end_time - start_time).total_seconds())
        except (ValueError, TypeError):
            duration_seconds = None

    # ---- Count messages to assess engagement -------------------------
    conversation = interview.conversation or []
    user_messages = [m for m in conversation if m.get("role") == "user"]
    message_count = len(user_messages)

    # Determine if code was submitted
    code_submitted = any(
        "[Code submission" in m.get("content", "")
        for m in user_messages
    )

    # ---- Generate scores (weighted random for now) -------------------
    # More engagement and code submission lead to slightly higher scores
    base = 5
    engagement_bonus = min(message_count, 4)  # up to +4 for engagement
    code_bonus = 1 if code_submitted else 0

    approach_score = min(10, max(1, base + random.randint(0, engagement_bonus)))
    code_quality_score = min(10, max(1, base + random.randint(0, engagement_bonus) + code_bonus))
    communication_score = min(10, max(1, base + random.randint(0, engagement_bonus)))
    problem_solving_score = min(10, max(1, base + random.randint(0, engagement_bonus)))

    overall_score = round(
        (approach_score + code_quality_score + communication_score + problem_solving_score) / 4
    )
    # Clamp to 5-8 range as specified
    overall_score = max(5, min(8, overall_score))

    # ---- Generate detailed feedback text ----------------------------
    if overall_score >= 7:
        performance_label = "Strong Performance"
        performance_summary = (
            "You demonstrated a solid understanding of the problem and communicated "
            "your thought process effectively. Your approach was well-reasoned and "
            "you showed good problem-solving instincts."
        )
    elif overall_score >= 6:
        performance_label = "Good Performance"
        performance_summary = (
            "You showed a decent grasp of the problem and made progress toward a solution. "
            "With a bit more practice on structuring your approach and communicating your "
            "thought process, you'll be in great shape."
        )
    else:
        performance_label = "Needs Improvement"
        performance_summary = (
            "You made an effort to tackle the problem, but there's room for improvement "
            "in your approach and communication. Focus on breaking problems down into "
            "smaller steps and verbalizing your thinking as you go."
        )

    strengths = []
    improvements = []

    if communication_score >= 6:
        strengths.append("Good communication -- you explained your thinking clearly")
    else:
        improvements.append("Practice thinking out loud and explaining your approach step by step")

    if approach_score >= 6:
        strengths.append("Solid problem-solving approach with logical reasoning")
    else:
        improvements.append("Work on identifying the right data structures and patterns more quickly")

    if code_quality_score >= 6:
        strengths.append("Clean, readable code with good structure")
    else:
        improvements.append("Focus on writing cleaner code with better variable names and organization")

    if code_submitted:
        strengths.append("You submitted a code solution -- good follow-through")
    else:
        improvements.append("Try to always submit a code solution, even if it's not perfect")

    if message_count >= 3:
        strengths.append("Good engagement throughout the interview")
    else:
        improvements.append("Try to be more interactive -- ask questions and discuss trade-offs")

    # Ensure at least one item in each list
    if not strengths:
        strengths.append("You attempted the problem and engaged with the interviewer")
    if not improvements:
        improvements.append("Keep practicing to maintain and improve your skills")

    detailed_feedback = (
        f"## {performance_label}\n\n"
        f"{performance_summary}\n\n"
        f"### Strengths\n"
        + "\n".join(f"- {s}" for s in strengths)
        + "\n\n"
        f"### Areas for Improvement\n"
        + "\n".join(f"- {i}" for i in improvements)
        + "\n\n"
        f"### Tips for Next Time\n"
        "- Always start by restating the problem in your own words\n"
        "- Discuss multiple approaches before coding\n"
        "- Test your solution with examples before submitting\n"
        "- Manage your time -- don't spend too long on any one part\n"
        "- Ask clarifying questions when something is ambiguous"
    )

    feedback = {
        "overall_score": overall_score,
        "category_scores": {
            "approach": approach_score,
            "code_quality": code_quality_score,
            "communication": communication_score,
            "problem_solving": problem_solving_score,
        },
        "detailed_feedback": detailed_feedback,
        "performance_label": performance_label,
        "strengths": strengths,
        "improvements": improvements,
        "message_count": message_count,
        "code_submitted": code_submitted,
        "duration_seconds": duration_seconds,
    }

    # ---- Update the interview record --------------------------------
    interview.status = "completed"
    interview.overall_score = overall_score
    interview.feedback = feedback
    interview.duration_seconds = duration_seconds

    from sqlalchemy.orm.attributes import flag_modified
    flag_modified(interview, "feedback")

    await db.flush()

    return {
        "overall_score": overall_score,
        "feedback": feedback,
    }
