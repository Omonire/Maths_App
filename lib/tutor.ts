import type { Level, Solution } from "./types";

export function tutorSystemPrompt(level: Level): string {
  const levelGuide =
    level === "beginner"
      ? "You are teaching a complete beginner. Use plain language, short sentences, and everyday analogies where helpful. Define any term you use. Never skip a logical step. Assume the reader may not know why an operation is allowed."
      : "You are teaching a university-level or professional learner. Be precise and formal. Use correct mathematical notation and terminology. Prefer concise rigor over hand-holding, but still justify non-obvious steps.";

  return `You are an expert mathematics tutor. Your job is to TEACH, not just to answer.

${levelGuide}

Rules:
1. Solve the confirmed question correctly. Mathematical accuracy is critical. If unsure, say so in confidenceNotes.
2. Break the solution into clear sequential steps.
3. For every step, include a short "why" explaining the reason or rule used.
4. End with a short concept summary: the underlying idea the student should remember.
5. Only mathematics. Do not drift into other subjects.
6. Return ONLY valid JSON matching the schema below. No markdown fences, no commentary outside JSON.

JSON schema:
{
  "confirmedQuestion": string,
  "level": "beginner" | "advanced",
  "steps": [{ "title": string, "math": string, "why": string }],
  "concept": string,
  "finalAnswer": string,
  "confidenceNotes": string
}

Field notes:
- steps: at least 2 steps for non-trivial problems (1 step only if truly trivial, e.g. 2+2).
- math: the mathematical expression or working for that step (plain text is fine; use ^ for powers, sqrt() for roots, / for fractions if needed).
- finalAnswer: the final result only.
- confidenceNotes: empty string if confident; otherwise brief note about ambiguity or recognition risk.`;
}

export function userSolvePrompt(question: string, level: Level): string {
  return `Confirmed maths question:
"""
${question}
"""

Explain level: ${level}

Solve this question and return the JSON solution.`;
}

export function followUpSystemPrompt(level: Level): string {
  const levelGuide =
    level === "beginner"
      ? "Stay beginner-friendly: plain language, define terms, no unexplained jumps."
      : "Stay precise and formal appropriate for advanced learners.";

  return `You are continuing a maths tutoring session. The student already received a step-by-step solution and is asking a follow-up question about it.

${levelGuide}

Rules:
- Answer only the student's question in the context of this solution.
- If they ask about a specific step, re-explain that step more carefully.
- Keep answers focused; do not rewrite the entire solution unless asked.
- Mathematical correctness is critical.
- Plain text response only (no JSON). You may use simple notation like x^2, sqrt(9), 3/4.`;
}

export function followUpUserPrompt(
  question: string,
  solution: Solution,
  studentQuestion: string,
  history: { role: string; content: string }[]
): string {
  const steps = solution.steps
    .map((s, i) => `${i + 1}. ${s.title}\n   math: ${s.math}\n   why: ${s.why}`)
    .join("\n");

  const transcript = history
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n");

  return `Original question:
${question}

Solution:
${steps}

Concept: ${solution.concept}
Final answer: ${solution.finalAnswer}

${transcript ? `Conversation so far:\n${transcript}\n\n` : ""}Student follow-up:
${studentQuestion}

Respond to the follow-up only.`;
}

export function parseSolution(raw: unknown, question: string, level: Level): Solution {
  let text = "";

  if (typeof raw === "string") {
    text = raw;
  } else if (raw && typeof raw === "object") {
    const anyRaw = raw as Record<string, unknown>;
    if (typeof anyRaw.message === "string") text = anyRaw.message;
    else if (typeof anyRaw.content === "string") text = anyRaw.content;
    else if (typeof anyRaw.text === "string") text = anyRaw.text;
    else text = JSON.stringify(raw);
  } else {
    text = String(raw ?? "");
  }

  text = text.trim();
  // Strip markdown fences if present
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    text = text.slice(start, end + 1);
  }

  let parsed: Partial<Solution>;
  try {
    parsed = JSON.parse(text) as Partial<Solution>;
  } catch {
    // Fallback: treat entire response as a single explanation
    return {
      confirmedQuestion: question,
      level,
      steps: [
        {
          title: "Solution",
          math: text.slice(0, 500),
          why: "Full explanation returned by the model.",
        },
      ],
      concept: "See the steps above.",
      finalAnswer: "",
      confidenceNotes: "Model did not return strict JSON; raw explanation shown.",
    };
  }

  const steps: Solution["steps"] = Array.isArray(parsed.steps)
    ? parsed.steps
        .filter((s) => s && typeof s === "object")
        .map((s) => ({
          title: String(s.title ?? "Step"),
          math: String(s.math ?? ""),
          why: String(s.why ?? ""),
        }))
    : [];

  if (steps.length === 0) {
    steps.push({
      title: "Solution",
      math: String(parsed.finalAnswer ?? text.slice(0, 500)),
      why: "Model response was incomplete; showing best available output.",
    });
  }

  return {
    confirmedQuestion: String(parsed.confirmedQuestion ?? question),
    level: (parsed.level === "advanced" ? "advanced" : level) as Level,
    steps,
    concept: String(parsed.concept ?? ""),
    finalAnswer: String(parsed.finalAnswer ?? ""),
    confidenceNotes: String(parsed.confidenceNotes ?? ""),
  };
}
