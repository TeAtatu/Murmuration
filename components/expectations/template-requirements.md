# Requirement file template

Use this document when authoring requirement files under a project’s `components/*/requirements/` folders (see [murmuration.manifest.json](./murmuration.manifest.json) for Murmuration paths). Each requirement file should be self-contained enough that an implementer can write code and a tester can derive scenarios without guessing intent.

## How to use this template

1. Copy the [Requirement template](#requirement-template) section into a new file.
2. Name the file with a stable, kebab-case slug (for example `user-can-reset-password.md`).
3. Fill every section. Delete optional sections only when they truly do not apply.
4. Keep **success criteria** and **test scenarios** aligned: every success criterion should map to at least one test scenario.
5. Mark unknowns in **Open questions** rather than leaving gaps in other sections.

## Writing principles

| Principle | Why it matters |
| --- | --- |
| **One requirement per file** | Keeps traceability, reviews, and implementation scope clear. |
| **Observable outcomes** | Success criteria must describe verifiable behavior, not implementation choices. |
| **Atomic criteria** | Each success criterion checks exactly one outcome. Split compound statements. |
| **Explicit scope** | State what is in and out of scope to prevent accidental feature creep during codegen. |
| **Stable IDs** | Use `REQ-###` so code, tests, commits, and PRs can reference the same requirement. |
| **Test-first clarity** | If you cannot write a test scenario for a criterion, the requirement is not specific enough yet. |

### Good vs weak success criteria

**Weak:** “The API should be fast and secure.”

**Strong:** “When 100 concurrent clients call `GET /health`, p95 latency is under 200 ms.”  
**Strong:** “When the request omits a valid API key, the response status is `401` and the body includes `error: unauthorized`.”

### Mapping to code and tests

| Section | Used for |
| --- | --- |
| Description, Background, Scope | Context, boundaries, and design decisions |
| Functional requirements | Modules, endpoints, UI flows, and business logic |
| Non-functional requirements | Performance, security, accessibility, operability |
| Success criteria | Definition of done; source for assertions |
| Test scenarios | Executable or manual test cases (automated test names, Gherkin, or checklists) |
| Dependencies | Integration points, fixtures, mocks, and ordering of work |

---

## Requirement template

Copy from the line below through the end of this section.

---

# Requirement: {Short title}

| Field | Value |
| --- | --- |
| **ID** | `REQ-{###}` |
| **Priority** | `Must` \| `Should` \| `Could` |
| **Owner** | {name or team} |
| **Last updated** | {YYYY-MM-DD} |

## Story
{What the system must do, for whom, and why. Prefer a concise user story}
| **WHEN:** | {action} 
| **I WANT:** | {capability}
| **SO THAT:** | {benefit}

## Description
{Description of the requirement}

## Background

{Context an implementer needs: domain rules, prior decisions, links to specs or tickets, data shapes, environment assumptions. Omit only if there is nothing beyond the description.}

## Process flows
{Processes that apply written in Mermaid}

## Success criteria

Each line is a single, testable statement. All must be true for this requirement to be **done**.

Use the format: `[SC-{n}]` followed by a clear outcome.

- [ ] [SC-1] {Given/When/Then style or plain verifiable statement}
- [ ] [SC-2] {…}

---
Example (abbreviated)
```markdown
# Requirement: User can reset password via email

| Field | Value |
| --- | --- |
| **ID** | `REQ-042` |
| **Status** | `approved` |
| **Priority** | `Must` |
| **Owner** | Platform team |
| **Last updated** | 2026-05-24 |

## Description

As a registered user who forgot their password, I want to receive a reset link by email so that I can regain access without contacting support.

## Scope

### In scope

- Request reset link for a registered email address
- Single-use token with expiry

### Out of scope

- Password change while logged in (see REQ-019)

## Success criteria

- [ ] [SC-1] Given a registered email, when the user requests a reset, then an email is queued within 60 seconds.
- [ ] [SC-2] Given an unregistered email, when the user requests a reset, then the HTTP response is 200 and the message does not reveal whether the account exists.
- [ ] [SC-3] Given an expired token, when the user submits a new password, then the response is 400 with a clear error code.

---
File checklist before approval

- [ ] ID, status, and priority are set
- [ ] Description states actor, capability, and benefit
- [ ] In scope and out of scope are explicit
- [ ] Every functional requirement is testable in principle
- [ ] Success criteria are atomic and observable
- [ ] Each success criterion has at least one test scenario
- [ ] Dependencies and open questions are current
