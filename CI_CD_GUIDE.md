# CI/CD Pipeline - Hướng Dẫn Đầy Đủ

## 🎯 Tổng Quan

CI/CD pipeline tự động hóa quá trình test, build và deploy cho dự án SLog theo Git workflow chuẩn.

## 📋 Git Workflow

```
main (production)
  ↑
  merge from staging
  ↑
staging
  ↑
  merge from develop
  ↑
develop (default branch)
  ↑
  merge from feature branches
  ↑
feature/* branches
```

### Branches

- **main**: Production code, luôn stable
- **staging**: Pre-production testing
- **develop**: Development integration
- **feature/***: Feature development
- **hotfix/***: Emergency fixes
- **release/***: Release preparation

## 🔄 CI Pipeline (Continuous Integration)

### Trigger Events
- Push to main, develop, staging
- Pull requests to main, develop, staging

### Jobs

#### 1. Backend Tests
```yaml
- Setup Go 1.21
- Start PostgreSQL service
- Run migrations
- Run tests with coverage
- Upload coverage to Codecov
```

#### 2. Backend Lint
```yaml
- golangci-lint check
- Code style validation
- Security checks
```

#### 3. Frontend Tests
```yaml
- Setup Node.js 20
- Install dependencies
- Run ESLint
- TypeScript type check
- Build Next.js app
```

#### 4. Mobile Tests
```yaml
- Setup Node.js 20
- Install dependencies
- Run linter
- TypeScript check
```

#### 5. Security Scan
```yaml
- Trivy vulnerability scanner
- Upload results to GitHub Security
```

#### 6. Docker Build Test
```yaml
- Build backend image
- Build frontend image
- Cache layers for faster builds
```

## 🚀 CD Pipeline (Continuous Deployment)

### Staging Deployment

**Trigger**: Push to `develop` branch

**Steps**:
1. Build Docker images
2. Push to Container Registry
3. SSH to staging server
4. Pull latest images
5. Run docker-compose up
6. Run database migrations
7. Health check
8. Notify team on Slack

### Production Deployment

**Trigger**: 
- Push to `main` branch
- Git tags `v*.*.*`
- Manual workflow dispatch

**Steps**:
1. Create database backup
2. Build Docker images
3. Push to Container Registry
4. SSH to production server
5. Pull latest images
6. Deploy with zero-downtime
7. Run database migrations
8. Health check (5 attempts)
9. Rollback on failure
10. Notify team on Slack

## 📦 Release Process

**Trigger**: Git tag `v*.*.*`

**Steps**:
1. Generate changelog
2. Create GitHub Release
3. Build mobile apps (Android APK, iOS IPA)
4. Upload artifacts to release
5. Trigger production deployment

## 🔧 Setup Instructions

### 1. GitHub Secrets

Vào **Settings > Secrets and variables > Actions** và thêm:

#### Production Secrets
```
PRODUCTION_HOST=your-server-ip
PRODUCTION_USER=deploy
PRODUCTION_SSH_KEY=<private-key>
PRODUCTION_API_URL=https://api.slog.com
```

#### Staging Secrets
```
STAGING_HOST=staging-server-ip
STAGING_USER=deploy
STAGING_SSH_KEY=<private-key>
STAGING_API_URL=https://staging-api.slog.com
```

#### Other Secrets
```
SLACK_WEBHOOK=https://hooks.slack.com/services/xxx
EXPO_TOKEN=<expo-token>
CODECOV_TOKEN=<codecov-token>
```

### 2. Server Setup

#### Install Docker
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
```

#### Create Deploy User
```bash
useradd -m -s /bin/bash deploy
usermod -aG docker deploy
mkdir -p /home/deploy/.ssh
# Add public key to authorized_keys
```

#### Setup Project Directory
```bash
mkdir -p /opt/slog
chown deploy:deploy /opt/slog
cd /opt/slog

# Create docker-compose.yml
# Create .env file
# Create scripts/backup.sh
# Create scripts/restore.sh
```

### 3. Enable GitHub Actions

1. Vào **Settings > Actions > General**
2. Enable "Allow all actions and reusable workflows"
3. Enable "Read and write permissions" for GITHUB_TOKEN

## 📝 Workflow Examples

### Feature Development

```bash
# 1. Create feature branch
git checkout develop
git pull origin develop
git checkout -b feature/new-feature

# 2. Make changes and commit
git add .
git commit -m "feat: add new feature"

# 3. Push and create PR
git push origin feature/new-feature
# Create PR on GitHub: feature/new-feature → develop

# 4. CI runs automatically
# - Backend tests
# - Frontend tests
# - Linting
# - Security scan

# 5. After approval, merge to develop
# - Staging deployment triggers automatically
```

### Hotfix

```bash
# 1. Create hotfix branch from main
git checkout main
git pull origin main
git checkout -b hotfix/critical-bug

# 2. Fix and commit
git add .
git commit -m "fix: critical bug"

# 3. Create PR to main
git push origin hotfix/critical-bug
# Create PR: hotfix/critical-bug → main

# 4. After approval, merge
# - Production deployment triggers
# - Also merge back to develop
```

### Release

```bash
# 1. Create release branch
git checkout develop
git pull origin develop
git checkout -b release/v1.2.0

# 2. Update version numbers
# - backend/version.go
# - frontend/package.json
# - mobile/app.json

# 3. Commit and tag
git add .
git commit -m "chore: bump version to 1.2.0"
git tag v1.2.0

# 4. Push tag
git push origin v1.2.0

# 5. Release workflow triggers
# - Creates GitHub Release
# - Builds mobile apps
# - Deploys to production
```

## 🔍 Monitoring

### GitHub Actions Dashboard
- Vào **Actions** tab
- Xem workflow runs
- Check logs nếu failed

### Deployment Status
```bash
# Check on server
ssh deploy@production-server
cd /opt/slog
docker-compose ps
docker-compose logs -f backend
```

### Health Checks
```bash
# Backend
curl https://api.slog.com/health

# Frontend
curl https://slog.com
```

## 🛠️ Troubleshooting

### CI Fails

**Backend tests fail**:
```bash
# Run locally
cd backend
go test ./...
```

**Frontend build fails**:
```bash
# Run locally
cd frontend
npm run build
```

### Deployment Fails

**SSH connection error**:
- Check SSH key in GitHub Secrets
- Verify server IP and user
- Test SSH manually: `ssh deploy@server-ip`

**Docker pull fails**:
- Check GitHub Container Registry permissions
- Login manually: `docker login ghcr.io`

**Health check fails**:
- Check application logs
- Verify environment variables
- Check database connection

### Rollback

**Manual rollback**:
```bash
ssh deploy@production-server
cd /opt/slog
./scripts/restore.sh latest
docker-compose up -d
```

**Automatic rollback**:
- CD pipeline tự động rollback nếu health check fails

## 📊 Best Practices

### Commit Messages
```
feat: add new feature
fix: bug fix
docs: documentation
style: formatting
refactor: code restructuring
perf: performance improvement
test: add tests
chore: maintenance
```

### PR Guidelines
- Keep PRs small (< 500 lines)
- Write descriptive titles
- Add screenshots for UI changes
- Link related issues
- Request reviews from team

### Testing
- Write tests for new features
- Maintain > 80% code coverage
- Test locally before pushing
- Fix failing tests immediately

### Security
- Never commit secrets
- Use environment variables
- Scan dependencies regularly
- Update packages frequently

## 🎓 Resources

- [GitHub Actions Docs](https://docs.github.com/en/actions)
- [Docker Docs](https://docs.docker.com/)
- [Git Workflow](https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow)
- [Semantic Versioning](https://semver.org/)

## ✅ Checklist

- [ ] GitHub Secrets configured
- [ ] Server setup completed
- [ ] Docker installed on servers
- [ ] SSH keys added
- [ ] Slack webhook configured
- [ ] First deployment tested
- [ ] Rollback procedure tested
- [ ] Team trained on workflow
