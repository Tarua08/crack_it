#!/usr/bin/env bash
#
# deploy.sh -- CrackIt AI GCP Deployment Helper
#
# Provisions infrastructure and deploys the CrackIt AI platform to Google Cloud.
# Safe to run multiple times (idempotent).
#
# Usage:
#   chmod +x deploy.sh
#   ./deploy.sh
#
# Override defaults with environment variables:
#   GCP_PROJECT_ID=my-project REGION=us-east1 ./deploy.sh

set -euo pipefail

# ════════════════════════════════════════════════════════════════════════
# Configuration -- override any of these via environment variables
# ════════════════════════════════════════════════════════════════════════

PROJECT_ID="${GCP_PROJECT_ID:-crackit-ai}"
REGION="${REGION:-us-central1}"
REPO_NAME="${REPO_NAME:-crackit-ai}"

# Cloud SQL
SQL_INSTANCE_NAME="${SQL_INSTANCE_NAME:-crackit-db}"
SQL_TIER="${SQL_TIER:-db-f1-micro}"
SQL_DB_NAME="${SQL_DB_NAME:-crackit}"
SQL_USER="${SQL_USER:-crackit}"
SQL_PASSWORD="${SQL_PASSWORD:-$(openssl rand -base64 24)}"

# Memorystore Redis
REDIS_INSTANCE_NAME="${REDIS_INSTANCE_NAME:-crackit-redis}"
REDIS_TIER="${REDIS_TIER:-BASIC}"
REDIS_SIZE_GB="${REDIS_SIZE_GB:-1}"

# Cloud Run service names
BACKEND_SERVICE="crackit-api"
FRONTEND_SERVICE="crackit-web"

# ════════════════════════════════════════════════════════════════════════
# Colors & helpers
# ════════════════════════════════════════════════════════════════════════

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

info()    { echo -e "${BLUE}[INFO]${NC}  $*"; }
success() { echo -e "${GREEN}[OK]${NC}    $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC}  $*"; }
error()   { echo -e "${RED}[ERROR]${NC} $*"; }
step()    { echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"; \
            echo -e "${CYAN}  $*${NC}"; \
            echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"; }

# ════════════════════════════════════════════════════════════════════════
# Pre-flight checks
# ════════════════════════════════════════════════════════════════════════

step "1/10  Pre-flight checks"

if ! command -v gcloud &>/dev/null; then
    error "gcloud CLI is not installed. Install it from https://cloud.google.com/sdk/docs/install"
    exit 1
fi
success "gcloud CLI found: $(gcloud version 2>/dev/null | head -1)"

if ! command -v docker &>/dev/null; then
    warn "docker CLI not found -- builds will run on Cloud Build only"
fi

# Set the active project
info "Setting GCP project to: ${PROJECT_ID}"
gcloud config set project "${PROJECT_ID}" --quiet
success "Project set to ${PROJECT_ID}"

# ════════════════════════════════════════════════════════════════════════
# Enable required APIs
# ════════════════════════════════════════════════════════════════════════

step "2/10  Enabling required GCP APIs"

APIS=(
    run.googleapis.com
    sqladmin.googleapis.com
    redis.googleapis.com
    secretmanager.googleapis.com
    artifactregistry.googleapis.com
    cloudbuild.googleapis.com
    compute.googleapis.com
    vpcaccess.googleapis.com
)

for api in "${APIS[@]}"; do
    info "Enabling ${api} ..."
    gcloud services enable "${api}" --quiet
done
success "All APIs enabled"

# ════════════════════════════════════════════════════════════════════════
# Create Artifact Registry repo
# ════════════════════════════════════════════════════════════════════════

step "3/10  Setting up Artifact Registry"

if gcloud artifacts repositories describe "${REPO_NAME}" \
    --location="${REGION}" --quiet 2>/dev/null; then
    success "Artifact Registry repo '${REPO_NAME}' already exists"
else
    info "Creating Artifact Registry Docker repo: ${REPO_NAME}"
    gcloud artifacts repositories create "${REPO_NAME}" \
        --repository-format=docker \
        --location="${REGION}" \
        --description="CrackIt AI Docker images" \
        --quiet
    success "Artifact Registry repo created"
fi

# Configure Docker to push to Artifact Registry
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
success "Docker authenticated with Artifact Registry"

# ════════════════════════════════════════════════════════════════════════
# Create Cloud SQL instance
# ════════════════════════════════════════════════════════════════════════

step "4/10  Setting up Cloud SQL (PostgreSQL 15)"

if gcloud sql instances describe "${SQL_INSTANCE_NAME}" --quiet 2>/dev/null; then
    success "Cloud SQL instance '${SQL_INSTANCE_NAME}' already exists"
else
    info "Creating Cloud SQL instance: ${SQL_INSTANCE_NAME} (this may take 5-10 minutes)..."
    gcloud sql instances create "${SQL_INSTANCE_NAME}" \
        --database-version=POSTGRES_15 \
        --tier="${SQL_TIER}" \
        --region="${REGION}" \
        --storage-auto-increase \
        --storage-size=10GB \
        --backup-start-time=03:00 \
        --availability-type=zonal \
        --quiet
    success "Cloud SQL instance created"
fi

# ════════════════════════════════════════════════════════════════════════
# Create database and user
# ════════════════════════════════════════════════════════════════════════

step "5/10  Creating database and user"

# Create database (idempotent -- ignores if exists)
if gcloud sql databases describe "${SQL_DB_NAME}" \
    --instance="${SQL_INSTANCE_NAME}" --quiet 2>/dev/null; then
    success "Database '${SQL_DB_NAME}' already exists"
else
    info "Creating database: ${SQL_DB_NAME}"
    gcloud sql databases create "${SQL_DB_NAME}" \
        --instance="${SQL_INSTANCE_NAME}" --quiet
    success "Database created"
fi

# Create user (idempotent -- update password if user exists)
if gcloud sql users list --instance="${SQL_INSTANCE_NAME}" --quiet 2>/dev/null \
    | grep -q "^${SQL_USER} "; then
    success "User '${SQL_USER}' already exists"
    info "Updating password for user '${SQL_USER}'"
    gcloud sql users set-password "${SQL_USER}" \
        --instance="${SQL_INSTANCE_NAME}" \
        --password="${SQL_PASSWORD}" --quiet
else
    info "Creating user: ${SQL_USER}"
    gcloud sql users create "${SQL_USER}" \
        --instance="${SQL_INSTANCE_NAME}" \
        --password="${SQL_PASSWORD}" --quiet
    success "User created"
fi

# Get the Cloud SQL connection name
SQL_CONNECTION_NAME=$(gcloud sql instances describe "${SQL_INSTANCE_NAME}" \
    --format='value(connectionName)' --quiet)
info "Cloud SQL connection name: ${SQL_CONNECTION_NAME}"

# Build the DATABASE_URL for Cloud SQL Proxy (used by Cloud Run)
DATABASE_URL="postgresql+asyncpg://${SQL_USER}:${SQL_PASSWORD}@/${SQL_DB_NAME}?host=/cloudsql/${SQL_CONNECTION_NAME}"

# ════════════════════════════════════════════════════════════════════════
# Create Memorystore Redis instance
# ════════════════════════════════════════════════════════════════════════

step "6/10  Setting up Memorystore (Redis)"

if gcloud redis instances describe "${REDIS_INSTANCE_NAME}" \
    --region="${REGION}" --quiet 2>/dev/null; then
    success "Redis instance '${REDIS_INSTANCE_NAME}' already exists"
    REDIS_HOST=$(gcloud redis instances describe "${REDIS_INSTANCE_NAME}" \
        --region="${REGION}" --format='value(host)' --quiet)
else
    info "Creating Memorystore Redis instance: ${REDIS_INSTANCE_NAME} (this may take a few minutes)..."
    gcloud redis instances create "${REDIS_INSTANCE_NAME}" \
        --region="${REGION}" \
        --tier="${REDIS_TIER}" \
        --size="${REDIS_SIZE_GB}" \
        --redis-version=redis_7_0 \
        --quiet
    REDIS_HOST=$(gcloud redis instances describe "${REDIS_INSTANCE_NAME}" \
        --region="${REGION}" --format='value(host)' --quiet)
    success "Redis instance created"
fi

REDIS_PORT=$(gcloud redis instances describe "${REDIS_INSTANCE_NAME}" \
    --region="${REGION}" --format='value(port)' --quiet)
REDIS_URL="redis://${REDIS_HOST}:${REDIS_PORT}"
info "Redis URL: ${REDIS_URL}"

# ════════════════════════════════════════════════════════════════════════
# Store secrets in Secret Manager
# ════════════════════════════════════════════════════════════════════════

step "7/10  Storing secrets in Secret Manager"

store_secret() {
    local name="$1"
    local value="$2"

    if gcloud secrets describe "${name}" --quiet 2>/dev/null; then
        info "Updating secret: ${name}"
        echo -n "${value}" | gcloud secrets versions add "${name}" --data-file=- --quiet
    else
        info "Creating secret: ${name}"
        echo -n "${value}" | gcloud secrets create "${name}" --data-file=- \
            --replication-policy="automatic" --quiet
    fi
}

# Infrastructure secrets (auto-generated)
store_secret "DATABASE_URL" "${DATABASE_URL}"
store_secret "REDIS_URL" "${REDIS_URL}"

# Application secrets (read from environment or prompt)
APP_SECRETS=(
    "ANTHROPIC_API_KEY"
    "GOOGLE_AI_API_KEY"
    "FIREBASE_PROJECT_ID"
    "FIREBASE_PRIVATE_KEY"
    "RAZORPAY_KEY_ID"
    "RAZORPAY_KEY_SECRET"
    "STRIPE_SECRET_KEY"
    "STRIPE_WEBHOOK_SECRET"
)

for secret_name in "${APP_SECRETS[@]}"; do
    # Use the value from the current environment, or a placeholder
    secret_value="${!secret_name:-}"
    if [ -z "${secret_value}" ]; then
        # Check if the secret already exists in Secret Manager
        if gcloud secrets describe "${secret_name}" --quiet 2>/dev/null; then
            warn "Secret '${secret_name}' already exists in Secret Manager (keeping existing value)"
            continue
        else
            warn "Secret '${secret_name}' not set in environment -- creating with placeholder"
            warn "  Update later with: echo -n 'VALUE' | gcloud secrets versions add ${secret_name} --data-file=-"
            secret_value="PLACEHOLDER_UPDATE_ME"
        fi
    fi
    store_secret "${secret_name}" "${secret_value}"
done

success "All secrets stored"

# ════════════════════════════════════════════════════════════════════════
# Create VPC connector (needed for Redis access from Cloud Run)
# ════════════════════════════════════════════════════════════════════════

step "8/10  Setting up VPC connector"

VPC_CONNECTOR_NAME="crackit-connector"

if gcloud compute networks vpc-access connectors describe "${VPC_CONNECTOR_NAME}" \
    --region="${REGION}" --quiet 2>/dev/null; then
    success "VPC connector '${VPC_CONNECTOR_NAME}' already exists"
else
    info "Creating Serverless VPC Access connector..."
    gcloud compute networks vpc-access connectors create "${VPC_CONNECTOR_NAME}" \
        --region="${REGION}" \
        --range="10.8.0.0/28" \
        --quiet
    success "VPC connector created"
fi

# ════════════════════════════════════════════════════════════════════════
# Deploy backend to Cloud Run
# ════════════════════════════════════════════════════════════════════════

step "9/10  Deploying backend to Cloud Run"

IMAGE_TAG="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/crackit-api:latest"

info "Building backend Docker image..."
gcloud builds submit ./backend \
    --tag="${IMAGE_TAG}" \
    --quiet

info "Deploying ${BACKEND_SERVICE} to Cloud Run..."
gcloud run deploy "${BACKEND_SERVICE}" \
    --image="${IMAGE_TAG}" \
    --region="${REGION}" \
    --platform=managed \
    --allow-unauthenticated \
    --port=8080 \
    --memory=512Mi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=10 \
    --set-env-vars="PORT=8080" \
    --set-secrets="DATABASE_URL=DATABASE_URL:latest,REDIS_URL=REDIS_URL:latest,ANTHROPIC_API_KEY=ANTHROPIC_API_KEY:latest,GOOGLE_AI_API_KEY=GOOGLE_AI_API_KEY:latest,FIREBASE_PROJECT_ID=FIREBASE_PROJECT_ID:latest,FIREBASE_PRIVATE_KEY=FIREBASE_PRIVATE_KEY:latest,RAZORPAY_KEY_ID=RAZORPAY_KEY_ID:latest,RAZORPAY_KEY_SECRET=RAZORPAY_KEY_SECRET:latest,STRIPE_SECRET_KEY=STRIPE_SECRET_KEY:latest,STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET:latest" \
    --add-cloudsql-instances="${SQL_CONNECTION_NAME}" \
    --vpc-connector="${VPC_CONNECTOR_NAME}" \
    --quiet

BACKEND_URL=$(gcloud run services describe "${BACKEND_SERVICE}" \
    --region="${REGION}" --format='value(status.url)' --quiet)
success "Backend deployed: ${BACKEND_URL}"

# ════════════════════════════════════════════════════════════════════════
# Deploy frontend to Cloud Run
# ════════════════════════════════════════════════════════════════════════

step "10/10  Deploying frontend to Cloud Run"

FRONTEND_IMAGE_TAG="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/crackit-web:latest"

info "Building frontend Docker image..."
gcloud builds submit ./frontend \
    --tag="${FRONTEND_IMAGE_TAG}" \
    --quiet

info "Deploying ${FRONTEND_SERVICE} to Cloud Run..."
gcloud run deploy "${FRONTEND_SERVICE}" \
    --image="${FRONTEND_IMAGE_TAG}" \
    --region="${REGION}" \
    --platform=managed \
    --allow-unauthenticated \
    --port=8080 \
    --memory=256Mi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=5 \
    --quiet

FRONTEND_URL=$(gcloud run services describe "${FRONTEND_SERVICE}" \
    --region="${REGION}" --format='value(status.url)' --quiet)
success "Frontend deployed: ${FRONTEND_URL}"

# ════════════════════════════════════════════════════════════════════════
# Update backend CORS to allow the frontend URL
# ════════════════════════════════════════════════════════════════════════

info "Updating backend CORS_ORIGINS to include frontend URL..."
gcloud run services update "${BACKEND_SERVICE}" \
    --region="${REGION}" \
    --update-env-vars="CORS_ORIGINS=${FRONTEND_URL}" \
    --quiet
success "CORS_ORIGINS updated"

# ════════════════════════════════════════════════════════════════════════
# Summary
# ════════════════════════════════════════════════════════════════════════

echo ""
echo -e "${GREEN}════════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  CrackIt AI -- Deployment Complete!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "  ${CYAN}Backend API:${NC}   ${BACKEND_URL}"
echo -e "  ${CYAN}Frontend Web:${NC}  ${FRONTEND_URL}"
echo -e "  ${CYAN}Health Check:${NC}  ${BACKEND_URL}/api/health"
echo ""
echo -e "  ${CYAN}Cloud SQL:${NC}     ${SQL_CONNECTION_NAME}"
echo -e "  ${CYAN}Redis:${NC}         ${REDIS_URL}"
echo ""
echo -e "  ${YELLOW}Next steps:${NC}"
echo -e "    1. Update any PLACEHOLDER secrets in Secret Manager"
echo -e "    2. Run database migrations:  gcloud run jobs execute crackit-migrate --region=${REGION}"
echo -e "    3. Set up Cloud Build triggers for CI/CD"
echo -e "    4. Configure a custom domain if desired"
echo -e "    5. Update Firebase authorized domains"
echo ""
echo -e "  ${YELLOW}Useful commands:${NC}"
echo -e "    View backend logs:   gcloud run services logs read ${BACKEND_SERVICE} --region=${REGION}"
echo -e "    View frontend logs:  gcloud run services logs read ${FRONTEND_SERVICE} --region=${REGION}"
echo -e "    List secrets:        gcloud secrets list"
echo -e "    Connect to Cloud SQL: gcloud sql connect ${SQL_INSTANCE_NAME} --user=${SQL_USER} --database=${SQL_DB_NAME}"
echo ""
