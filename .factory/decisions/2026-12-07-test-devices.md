# Decision: Real-phone test devices (PRD Q6)

- Date: 2026-12-07
- Status: approved
- Decided by: Didit

## Context
The PRD's speed, emoji and export checks need named real phones (Q6), and M1-T11 depends on them.

## Decision
For now, real-device testing uses Didit's iPhone 13 with Safari only, because it's the only phone Didit has. The Android real-device check is put off until an Android phone is available. Emulated Chrome Android still runs in automated tests.

## Alternatives considered
- Wait for an Android phone before Milestone 1: not chosen.

## Consequences
- M1-T11 and QA's real-device checks on iOS run on the iPhone 13.
- The Android parts of the brief's success criteria stay unverified on real hardware until a phone is found. QA must report them as not run, never as passed.
