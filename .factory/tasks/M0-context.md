# M0: Context

Goal: an approved PRD and tech spec before any code is written.

## M0-T1: Critique the brief
- Owner: PM
- Depends on: none
- Acceptance criteria:
  - [x] A list of gaps, contradictions and uncheckable success criteria is sent to Boss. (context/brief-critique.md)
  - [x] Each of the brief's five open questions has an owner (PM, Tech Lead or Didit).
  - [x] Didit has answered every item, and the brief is updated. (Didit answered G1, C1, C2/Q2 and Q1, recorded in decisions/ and the brief; per Boss's handoff the rest moved to prd.md open questions.)

## M0-T2: Write the PRD
- Owner: PM
- Depends on: M0-T1
- Acceptance criteria:
  - [ ] context/prd.md exists, with every requirement numbered.
  - [ ] Every success criterion in the brief maps to at least one requirement.
  - [ ] The product open questions (name, removable tool mark) are answered or listed as PRD open questions.
  - [ ] Its first line is "Status: approved" (set by Didit).

## M0-T3: Write the tech spec
- Owner: Tech Lead
- Depends on: M0-T2
- Acceptance criteria:
  - [x] context/tech-spec.md exists, including the test command.
  - [ ] The rendering choice (DOM-to-image library vs direct canvas) is made from a small spike tested on iOS Safari and Chrome Android, and recorded in decisions/. (Direct canvas is chosen and recorded as proposed in decisions/2026-12-07-rendering.md. The spike passed in WebKit and Chromium mobile emulation. The real-phone run by Didit is still to do.)
  - [x] X's 4:5 display in multi-image posts and its alt-text length limit are checked against current sources and noted in the spec. (decisions/2026-12-07-x-limits.md: 20 images, carousel display, 1,000-character alt text)
  - [x] context/conventions.md has real commands.
  - [ ] Its first line is "Status: approved" (set by Didit).

## M0-T4: Plan Milestone 1
- Owner: PM, then Tech Lead
- Depends on: M0-T3
- Acceptance criteria:
  - [x] A tasks/M1-<name>.md file exists, with acceptance criteria and a plan for every task. (PM: acceptance criteria for all 11 tasks in tasks/M1-mvp.md. Tech Lead: plans for all 11, runs/2026-12-07-tech-lead-2.md.)
