"use client";

import type { Solution } from "@/lib/types";

interface Props {
  solution: Solution;
}

export default function SolutionView({ solution }: Props) {
  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>Solution</h2>
        <span className="badge">{solution.level}</span>
      </div>

      <div className="alert">
        <div className="small muted" style={{ marginBottom: "0.25rem" }}>
          Question
        </div>
        <div style={{ whiteSpace: "pre-wrap" }}>{solution.confirmedQuestion}</div>
      </div>

      {solution.confidenceNotes?.trim() && (
        <div className="alert warning small">
          <strong>Note:</strong> {solution.confidenceNotes}
        </div>
      )}

      <div className="stack">
        {solution.steps.map((step, i) => (
          <article key={i} className="step">
            <div className="step-header">
              <p className="step-title">
                <span className="step-index">#{i + 1}</span> {step.title}
              </p>
            </div>
            {step.math && <pre className="step-math">{step.math}</pre>}
            {step.why && (
              <p className="step-why">
                <strong>Why:</strong> {step.why}
              </p>
            )}
          </article>
        ))}
      </div>

      {solution.concept?.trim() && (
        <div className="concept">
          <strong>Concept to remember</strong>
          <p style={{ margin: "0.35rem 0 0" }}>{solution.concept}</p>
        </div>
      )}

      {solution.finalAnswer?.trim() && (
        <div className="final-answer">
          <h3>Final answer</h3>
          <p>{solution.finalAnswer}</p>
        </div>
      )}
    </div>
  );
}
