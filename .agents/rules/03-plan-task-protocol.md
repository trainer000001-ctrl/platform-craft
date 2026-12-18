# Rule 03: Plan ↔ Task JSON Protocol & Timestamps

**Enforcement**: Blocking in `npm run govern:check`, `npm run gate:local`, and `npm run gate:ci`.

## Bidirectional Traceability

Every engineering initiative is represented as structured JSON under `governance/`:

- **Plans**: `governance/plans/PLAN-YYYY-NNN.json` conforming to `schemas/plan.schema.json`.
- **Tasks**: `governance/tasks/TASK-YYYY-NNN.json` conforming to `schemas/task.schema.json`.

## Mandatory Integrity Invariants

1. **Two-Way Linking**: Every `taskId` in `plan.taskIds` MUST exist in `governance/tasks/` and declare `task.planId === plan.id`. Conversely, every task's `planId` MUST reference an existing plan whose `taskIds` lists that task.
2. **UTC ISO-8601 Timestamps**: Every `createdAt`, `updatedAt`, `startedAt`, `completedAt`, and `gateEvidence[].verifiedAt` MUST use UTC format (`YYYY-MM-DDTHH:mm:ssZ`).
3. **Monotonic Ordering**: `updatedAt >= createdAt`, `startedAt >= createdAt`, and `completedAt >= startedAt`.
4. **Completion Proof**: Any task with `status: "done"` MUST set `completedAt` and attach at least one passing `gateEvidence` entry.
5. **Acyclic Dependencies**: `task.dependsOn` MUST form a DAG (zero cycles or dangling references).
