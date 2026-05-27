## Test scenarios

Derive scenarios from success criteria. Each scenario should reference one or more `[SC-n]` IDs.

### TS-1: {Scenario title}

| | |
| --- | --- |
| **Covers** | SC-1 |
| **Type** | `unit` \| `integration` \| `e2e` \| `manual` |
| **Preconditions** | {System state, data, config, roles} |

**Steps**

1. {Action}
2. {Action}

**Expected result**

- {Observable outcome matching the success criterion}

### TS-2: {Scenario title}

| | |
| --- | --- |
| **Covers** | SC-2 |
| **Type** | {…} |
| **Preconditions** | {…} |

**Steps**

1. {…}

**Expected result**

- {…}

----
Example
## Test scenarios

### TS-1: Happy path reset

| **Covers** | SC-1, SC-3 |
| **Type** | `integration` |
| **Preconditions** | User `alice@example.com` exists; mail catcher enabled |

**Steps**

1. POST `/forgot-password` with `alice@example.com`.
2. Follow link from captured email; POST new password `ValidPass1!`.

**Expected result**

- Password login succeeds with the new password; reset token cannot be reused.
```