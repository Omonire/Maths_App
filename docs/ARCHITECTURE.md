# Maths_App — Architecture (MVP)

**Status:** Draft for approval  
**SDLC stage:** Design  
**Last updated:** 2026-12-02

---

## 1. Architecture decision

**Chosen model:** Frontend-only + Puter.js (serverless, keyless, user-pays)

### Why not the original proposed stack?

| Original proposal | MVP decision | Reason |
|---|---|---|
| React/Next.js frontend | **Next.js** | Still best fit; deploys free on Vercel |
| Python/FastAPI backend | **Removed** | Puter.js runs AI + OCR from the browser; no server to maintain solo |
| Separate multimodal AI API | **Puter AI Gateway** | One SDK: OCR + chat + vision; no API keys |
| PostgreSQL | **Puter KV (optional)** | History is nice-to-have, not core; SQL unnecessary for v1 |
| Vercel + backend hosting | **Vercel only** | Single deploy target; $0 |

**Trade-off accepted:** Less control over server-side prompt isolation and validation. Mitigated by confirm-question step + golden tests. Revisit a thin backend only if we need secret prompts or heavy validation.

---

## 2. High-level diagram

```
┌─────────────────────────────────────────┐
│  Next.js on Vercel                      │
│  ┌──────────────┐  ┌─────────────────┐  │
│  │ Upload / Type│→ │ Confirm question│  │
│  └──────────────┘  └────────┬────────┘  │
│                             ▼           │
│                    ┌─────────────────┐  │
│                    │ Solution view   │  │
│                    │ steps + whys    │  │
│                    │ concept summary │  │
│                    └────────┬────────┘  │
│                             ▼           │
│                    ┌─────────────────┐  │
│                    │ Follow-up chat  │  │
│                    └─────────────────┘  │
└─────────────────────┬───────────────────┘
                      │ puter.js (browser)
                      ▼
        ┌──────────────────────────────┐
        │ Puter                        │
        │  • img2txt()  → OCR          │
        │  • chat()     → tutor LLM    │
        │  • auth       → optional     │
        │  • db (KV)    → history      │
        └──────────────────────────────┘
```

---

## 3. Core pipeline

```
Image or text
    → puter.ai.img2txt()          [if image]
    → raw extracted text
    → USER CONFIRMS / EDITS       [mandatory gate]
    → puter.ai.chat() + tutor prompt
    → structured teaching output
    → render steps / whys / concept
    → follow-up chat keeps prior context
```

**Hard rule:** No solve call until the user confirms the recognised question.

---

## 4. Tutor output contract (prompt design)

The LLM must return a stable shape, e.g. JSON:

```json
{
  "confirmedQuestion": "string",
  "level": "beginner | advanced",
  "steps": [
    { "title": "string", "math": "string", "why": "string" }
  ],
  "concept": "string",
  "finalAnswer": "string",
  "confidenceNotes": "string"
}
```

- `math` fields may use LaTeX-ish plain text; render with a simple math renderer (e.g. KaTeX) in a later polish pass — **not blocking for first slice**
- `level` driven by UI toggle (default beginner)
- Follow-up prompts include: confirmed question + full step list + prior chat

---

## 5. Suggested models (via Puter)

| Role | Candidate (check live catalogue) | Notes |
|---|---|---|
| OCR | `puter.ai.img2txt()` default or `provider: "mistral"` | Handwriting: test both; keep confirmation gate |
| Tutor (default) | Strong multimodal/chat model (e.g. Gemini Flash class) | Cheap + fast for free tier |
| Tutor (advanced) | Stronger reasoning model optional toggle | Only if free-tier limits allow |

Use `puter.ai.listModels()` at runtime; pin 1–2 models in config after testing — do not hardcode untested IDs in production UI.

---

## 6. Frontend structure (proposed)

```
Maths_App/
├── docs/
│   ├── REQUIREMENTS.md
│   └── ARCHITECTURE.md
├── README.md
└── app/                    # Next.js App Router (when coding starts)
    ├── page.tsx            # Home: upload + type
    ├── solve/page.tsx      # Confirm → solution → chat
    └── components/
        ├── QuestionInput.tsx
        ├── ConfirmQuestion.tsx
        ├── SolutionView.tsx
        ├── StepCard.tsx
        └── FollowUpChat.tsx
```

No `api/` routes required for MVP unless Puter must be called server-side (it should not).

---

## 7. Data

| Data | Store | Lifetime |
|---|---|---|
| Current session Q+A | React state / memory | Tab session |
| Recent history (optional) | `puter.db` KV | User-scoped |
| Golden test set | Repo file `tests/golden/*.json` | Permanent |
| Secrets | None | — |

---

## 8. Deployment

| Piece | Target |
|---|---|
| App | Vercel (free) |
| AI/OCR | Puter (user-pays; you $0) |
| Domain | Optional later |
| CI | Optional later (GitHub Actions) |

**Checklist before first deploy:**
- [ ] Puter script loaded correctly
- [ ] No API keys in repo
- [ ] Mobile viewport tested
- [ ] Error states for OCR failure / non-math / rate limit

---

## 9. Testing strategy (math correctness)

1. **Golden set:** 30 questions (arithmetic, algebra, fractions, roots, equations, inequalities, simple calculus if in scope) with known correct step answers  
2. **Recognition tests:** clean print, messy handwriting, bad lighting, non-math photo  
3. **Manual UX:** classmate can follow explanation without you explaining it  
4. **Regression:** re-run golden set after any prompt change  

---

## 10. Build order (thin vertical slices)

| Slice | Outcome | SDLC |
|---|---|---|
| 0 | Docs approved, repo structure | Planning / Analysis / Design |
| 1 | Paste typed question → teaching solution | Coding |
| 2 | Image → OCR → confirm → solution | Coding |
| 3 | Follow-up chat | Coding |
| 4 | Level toggle (beginner/advanced) | Coding |
| 5 | Golden set + fix prompt failures | Testing |
| 6 | Polish UI, errors, mobile | Testing |
| 7 | Vercel deploy + share link | Deployment |
| 8 | Collect feedback, backlog fixes | Maintenance |

**Do not start slice 2 until slice 1 teaching quality is acceptable.** The product is the explanation, not the camera.

---

## 11. Approval gate

No application code until you reply **approved** (or request changes) on:

1. `docs/REQUIREMENTS.md`
2. `docs/ARCHITECTURE.md`
