# Actual EPACK Content Integration Workflow (10-Step SOP)

Before replacing clearly labelled DEMO modules with live EPACK Petrochem employee training, follow this governance process for every approved video script and SOP document:

1. **Read & Verify Complete Script**: Confirm technical sign-off from EPACK Production, Quality Control, or EHS owners. Never invent missing machine parameters, chemical limits, or safety procedures.
2. **Segment into Logical Lessons**: Break long videos into focused 5–12 minute lessons inside `/admin/courses`.
3. **Define Learning Objectives**: Enter concise, measurable objectives per lesson.
4. **Author Simple Explanations**: Populate Key Learning Points and Glossary Definitions grounded strictly in the approved script.
5. **Attach Approved Visual Assets**: Replace `[EDUCATIONAL ILLUSTRATION]` placeholders with approved EPACK equipment photography or reviewed technical diagrams.
6. **Upload Private MP4 & Subtitles**: Use `/admin/videos` to upload the MP4 video and `.vtt`/`.srt` captions (SRT automatically converts to WebVTT). Replacing a video preserves historical learner completion records.
7. **Build Subject-Matched Interactive Activity**: Use `/admin/quizzes` (No-Code Activity Builder) to pair each lesson with the most appropriate activity type (Drag & Drop, Matching, Sequence, Hotspots, Branching Scenario, etc.). Never add countdown timers to high-stakes safety assessments unless formally approved.
8. **Author Assessment Questions & Explanations**: Add questions to the Question Bank with explanations and lesson references sourced directly from approved materials.
9. **Map to Course Level & Department Path**: Assign the module to the appropriate Level (01–09) and Department Learning Path in `/admin/departments`.
10. **Administrator Technical Approval & Versioning**: Keep new lessons in `pending_review` until EPACK technical sign-off, then switch status to `approved` and bump the course version in `/admin/courses`. Update `/admin/certificates` once EPACK officially approves certificate wording and authorised signatories.
