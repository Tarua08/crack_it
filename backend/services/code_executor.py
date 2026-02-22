"""Sandboxed code execution service.

Runs user-submitted code against test cases using subprocess with timeout
and restricted environment.  Only Python is supported for now; other
languages return a ``not_supported`` placeholder.
"""

from __future__ import annotations

import json
import subprocess
import tempfile
import textwrap
import time
from pathlib import Path
from typing import Any, Dict, List


def _build_python_harness(code: str, test_cases: List[Dict[str, Any]]) -> str:
    """Build a self-contained Python script that runs *code* against
    *test_cases* and prints a JSON result to stdout.

    Each test case is expected to have:
      - ``input``: the argument(s) to pass to ``Solution``'s first method.
      - ``expected``: the expected return value.

    The harness wraps the user code inside a try/except so that runtime errors
    are captured rather than crashing the subprocess.
    """
    test_cases_json = json.dumps(test_cases)

    harness = textwrap.dedent(f"""\
import json, sys, time

# ── User code ────────────────────────────────────────────────────────
{code}

# ── Test harness ─────────────────────────────────────────────────────
_test_cases = json.loads('''{test_cases_json}''')

def _run_tests():
    passed = 0
    total = len(_test_cases)
    results = []

    # Discover the callable – prefer a Solution class, fall back to the
    # first user-defined function.
    _callable = None
    _method_name = None

    if "Solution" in dir():
        _sol = Solution()
        # Pick the first public method
        for attr in dir(_sol):
            if not attr.startswith("_"):
                _callable = getattr(_sol, attr)
                _method_name = attr
                break

    if _callable is None:
        # Fall back: find the first user-defined function in globals
        import types
        for name, obj in list(globals().items()):
            if isinstance(obj, types.FunctionType) and not name.startswith("_"):
                _callable = obj
                _method_name = name
                break

    if _callable is None:
        print(json.dumps({{"error": "No callable function or Solution class found"}}))
        sys.exit(1)

    start = time.perf_counter_ns()

    for tc in _test_cases:
        inp = tc.get("input")
        expected = tc.get("expected")
        try:
            if isinstance(inp, list):
                actual = _callable(*inp)
            elif isinstance(inp, dict):
                actual = _callable(**inp)
            else:
                actual = _callable(inp)

            # Normalise for comparison (e.g. list vs tuple)
            ok = _normalize(actual) == _normalize(expected)
            if ok:
                passed += 1
            results.append({{"input": inp, "expected": expected, "actual": actual, "passed": ok}})
        except Exception as exc:
            results.append({{"input": inp, "expected": expected, "error": str(exc), "passed": False}})

    elapsed_ns = time.perf_counter_ns() - start
    elapsed_ms = int(elapsed_ns / 1_000_000)

    print(json.dumps({{
        "passed": passed,
        "total": total,
        "runtime_ms": elapsed_ms,
        "results": results,
    }}))


def _normalize(val):
    \"\"\"Recursively convert tuples to lists and sort lists of primitives for
    order-insensitive comparison where appropriate.\"\"\"
    if isinstance(val, tuple):
        val = list(val)
    if isinstance(val, list):
        return [_normalize(v) for v in val]
    if isinstance(val, dict):
        return {{k: _normalize(v) for k, v in val.items()}}
    return val


_run_tests()
""")
    return harness


def execute_code(
    language: str,
    code: str,
    test_cases: List[Dict[str, Any]],
    timeout: int = 10,
) -> Dict[str, Any]:
    """Execute *code* against *test_cases* and return a result dict.

    Parameters
    ----------
    language:
        Programming language (only ``"python"`` / ``"python3"`` supported).
    code:
        The raw source code submitted by the user.
    test_cases:
        A list of dicts, each with ``input`` and ``expected`` keys.
    timeout:
        Maximum wall-clock seconds before the process is killed.

    Returns
    -------
    dict with keys:
        - status: ``"accepted"`` | ``"wrong_answer"`` | ``"runtime_error"``
                  | ``"time_limit"`` | ``"not_supported"``
        - test_cases_passed: int
        - test_cases_total: int
        - runtime_ms: int | None
        - stderr: str | None  (only on error)
    """
    # ── Non-Python languages: placeholder ────────────────────────────
    if language not in ("python", "python3"):
        return {
            "status": "not_supported",
            "test_cases_passed": 0,
            "test_cases_total": len(test_cases),
            "runtime_ms": None,
            "stderr": f"Language '{language}' is not supported yet. Only Python execution is available.",
        }

    if not test_cases:
        return {
            "status": "accepted",
            "test_cases_passed": 0,
            "test_cases_total": 0,
            "runtime_ms": 0,
            "stderr": None,
        }

    harness = _build_python_harness(code, test_cases)

    # Write the harness to a temporary file and run it in a subprocess.
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".py", delete=False
    ) as tmp:
        tmp.write(harness)
        tmp_path = Path(tmp.name)

    # Restricted environment: strip most env vars, no network hints.
    restricted_env = {
        "PATH": "/usr/bin:/usr/local/bin",
        "HOME": "/tmp",
        "LANG": "en_US.UTF-8",
    }

    try:
        result = subprocess.run(
            ["python3", str(tmp_path)],
            capture_output=True,
            text=True,
            timeout=timeout,
            env=restricted_env,
            cwd="/tmp",
        )
    except subprocess.TimeoutExpired:
        tmp_path.unlink(missing_ok=True)
        return {
            "status": "time_limit",
            "test_cases_passed": 0,
            "test_cases_total": len(test_cases),
            "runtime_ms": timeout * 1000,
            "stderr": f"Time limit exceeded ({timeout}s).",
        }
    except Exception as exc:
        tmp_path.unlink(missing_ok=True)
        return {
            "status": "runtime_error",
            "test_cases_passed": 0,
            "test_cases_total": len(test_cases),
            "runtime_ms": None,
            "stderr": str(exc),
        }
    finally:
        tmp_path.unlink(missing_ok=True)

    # ── Parse subprocess output ──────────────────────────────────────
    if result.returncode != 0:
        return {
            "status": "runtime_error",
            "test_cases_passed": 0,
            "test_cases_total": len(test_cases),
            "runtime_ms": None,
            "stderr": result.stderr.strip() or result.stdout.strip(),
        }

    try:
        output = json.loads(result.stdout.strip())
    except (json.JSONDecodeError, ValueError):
        return {
            "status": "runtime_error",
            "test_cases_passed": 0,
            "test_cases_total": len(test_cases),
            "runtime_ms": None,
            "stderr": result.stderr.strip() or "Failed to parse execution output.",
        }

    if "error" in output:
        return {
            "status": "runtime_error",
            "test_cases_passed": 0,
            "test_cases_total": len(test_cases),
            "runtime_ms": None,
            "stderr": output["error"],
        }

    passed = output.get("passed", 0)
    total = output.get("total", len(test_cases))
    runtime_ms = output.get("runtime_ms", 0)

    if passed == total:
        status = "accepted"
    else:
        status = "wrong_answer"

    return {
        "status": status,
        "test_cases_passed": passed,
        "test_cases_total": total,
        "runtime_ms": runtime_ms,
        "stderr": None,
    }
