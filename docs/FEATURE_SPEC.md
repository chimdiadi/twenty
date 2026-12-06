# Feature Spec: Event-Driven Field Behaviors

## Prompt

Design and implement an event-driven "field behavior" capability for Twenty that allows side effects to be bound to field changes without requiring authors to model the behavior as a full workflow.

This feature must preserve the current architectural intent of the codebase:

- Workflows remain the visual, multi-step, potentially long-running automation surface.
- Logic functions remain the executable unit of extension.
- Field metadata remains schema metadata, not an ad hoc script container.
- New behavior is introduced as an extension layer that composes with the current metadata, cache, and execution systems.

This feature is explicitly about event-driven side effects after a field change, not synchronous same-transaction validation or computed field mutation.

The implementation must be phased, backward compatible, observable, and safe against recursion and operational regressions.

---

## Story

Today, the only general-purpose way to respond to a field change is to create a workflow. That is powerful, but it is heavier than needed for localized event-driven behavior such as:

- when `company.stage` changes to `Customer`, enqueue a welcome sync
- when `person.email` changes, trigger an enrichment function
- when `opportunity.status` changes, notify an external integration
- when any of several watched fields change, invoke an app-provided logic function

The goal is to add a lighter-weight automation surface for local record-change side effects while preserving workflows for broader orchestration.

The new feature should feel closer to "bind behavior to field changes" than "build a workflow graph".

---

## Product Expectation

The new capability should allow a workspace or installed app to define:

- which object is being watched
- which event is being watched
- which fields are relevant to that event
- which logic function should be invoked
- whether the behavior is enabled
- how behavior execution is ordered relative to sibling behaviors
- how to prevent self-triggered loops

The authoring and execution model should be simple:

1. A record is created, updated, deleted, or upserted.
2. The system determines whether any registered behaviors match the event.
3. Matching behaviors are filtered by object name and changed fields.
4. The system emits an execution request for each matching behavior.
5. The bound logic function is executed with a well-defined payload.
6. Execution is observable, auditable, retryable, and safe to disable.

The system must not require authors to store arbitrary source code directly on `FieldMetadata`.

---

## Non-Goals

- Replacing workflows
- Introducing synchronous in-transaction field mutation in the first rollout
- Allowing arbitrary script source to be embedded in field settings
- Breaking the existing logic function trigger model
- Changing the meaning of current workflow triggers

---

## Architectural Direction

### Core decision

Implement field behaviors as a new metadata-backed binding layer that points to existing logic functions.

Do not:

- add raw script source to `FieldMetadataEntity`
- overload field settings with runtime behavior definitions
- fork workflow execution semantics

Do:

- create a dedicated behavior entity and cache representation
- reuse existing logic function execution and queue infrastructure
- reuse the database-event trigger payload shape where possible
- keep the feature additive and compositional

### Why this is the safe approach

This repo already contains the correct execution substrate:

- logic functions as first-class executable units
- direct database-event-triggered logic function execution
- `updatedFields` filtering
- workspace metadata caches
- event queues and audit surfaces

That means the safest implementation is to add a new metadata abstraction over the existing substrate, not a parallel runtime.

---

## Proposed Model

### New metadata concept

Introduce a new entity, tentatively named `FieldBehavior`.

Suggested responsibilities:

- bind a record-change event to a logic function
- scope the binding to an object and optional field set
- carry execution metadata and safety policy

Suggested shape:

- `id`
- `name`
- `description`
- `workspaceId`
- `objectMetadataId`
- `fieldMetadataIds` or `watchedFieldNames`
- `eventName`
- `logicFunctionId`
- `isActive`
- `order`
- `recursionPolicy`
- `createdAt`
- `updatedAt`

Optional future fields:

- `condition`
- `runAs`
- `failurePolicy`
- `throttleKeyStrategy`

### Payload contract

Behavior-triggered logic functions should receive a stable payload that includes:

- workspace context
- object metadata identifiers
- event name
- record `before`
- record `after`
- `updatedFields`
- triggering field subset that matched the behavior
- behavior metadata
- execution origin / correlation metadata

This should be a stable contract, versioned if necessary, and documented in code.

### Event scope

Phase 1 should support:

- `updated`

Optional but still compatible to model early:

- `created`
- `deleted`
- `upserted`

The first product surface can remain focused on "field changed" semantics while the backend model supports broader event coverage.

---

## Backward Compatibility Strategy

### Must remain unchanged

- existing workflow authoring
- existing workflow triggers
- existing logic function execution APIs
- existing field metadata semantics
- existing app manifests that do not define field behaviors

### Additive extension points

This feature should be introduced as new metadata and new APIs:

- new `FieldBehaviorEntity`
- new GraphQL types / resolver / DTOs
- new flat metadata cache map
- new queue job or reuse of current logic-function trigger queue with a distinct origin
- optional new manifest field for app-defined field behaviors

### Compatibility rules

- If no field behaviors exist, runtime behavior is identical to today.
- Existing workflows continue to trigger exactly as before.
- Existing logic functions continue to execute exactly as before.
- Existing installed applications do not need migration unless they want to opt into field behaviors.
- Field behaviors should not be inferred from existing workflow definitions automatically in phase 1.

### Migration rule

Migrations should create the new entity/table and indexes only.

There should be no destructive migration of existing workflow or field metadata.

---

## Phased Delivery

## Phase 1: Async Field Behaviors on Update

### Scope

Add asynchronous, event-driven field behaviors for record updates only.

### User-facing capability

Authors can bind one or more watched fields on an object to a logic function that runs after an update event if one of those fields changed.

### Implementation expectations

- New field behavior metadata entity
- New flat cache support
- New resolver/service CRUD for behaviors
- Matching engine for update events
- Queue-backed logic function invocation
- Loop-prevention metadata in execution context
- Audit logging and runtime metrics

### Success criteria

Phase 1 is successful when:

- a behavior can be created, read, updated, disabled, and deleted
- updating a watched field causes the behavior's logic function to run
- updating an unrelated field does not trigger the behavior
- multiple behaviors on the same field execute in deterministic order
- disabling a behavior stops execution without deleting it
- no existing workflow behavior changes
- no existing logic-function database triggers regress

### How to know it works

Evidence required:

- unit tests for event matching and field filtering
- integration tests covering behavior creation and update-trigger execution
- audit/event logs show behavior execution with behavior id and logic function id
- manual verification in a local workspace confirms trigger/no-trigger cases

---

## Phase 2: Object-Level and Multi-Event Coverage

### Scope

Expand behavior support beyond update-only field watching.

### User-facing capability

Authors can bind behaviors to:

- object create
- object update
- object delete
- object upsert

Field filtering remains meaningful for update/upsert paths.

### Implementation expectations

- event model generalized beyond `updated`
- payloads remain stable
- object-level behaviors with no field subset become valid
- compatibility with the current direct database-event-triggered logic function system is preserved

### Success criteria

Phase 2 is successful when:

- create/update/delete/upsert behaviors execute on the correct event only
- field-scoped behaviors still only fire on matching updated fields
- object-wide behaviors trigger without field-specific configuration
- behavior ordering remains deterministic
- queue throughput and retry behavior remain acceptable under batched events

### How to know it works

Evidence required:

- unit tests for event routing by operation
- integration tests for each supported event type
- replay or batch-event tests proving correct fan-out behavior
- no regressions in existing database-event-triggered logic functions

---

## Phase 3: App Manifest Support and Admin UX

### Scope

Add first-class packaging and authoring support.

### User-facing capability

Installed apps can declare field behaviors in manifests, and admins can manage them through the product UI.

### Implementation expectations

- new manifest type for field behaviors
- workspace migration / sync support
- frontend UI for listing, creating, enabling, disabling, and inspecting behaviors
- clear distinction between app-managed and workspace-managed behaviors

### Success criteria

Phase 3 is successful when:

- an app can declare field behaviors declaratively
- those behaviors install cleanly into a workspace
- uninstall/deactivate flows respect ownership rules
- admins can inspect execution state and disable problematic behaviors
- packaged field behaviors remain compatible with old apps that do not define them

### How to know it works

Evidence required:

- manifest parsing and migration tests
- integration tests for install/update/remove lifecycle
- frontend tests for behavior management UI
- manual install test of a sample app-provided behavior

---

## Safety Model

### Recursion prevention

This is mandatory in phase 1.

Requirements:

- each behavior execution carries origin metadata
- self-caused updates do not recursively trigger the same behavior forever
- configurable depth limit is enforced
- behavior chain metadata is available in logs and audits

Recommended strategy:

- attach execution origin to queue payload / request context
- include `originType`, `originBehaviorId`, `originLogicFunctionId`, and `depth`
- skip or fail safely when recursion policy is violated

### Ordering

If multiple behaviors match the same event:

- execution order must be deterministic
- use an explicit `order` field
- tie-break by creation time or id if needed

### Failure isolation

Phase 1 should not fail the original record update because behaviors are async.

Requirements:

- original mutation succeeds independently of behavior execution
- behavior failures are retried according to queue policy
- failed behavior execution is visible in logs/audits

### Observability

Every behavior execution should emit:

- behavior id
- behavior name
- logic function id
- object name
- event name
- matched fields
- correlation id
- duration
- success/failure status

---

## Test Plan

## Unit tests

Add tests for:

- matching behaviors by object name
- matching behaviors by event type
- filtering by watched fields
- ordering of multiple matching behaviors
- recursion prevention decisions
- disabled behavior filtering
- payload construction

Phase passes when all unit tests are green and cover positive and negative trigger paths.

## Integration tests

Add tests for:

- creating a field behavior through the API
- updating a watched field and observing enqueued execution
- updating an unrelated field and observing no execution
- disabling a behavior and observing no execution
- multiple behaviors on one object executing in expected order
- behavior failure does not fail the user mutation
- existing workflow and existing database-event logic function triggers still work

Phase passes when:

- all tests pass in CI
- no changed assertions are needed for existing workflow behavior

## End-to-end / manual tests

Manual verification checklist:

1. Create a logic function that logs payload details.
2. Bind it to a custom field behavior for one object field.
3. Update the watched field.
4. Confirm execution appears in logs/audit output.
5. Update an unrelated field.
6. Confirm no execution occurs.
7. Disable the behavior.
8. Update the watched field again.
9. Confirm no execution occurs.

Phase passes when all manual checks match expected behavior.

## Regression tests

Must verify:

- workflow triggers still execute
- direct database-event-triggered logic functions still execute
- no workspace metadata cache corruption occurs
- no migration breaks existing workspaces

---

## Suggested Code Tree

This is the likely code shape for the new feature.

```text
docs/
  FEATURE_SPEC.md

packages/twenty-shared/src/application/
  fieldBehaviorManifestType.ts                # new manifest type for phase 3

packages/twenty-server/src/engine/metadata-modules/field-behavior/
  dtos/
    create-field-behavior.input.ts
    update-field-behavior.input.ts
    field-behavior.dto.ts
  entities/
    field-behavior.entity.ts
  services/
    field-behavior.service.ts
    workspace-flat-field-behavior-map-cache.service.ts
  utils/
    from-field-behavior-entity-to-flat-field-behavior.util.ts
    from-flat-field-behavior-to-dto.util.ts
    match-field-behaviors-to-event.util.ts
    build-field-behavior-payload.util.ts
    should-skip-field-behavior-for-recursion.util.ts
  types/
    flat-field-behavior.type.ts
    field-behavior-event-name.type.ts
    field-behavior-recursion-policy.type.ts
  field-behavior.module.ts
  field-behavior.resolver.ts
  field-behavior.exception.ts

packages/twenty-server/src/engine/core-modules/field-behavior-trigger/
  jobs/
    field-behavior-trigger.job.ts
  listeners/
    field-behavior-database-event.listener.ts
  services/
    field-behavior-trigger.service.ts
  utils/
    transform-event-batch-to-field-behavior-payloads.util.ts
  field-behavior-trigger.module.ts

packages/twenty-front/src/modules/field-behavior/
  components/
  hooks/
  graphql/
  types/

packages/twenty-server/test/integration/field-behavior/
  field-behavior-create.integration-spec.ts
  field-behavior-update-trigger.integration-spec.ts
  field-behavior-disable.integration-spec.ts
  field-behavior-ordering.integration-spec.ts
  field-behavior-recursion.integration-spec.ts
```

---

## Existing Code Likely To Change

These are expected modification points, not a final exhaustive list.

### Shared types and manifests

- `packages/twenty-shared/src/application/index.ts`
- `packages/twenty-shared/src/application/fieldManifestType.ts` only if cross-linking is needed
- `packages/twenty-shared/src/application/logicFunctionManifestType.ts` if trigger reuse types should be normalized
- `packages/twenty-shared/src/index.ts`

### Server metadata and cache registration

- `packages/twenty-server/src/app.module.ts`
- `packages/twenty-server/src/engine/metadata-modules/flat-entity/...`
- `packages/twenty-server/src/engine/workspace-manager/...` for migration and sync registration
- `packages/twenty-server/src/engine/workspace-cache/...` to include field behavior flat maps

### Eventing and execution

- `packages/twenty-server/src/engine/core-modules/logic-function/logic-function-trigger/...` only if shared infrastructure is reused
- `packages/twenty-server/src/modules/modules.module.ts` if the new module is surfaced there
- existing database-event listeners if behavior fan-out is integrated at the same layer

### Frontend

- settings or object customization UI areas under `packages/twenty-front/src/modules/settings`
- GraphQL-generated operations if CRUD is exposed over GraphQL

### Tests

- new server integration tests
- targeted regression coverage for workflow and logic-function triggers

---

## Recommended Backward-Compatible Implementation Tactics

### Tactic 1: New entity, no schema overload

Do not extend `FieldMetadataEntity.settings` with executable runtime definitions in phase 1.

Why:

- keeps schema metadata stable
- avoids type explosion across field kinds
- keeps migration simpler

### Tactic 2: Reuse logic functions, not raw script blobs

The new behavior should point to `LogicFunctionEntity` rather than carrying source inline.

Why:

- preserves existing execution model
- preserves app packaging story
- preserves logging, throttling, and auditing

### Tactic 3: Async only in phase 1

Do not block record updates on field behavior execution.

Why:

- lowest risk rollout
- easy to reason about
- closest match to existing event-driven infrastructure

### Tactic 4: Explicit opt-in

No existing object, field, workflow, or logic function should gain new semantics without explicit field behavior metadata being created.

Why:

- removes migration ambiguity
- protects current users
- simplifies rollback

### Tactic 5: Preserve existing triggers

Do not mutate the semantics of current `databaseEventTriggerSettings` on logic functions. Field behaviors should be a new binding layer, even if the runtime reuses the same queueing and execution internals.

Why:

- avoids surprising current app authors
- avoids trigger collisions
- keeps "direct logic-function triggers" and "field behaviors" as distinct concepts

---

## Phase Gate Checklist

## Phase 1 gate

Ship only if all are true:

- CRUD exists for field behaviors
- watched-field update matching works
- behavior execution is async and observable
- recursion guard exists
- integration tests are green
- workflow regression tests are green
- existing direct logic-function database triggers still work

## Phase 2 gate

Ship only if all are true:

- multi-event support is correct
- object-level behaviors work
- batched events fan out correctly
- queue retry semantics are stable
- performance remains acceptable under expected event volume

## Phase 3 gate

Ship only if all are true:

- manifest-driven install/update/remove works
- UI can manage behaviors safely
- app-managed vs user-managed ownership is clear
- rollback and disable flows are operationally safe

---

## Final Implementation Principle

Treat field behaviors as a new extension layer over the existing event and logic-function infrastructure, not as a shortcut that injects code into field metadata.

That is the path that is:

- architecturally consistent with this repo
- easier to test
- easier to observe
- safer to roll out
- more compatible with future app packaging and extensibility
