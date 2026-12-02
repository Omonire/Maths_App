# Maths_App — MVP Requirements

**Status:** Draft for approval  
**SDLC stage:** Analysis  
**Last updated:** 2026-12-02

---

## 1. Product summary

AI-powered mathematics tutor. Student photographs (or pastes) a maths question and receives a **step-by-step teaching explanation**, not just an answer. Follow-up questions are allowed on the same solution.

**Product principle:** Never prioritise getting the answer over helping the student understand how to arrive at the answer.

---

## 2. Decisions (confirmed)

| Decision | Choice |
|---|---|
| Subject scope | Mathematics only (v1) |
| Input types | Handwriting, printed photo, typed/pasted — **all supported** |
| Input safety | Always show **recognised question** for user confirmation before solving |
| Audience | Beginners **and** professionals (style adapts; default = beginner-friendly) |
| AI / OCR provider | **Puter.js** (anonymous / free user-pays tier) |
| Backend | **None for MVP** — frontend + Puter.js only |
| Database | Optional Puter KV for local history; not required for core flow |
| Accounts | Puter sign-in when needed; anonymous allowed for lighter use |
| Monetisation | None in v1 |

---

## 3. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR1 | Upload photo **or** type/paste a maths question | P0 |
| FR2 | System extracts text/math via OCR (handwriting + print) | P0 |
| FR3 | Display **recognised question**; user must confirm or edit before solve | P0 |
| FR4 | Generate step-by-step solution: each step + why it is needed | P0 |
| FR5 | Beginner-friendly language by default; denser mode for advanced users | P1 |
| FR6 | Concept summary: the underlying idea behind the solution | P0 |
| FR7 | Follow-up chat bound to the confirmed question/solution | P0 |
| FR8 | Clear error states: bad image, no maths found, AI failure | P0 |
| FR9 | Optional: save recent questions (Puter KV) | P2 |

### Explicitly out of scope (v1)

- Physics, chemistry, biology or any non-maths subject
- Payments / subscriptions
- Sharing, social, classroom admin
- Guaranteed handwritten accuracy (UI must warn when recognition is uncertain)
- Offline mode
- Native mobile apps (responsive web only)

---

## 4. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR1 | Mobile-first UI (students use phones) |
| NFR2 | Typical solve flow completes in ~15s or less on free tier |
| NFR3 | Never show a solution without first showing the recognised question |
| NFR4 | Math errors must be reducible: confirmation step + golden test set |
| NFR5 | Zero developer infrastructure cost (Puter user-pays + Vercel free) |
| NFR6 | Works in modern browsers; no API keys in code |
| NFR7 | Accessible: readable contrast, large tap targets, keyboard usable |

---

## 5. User stories (MVP)

1. **As a student**, I upload a photo of a handwritten question so I don’t retype it.
2. **As a student**, I confirm the AI read my question correctly before it solves it.
3. **As a student**, I see numbered steps with a short “why” under each step.
4. **As a beginner**, explanations use simple language and analogies.
5. **As an advanced user**, I can switch to a denser, more formal explanation.
6. **As a confused student**, I ask “why did you do step 2?” and get an answer about *this* solution.
7. **As a user**, I see a friendly error if the photo is blurry or not maths.

---

## 6. Acceptance criteria (core flow)

- [ ] User can upload image or type a question
- [ ] Recognised question is shown and editable before solve
- [ ] Solution contains ≥2 steps, each with a “why”
- [ ] Concept summary is present
- [ ] At least one follow-up question works in session
- [ ] Handwriting path shows accuracy warning until confirmation
- [ ] Non-math image → clear error, not a fake solution
- [ ] Golden-set spot check: 30 questions, solutions match known answers

---

## 7. Open items (non-blocking for build)

- Final product name / branding
- Default “level” wording in UI (School / University / Both)
- Whether anonymous Puter limits are enough for class testing (watch for `402` / rate limits)

---

## 8. Risks

| Risk | Mitigation |
|---|---|
| Handwriting OCR misreads symbols | Mandatory confirm/edit step; show warning |
| LLM teaches wrong method | Golden test set; prompt constraints; human review of failures |
| Free-tier rate limits during demo | Cache last solution; stagger requests; document limits |
| Scope creep (other subjects) | This document is the gate — changes need explicit approval |
