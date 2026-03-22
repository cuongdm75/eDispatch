# eDispatch Agent Kit Architecture

> AI Agent Toolkit optimized for eDispatch — Aviation Fuel Refueling Operations Management

---

## 📋 Overview

Modular AI agent system for the eDispatch project:

- **14 Specialist Agents** - Role-based AI personas
- **28 Skills** - Domain-specific knowledge modules
- **11 Workflows** - Slash command procedures
- **Stack**: Next.js 14 (App Router) + TypeScript + Prisma + SQLite

---

## 🏗️ Directory Structure

```plaintext
.agent/
├── ARCHITECTURE.md          # This file
├── agents/                  # 14 Specialist Agents
├── skills/                  # 27 Skills
├── workflows/               # 11 Slash Commands
├── rules/                   # Global Rules (GEMINI.md)
└── scripts/                 # Master Validation Scripts
```

---

## 🤖 Agents (14)

| Agent                    | Focus                      | Skills Used                                              |
| ------------------------ | -------------------------- | -------------------------------------------------------- |
| `orchestrator`           | Multi-agent coordination   | parallel-agents, behavioral-modes                        |
| `project-planner`        | Discovery, task planning   | brainstorming, plan-writing, architecture                |
| `frontend-specialist`    | Web UI/UX                  | frontend-design, nextjs-react-expert, tailwind-patterns  |
| `backend-specialist`     | API, dispatch logic        | api-patterns, nodejs-best-practices, database-design, dispatch-operations, mcp-builder |
| `database-architect`     | Schema, Prisma             | database-design                                          |
| `devops-engineer`        | CI/CD, deployment          | deployment-procedures                                    |
| `security-auditor`       | Security compliance        | vulnerability-scanner                                    |
| `test-engineer`          | Testing strategies         | testing-patterns, tdd-workflow, webapp-testing           |
| `debugger`               | Root cause analysis        | systematic-debugging                                     |
| `performance-optimizer`  | Speed, Web Vitals          | performance-profiling                                    |
| `documentation-writer`   | Manuals, docs              | documentation-templates                                  |
| `product-manager`        | Requirements, user stories | plan-writing, brainstorming                              |
| `code-archaeologist`     | Legacy code, refactoring   | clean-code, code-review-checklist                        |
| `explorer-agent`         | Codebase analysis          | -                                                        |

---

## 🧩 Skills (27)

### Frontend & UI

| Skill                   | Description                                           |
| ----------------------- | ----------------------------------------------------- |
| `nextjs-react-expert`   | React & Next.js performance optimization (57 rules)   |
| `tailwind-patterns`     | Tailwind CSS v4 utilities                             |
| `frontend-design`       | UI/UX patterns, design systems                        |

### Backend & API

| Skill                   | Description                    |
| ----------------------- | ------------------------------ |
| `api-patterns`          | REST, GraphQL, tRPC            |
| `nodejs-best-practices` | Node.js async, modules         |

### Database

| Skill             | Description                 |
| ----------------- | --------------------------- |
| `database-design` | Schema design, Prisma ORM   |

### Domain-Specific (eDispatch)

| Skill                  | Description                                              |
| ---------------------- | -------------------------------------------------------- |
| `dispatch-operations`  | Aviation fuel scheduling, staff/vehicle assignment, MCP connectors, flight tracking |
| `project-patterns`     | eDispatch-specific code patterns (Next.js 14 + Prisma)   |
| `mcp-builder`          | Model Context Protocol server/client patterns            |

### Architecture & Planning

| Skill           | Description                |
| --------------- | -------------------------- |
| `app-builder`   | Full-stack app scaffolding |
| `architecture`  | System design patterns     |
| `plan-writing`  | Task planning, breakdown   |
| `brainstorming` | Socratic questioning       |

### Testing & Quality

| Skill                   | Description              |
| ----------------------- | ------------------------ |
| `testing-patterns`      | Jest, Vitest, strategies |
| `webapp-testing`        | E2E, Playwright          |
| `tdd-workflow`          | Test-driven development  |
| `code-review-checklist` | Code review standards    |
| `lint-and-validate`     | Linting, validation      |

### Cloud & Infrastructure

| Skill                   | Description               |
| ----------------------- | ------------------------- |
| `deployment-procedures` | CI/CD, deploy workflows   |

### Security

| Skill                   | Description              |
| ----------------------- | ------------------------ |
| `vulnerability-scanner` | Security auditing, OWASP |

### Shell/CLI

| Skill                | Description               |
| -------------------- | ------------------------- |
| `powershell-windows` | Windows PowerShell        |

### Other

| Skill                     | Description               |
| ------------------------- | ------------------------- |
| `clean-code`              | Coding standards (Global) |
| `behavioral-modes`        | Agent personas            |
| `parallel-agents`         | Multi-agent patterns      |
| `intelligent-routing`     | Auto agent selection      |
| `documentation-templates` | Doc formats               |
| `performance-profiling`   | Web Vitals, optimization  |
| `systematic-debugging`    | Troubleshooting           |

---

## 🔄 Workflows (11)

| Command          | Description              |
| ---------------- | ------------------------ |
| `/brainstorm`    | Socratic discovery       |
| `/create`        | Create new features      |
| `/debug`         | Debug issues             |
| `/deploy`        | Deploy application       |
| `/enhance`       | Improve existing code    |
| `/orchestrate`   | Multi-agent coordination |
| `/plan`          | Task breakdown           |
| `/preview`       | Preview changes          |
| `/status`        | Check project status     |
| `/test`          | Run tests                |
| `/ui-ux-pro-max` | Design with 50 styles    |

---

## 🎯 Skill Loading Protocol

```plaintext
User Request → Skill Description Match → Load SKILL.md
                                            ↓
                                    Read references/
                                            ↓
                                    Read scripts/
```

---

## 📊 Statistics

| Metric              | Value        |
| ------------------- | ------------ |
| **Total Agents**    | 14           |
| **Total Skills**    | 28           |
| **Total Workflows** | 11           |
| **Target Stack**    | Next.js 14 + TypeScript + Prisma + SQLite |

---

## 🔗 Quick Reference

| Need       | Agent                 | Skills                                  |
| ---------- | --------------------- | --------------------------------------- |
| Web App    | `frontend-specialist` | nextjs-react-expert, frontend-design    |
| API        | `backend-specialist`  | api-patterns, nodejs-best-practices     |
| Database   | `database-architect`  | database-design                         |
| Dispatch   | `backend-specialist`  | dispatch-operations, mcp-builder        |
| Security   | `security-auditor`    | vulnerability-scanner                   |
| Testing    | `test-engineer`       | testing-patterns, webapp-testing        |
| Debug      | `debugger`            | systematic-debugging                    |
| Plan       | `project-planner`     | brainstorming, plan-writing             |
