---
id: ADR-0001
title: Monorepo Workspace Architecture (apps/api and apps/ops)
status: Accepted
date: 2026-12-17
owners: ["Enterprise Architecture Board"]
planRefs: ["PLAN-2026-001"]
corpusAnchors: ["QUR-067-003", "TAU-EXO-18-21"]
ontologyNodes: ["ONT-ITQAN", "ONT-AMANAH"]
---

# ADR-0001: Monorepo Workspace Architecture (`apps/api` & `apps/ops`)

- **Status**: Accepted
- **Date**: 2026-12-17

## Context

The initial prototype combined UI components, static mock data, and application state inside a single `/src` directory. To support real persistence, modular business addons, reusable design tokens, and independent scaling of backend and frontend teams, we need clear architectural boundaries without sacrificing local development ergonomics.

## Decision

Adopt an npm workspaces monorepo organized into two top-level tiers:

1. **`apps/`** — deployable runtime surfaces:
   - `apps/api`: Express REST API + MikroORM Addon Kernel (`@craft/api`). Can run standalone (`apps/api/src/standalone.ts`) or mounted into the unified root server (`server.ts`).
   - `apps/ops`: React + Vite Operations Console (`@craft/ops`). Consumes only `@craft/contract`, `@craft/design-tokens`, and `@craft/ui`.
2. **`packages/`** — shared libraries and Odoo-style domain addons:
   - `packages/contract`: shared TypeScript types, manifest schemas, and payload validation.
   - `packages/design-tokens`: semantic color, typography, radius, and surface tokens.
   - `packages/ui`: centralized presentational primitives and the metadata-driven renderer.
   - `packages/addon-*`: self-contained business modules.

Workspace aliases (`@craft/*`) are wired in root `tsconfig.json` and `vite.config.ts` so TypeScript checking, `tsx` runtime execution, unit tests, and Vite production builds resolve workspace packages directly from source with zero manual build-ordering overhead.

## Consequences

- **Positive**: Strict separation between backend persistence (`apps/api`) and frontend presentation (`apps/ops`); shared types eliminate API drift; new domain capabilities drop in as isolated packages.
- **Trade-off**: Root `server.ts` mounts both `apps/api` and Vite middleware on port 3000 for single-container deployment, while keeping `apps/api/src/standalone.ts` available when splitting deployments onto separate hosts.

## References

- [System Architecture Specification](../architecture.md)
- [Monorepo Import Boundary Rules](../../.agents/rules/01-monorepo-boundaries.md)
- [Governance Policy](../../governance/policy.json)
