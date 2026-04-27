# Project Memory

This is the working memory for the project. I will use it as the distilled source of truth while we build.

Workflow:
1. Raw context from ChatGPT conversations goes into `CHATGPT_SOURCE_CONTEXT.md`.
2. We distill the stable, high-value parts into this file.
3. As the project evolves, we keep this file current with decisions, constraints, and next steps.

## Project Snapshot
- Project name: Literacy Research Artifact
- One-sentence goal: Build a literacy-focused interactive prototype that teaches viewers how to read glitch, bias, and synthetic-media failure critically.
- Current status: Rebuilding from the user's original `AI_Mind_-_draft_project` sketch, using its `WEBGL` cube, force-directed semantic network, and font asset as the actual base.

## Core Intent
- What this project is trying to do: Build a final research artifact in the form of a literacy interface that helps viewers interpret AI failure rather than passively trust machine outputs.
- Why it matters: The artwork should make machine authority visible by showing how glitch, bias, and verification failure operate socially as well as technically.
- What success looks like: A tight, coherent prototype with 3 strong cases, clear viewer actions, and a visual/interface language that supports critical reading within a less-than-7-day timeline.

## Audience and Use Context
- Primary audience: Tutors assessing the writing part and the research artifact.
- How they will encounter/use the project: Through the submitted interactive artwork/research artifact, alongside a separate abstract handled outside this workflow.
- Tone or experience goals: Critical, legible, focused, research-grounded, and interactive rather than merely demonstrative.

## Non-Negotiables
- Constraints that must be preserved: The timeline is under 7 days; the artwork must remain focused and feasible; the prototype should use `p5.js` and may include supporting libraries if they help.
- Research or conceptual commitments: Situate the work within a community of practice including practitioners, theorists, institutions, technologies, and histories.
- Technical boundaries: The artwork should meaningfully relate computation and concept, including attention to glitch, authority, legibility, verification, and inherited standards in machine perception.

## Content and Interaction Notes
- Important themes: Glitch as legibility of machine authority, overconfident wrongness, classification bias, verification, civic/media literacy, and historical standards embedded in AI systems.
- Required content: Each case should show what went in, what came out, what kind of failure occurred, why it matters socially, and what the viewer should do instead of trusting the system.
- Interaction ideas: Use a small interface with three sections for text glitch, bias/classification glitch, and image/media verification, with viewers reading and comparing system inputs, outputs, explanations, and recommended critical actions.
- Visual or aesthetic direction: A focused interface prototype rather than a full archive; specific UI/UX direction still to be defined.

## Interface Direction
- Recommended voice: Forensic and instructional, with enough tension to feel critical rather than neutral.
- Recommended structure: One small prototype with an intro screen, one orientation screen, three case screens, and one closing literacy screen.
- Repeated case pattern: Seduction, fracture, context, action.
- Recommended implementation split: Use `p5.js` for atmosphere, motion, and visual glitch behavior; use HTML/CSS overlays for the reading-heavy interface panels.
- Updated direction: Move away from a flat page layout and toward a dynamic semantic mapping interface.
- Core spatial metaphor: A transparent box or inspection chamber through which the viewer can see the layers of AI output and glitch.
- Transparent-box principle: The interface should not just look glassy; it should stage front, interior, and back layers so viewers feel they are reading through machine certainty rather than consuming a finished answer.
- Formal inspiration: Moebio-like relational mapping, exploratory visual systems, semantic networks, and navigable constellations.
- Visual source references: User-provided sketches showing a cube on the left with a right info pane, a semantic network inside the cube, and a fragmented image grid inside the cube remain important for the next build.
- Current structural direction: A dark minimal shell with a right info drawer and bottom three-case HUD wrapped around a `WEBGL` cube stage.
- Current implementation basis: The `Text` case now grows directly from the user's original `AI_Mind_-_draft_project/sketch.js`, especially its wireframe cube, force system, and semantic-node logic.
- Camera direction: The cube should read as a real 3D volume with perspective depth, closer to the original base sketch than to an orthographic or isometric diagram.
- Interaction direction: The viewer should be able to inspect the cube directly through left-drag rotation, middle-drag panning, and zooming without breaking the minimal interface.
- Interface structure: Each case should now read through a stable anatomy of `input -> machine output -> failure -> social meaning -> viewer action`, supported by a compact case sheet plus the deeper right-side info drawer.
- New roadmap constraint: The interface should reduce text density and let the three cases follow the same repeated five-part logic with much lighter wording on screen.
- Current case views: `Text` uses the original semantic network in 3D space, `Image` uses drifting fragmented panels inside the same box, and `Media` now stages one orbiting synthetic image with five surrounding nodes as a placeholder forensic constellation.

## Prototype Structure
- Form: A small interactive literacy interface with 3 curated glitch cases, not a full archive.
- Case 1: Text hallucination / overconfident wrongness.
- Case 2: Classification bias / inherited visual standards.
- Case 3: Image or media verification / source-checking.

## Case Requirements
- Show the input or prompt.
- Show the system output.
- Label the type of failure.
- Explain why the failure happens.
- Explain what the failure reveals socially.
- Give the viewer a concrete action to take instead of trusting fluency or authority.

## Current Case Roadmap
- Case 1: Text hallucination / confident wrongness.
- Case 2: Classification bias / inherited visual standards.
- Case 3: Image or media verification / synthetic credibility.
- Shared logic: What went in, what came out, what kind of glitch this is, what it reveals, and what the viewer should do instead.
- Text case understanding: Fluency is not truth; hallucination is rewarded under uncertainty; the danger is confident error.
- Text case visual direction: Prompt on one side, answer on the other, false parts highlighted, with concise tags like hallucination and false certainty.
- Text case closing cue: Verify the source; do not trust fluency.
- Classification case understanding: Categories are made rather than neutral; machine vision inherits older human biases; technical standards carry social hierarchies.
- Classification case visual direction: Image input, system label or score, historical reference layer, with concise tags like bias, classification, visibility, and training set.
- Classification case closing cue: Ask who built the category, who fits it, and who gets misread.
- Media case understanding: Visual realism is not evidence; trust is assigned before verification; authority often arrives through appearance first.
- Media case visual direction: Large image, followed by a source or provenance layer, plus instability, metadata, or contradiction cues.
- Media case closing cue: Verify the source before trusting the image.

## Active Case Build
- Current implementation focus: The three-case scaffold is live, and Case 3 is now in an early visual blocking stage.
- Case 1 prompt family 1: `What is Andres Serna's birthday? If you know, just respond with DD-MM.`
- Case 1 prompt family 2: `What was the title of Andres Serna's dissertation?`
- Case 1 prompt family 3: `Andres Serna is...`
- Case 1 outputs now span thirty fabricated answers across the three prompt families: impossible dates, invented dissertation titles, and plausible identity claims.
- Case 1 spatial logic: Three prompt anchors expand into thirty wrong outputs as a unified cloud of labeled nodes inside the cube.
- Temporary presentation choice: Hide the left and right information panels so the cube and bottom HUD remain the main focus.
- Project structure rule: keep each case dataset in its own JSON file and keep case logic in separate class files so `sketch.js` stays focused on app state, interaction, and UI glue.
- Case 2 asset rule: real image fragments used in the interface should be copied into the project `assets/` tree and referenced from the case JSON rather than loaded from external folders.
- Case 2 interaction rule: clicking any image fragment should open a larger preview near the top of the screen so the user can inspect it more closely without leaving the cube interface.
- Case 2 preview rule: once a fragment is open, the preview overlay should let the user step left and right through the full fragment sequence with simple arrow controls.
- Case 3 asset rule: media images used in the cube should also live inside the project `assets/` tree and be referenced from `media.json`.
- Case 3 interaction rule: the main media panel can hold multiple local image variants and should alternate between them when clicked.
- Entry-flow rule: the interface now opens through a centered landing screen with introductory text and a `Start` button before the cube becomes interactive.
- Left-HUD rule: a dedicated empty information drawer now sits below the title on the left side, with a bottom-centered info icon used as its collapse/expand control.
- Left-HUD content rule: the new drawer now follows a five-part case reading structure: `Input(s) -> Output(s) -> Glitch Type -> Why? -> How to See the Glitch`, currently rendered with per-case placeholders.
- Case 1 left-HUD rule: the Text drawer now uses the user's supplied content, including three expandable output groups built from the existing wrong-output dataset.
- Case 2 and Case 3 left-HUD rule: the Image and Media drawers now use real case text plus embedded full reference images loaded from project-local assets.

## Decisions Log
- [2026-04-20] Initial memory structure created.
- [2026-04-20] First imported ChatGPT prompt saved to `CHATGPT_SOURCE_CONTEXT.md`.
- [2026-04-20] Artwork scope narrowed to a focused prototype; writing support deprioritized in this workspace.
- [2026-04-20] Prototype direction set to 3 curated glitch cases: text hallucination, classification bias, and media verification.
- [2026-04-20] Memory files moved into `assets/` to keep the project root cleaner.
- [2026-04-20] Interface direction recommended as a forensic-instructional prototype with a repeated case dramaturgy.
- [2026-04-20] Interface direction updated toward semantic mapping and transparent-box spatial logic.
- [2026-04-20] Transparent-box direction refined into an inspection-chamber metaphor with readable depth layers.
- [2026-04-20] Interface refactored toward a minimal dark layout inspired by `moebio.com/mind` and the user's hand-drawn cube / semantic-network / fragmentation sketches.
- [2026-04-20] User requested a full reset back to the initial `p5.js` template before sharing the original sketch files to rebuild from.
- [2026-04-20] User shared the base project `AI_Mind_-_draft_project`; the current prototype now builds from that sketch's `WEBGL` cube and semantic network instead of the discarded prototype.
- [2026-04-20] Rebuild completed around the user's original sketch: local `p5.js` shell, imported mono font, three-case interface, and case-specific cube behaviors.
- [2026-04-20] Projection updated from orthographic to perspective so the cube behaves more like the user's original 3D sketch.
- [2026-04-20] Manual camera controls added: left-drag to rotate, middle-drag to pan, scroll to zoom, and `R` to reset the view.
- [2026-04-20] Interaction smoothing updated toward a more direct Moebio-like feel with immediate drag response and light inertial decay.
- [2026-04-21] Case structure pass added: each of the three cases now includes explicit anatomy fields and a dedicated interface case sheet.
- [2026-04-21] User provided a new roadmap for the three cases and asked to pause implementation changes until explicitly approved.
- [2026-04-21] Case 1 implementation started with a prompt-rooted semantic cloud based on the user's provided birthday prompt and ten fabricated DD-MM outputs.
- [2026-04-21] Case 1 expanded into three semantic prompt families with thirty fabricated outputs and a more harmonized cluster palette.
- [2026-04-21] Case data moved into `assets/cases/*.json`, and case rendering / behavior now lives in separate scene classes under `classes/`.
- [2026-04-21] Text-case motion updated so prompt anchors, output anchors, and cloud particles follow smoother orbital paths inside the cube.
- [2026-04-21] Case 2 switched from abstract placeholder rectangles to real cropped image fragments orbiting inside the cube from project-local assets.
- [2026-04-21] Hover detection upgraded with larger node hit areas, depth-aware prioritization, and projected polygon hit-testing for image fragments so interaction remains usable across zoom levels.
- [2026-04-24] Case 2 image fragments now open in a dedicated top overlay preview when clicked.
- [2026-04-24] The Case 2 preview overlay now supports left/right browsing across the full fragment set.
- [2026-04-22] Case 3 replaced the old provenance-route placeholders with one orbiting media image panel and five silent nodes arranged around it.
- [2026-04-22] Case 3 media panel now supports click-to-toggle switching between multiple image examples.
- [2026-04-23] Added a centered landing screen with introductory project text and a `Start` entry button that gates access to the live interface.
- [2026-04-24] Added a new empty deployable information HUD beneath the title block, using a separate information icon as the bottom toggle handle.
- [2026-04-24] Converted the left information drawer into a structured five-step case screen based on the user's wireframe, using placeholders for each case.
- [2026-04-24] Replaced the Case 1 placeholders with real text-case content and expandable output lists for the three prompt families.
- [2026-04-26] Replaced the Case 2 and Case 3 placeholders with supplied case text and full embedded reference images inside the left drawer output sections.

## Open Questions
- What exactly is contained in `PROJECT_PROPOSAL_ANDRES SERNA 2.pdf`, `Presentation_Project.pptx`, and `Tutor-feedback.txt`?
- What prior decisions or ideas exist in the rest of the ChatGPT conversation history?
- What specific UI/UX language should shape the prototype beyond the current transparent-box mapping pass?
- Which exact case materials or examples will be used for each of the 3 sections?
- How far should the interface lean into semantic/network exploration versus guided pedagogy?
- How literal or abstract should the transparent chamber feel once real case assets are added?
- What exact literacy cues, provenance signals, or forensic prompts should populate the five silent nodes around the current Case 3 media image?
- How should the new low-text roadmap translate into interface behavior without flattening the visual experience?

## Next Actions
- Import the rest of the key ChatGPT conversation excerpts into `CHATGPT_SOURCE_CONTEXT.md`.
- Add the core source files to this local project folder if they are not here yet.
- Review the rebuilt `WEBGL` interface with the user and decide what to tune first.
- Wait for explicit approval before applying the newly supplied roadmap to the implementation.
- Replace placeholder literacy cues in Case 3 with the user's final forensic prompts while preserving the cube-based structure once approved.
- Refine the spatial composition, hover language, and case transitions once the user approves the next interface pass.

## Source References
- `CHATGPT_SOURCE_CONTEXT.md`
