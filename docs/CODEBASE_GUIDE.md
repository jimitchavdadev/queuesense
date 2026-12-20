# Codebase Guide — QueueSense: Patient Flow Optimizer (H03)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Directory & File Inventory
Total tracked source/config files (excluding `node_modules`, `.next`, `.git`, build caches): **51**

```text
.dockerignore
.env
.env.example
.gitignore
API.md
CHANGELOG.md
DATABASE.md
DECISIONS.md
DEPLOYMENT.md
DEVELOPMENT.md
PROJECT_STATUS.md
README.md
ROADMAP.md
SYSTEM_DESIGN.md
TESTING.md
docker-compose.host.yml
docker-compose.yml
backend/Dockerfile
backend/jest.config.ts
backend/nest-cli.json
backend/package-lock.json
backend/package.json
backend/tsconfig.build.json
backend/tsconfig.json
backend/prisma/schema.prisma
backend/prisma/seed.ts
backend/src/app.module.ts
backend/src/auth.module.ts
backend/src/main.ts
backend/src/notification.processor.ts
backend/src/prisma.module.ts
backend/src/queue.controller.ts
backend/src/queue.gateway.ts
backend/src/queue.service.ts
backend/test/queue.e2e-spec.ts
backend/test/queue.service.spec.ts
frontend/angular.json
frontend/cypress.config.ts
frontend/package-lock.json
frontend/package.json
frontend/tsconfig.app.json
frontend/.angular/cache/19.2.27/queuesense-frontend/.tsbuildinfo
frontend/.angular/cache/19.2.27/queuesense-frontend/angular-compiler.db
frontend/.angular/cache/19.2.27/queuesense-frontend/angular-compiler.db-lock
frontend/cypress/tsconfig.json
frontend/cypress/e2e/queuesense.cy.ts
frontend/src/index.html
frontend/src/main.ts
frontend/src/styles.css
frontend/src/app/app.component.html
frontend/src/app/app.component.ts
```

## 2. Entry Points & Key Files
- **Frontend entry/pages:**
- `frontend/src/app/app.component.ts`
- **Test suites:**
- `backend/test/queue.service.spec.ts`
- `frontend/cypress/e2e/queuesense.cy.ts`

## 3. Dependency Management
- **Backend packages:** @nestjs/bullmq, @nestjs/cli, @nestjs/common, @nestjs/core, @nestjs/jwt, @nestjs/passport, @nestjs/platform-express, @nestjs/platform-socket.io, @nestjs/testing, @nestjs/websockets, @prisma/client, @types/bcryptjs, @types/express, @types/jest, bcryptjs, bullmq, class-transformer, class-validator, helmet, ioredis, passport, passport-jwt, reflect-metadata, rxjs, socket.io
- **Frontend packages:** @angular-devkit/build-angular, @angular/cli, @angular/common, @angular/compiler, @angular/compiler-cli, @angular/core, @angular/forms, @angular/platform-browser, @angular/platform-browser-dynamic, cypress, rxjs, socket.io-client, tslib, typescript, zone.js
