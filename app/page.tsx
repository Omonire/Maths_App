"use client";

import { useCallback, useState } from "react";
import QuestionInput from "./components/QuestionInput";
import ConfirmQuestion from "./components/ConfirmQuestion";
import SolutionView from "./components/SolutionView";
import FollowUpChat from "./components/FollowUpChat";
import type { AppState, ChatMessage, Level, Solution } from "@/lib/types";
import { chatComplete, ocrImage } from "@/lib/puter";
import { parseSolution, tutorSystemPrompt, userSolvePrompt } from "@/lib/tutor";

const initialState: AppState = {
  stage: "input",
  imagePreview: null,
  recognisedText: "",
  confirmedQuestion: "",
  level: "beginner",
  solution: null,
  chat: [],
  error: "",
  chatBusy: false,
};

export default function HomePage() {
  const [state, setState] = useState<AppState>(initialState);

  const patch = (partial: Partial<AppState>) =>
    setState((s) => ({ ...s, ...partial }));

  const handleLevel = (level: Level) => patch({ level });

  const reset = () => setState({ ...initialState, level: state.level });

  const backToInput = () =>
    patch({
      stage: "input",
      error: "",
      recognisedText: "",
      confirmedQuestion: "",
      solution: null,
      chat: [],
    });

  const runSolve = useCallback(
    async (question: string, level: Level) => {
      patch({
        stage: "solving",
        confirmedQuestion: question,
        solution: null,
        chat: [],
        error: "",
      });

      try {
        const raw = await chatComplete([
          { role: "system", content: tutorSystemPrompt(level) },
          { role: "user", content: userSolvePrompt(question, level) },
        ]);
        const solution: Solution = parseSolution(raw, question, level);
        patch({ stage: "solution", solution });
      } catch (err) {
        patch({
          stage: "error",
          error: err instanceof Error ? err.message : "Failed to solve the question.",
        });
      }
    },
    []
  );

  const handleSubmit = async (
    input: { kind: "text"; text: string } | { kind: "image"; file: File }
  ) => {
    if (input.kind === "text") {
      patch({
        stage: "confirm",
        recognisedText: input.text,
        confirmedQuestion: input.text,
        imagePreview: null,
        error: "",
      });
      return;
    }

    patch({
      stage: "recognising",
      imagePreview: URL.createObjectURL(input.file),
      recognisedText: "",
      error: "",
    });

    try {
      const text = await ocrImage(input.file);
      patch({ stage: "confirm", recognisedText: text });
    } catch (err) {
      patch({
        stage: "error",
        error: err instanceof Error ? err.message : "Could not read the image.",
      });
    }
  };

  const setChat = (chat: ChatMessage[]) => patch({ chat });

  return (
    <main className="container">
      <header className="header">
        <div className="brand">
          <h1>Maths_App</h1>
          <p>Learn the steps — not just the answer.</p>
        </div>
        {state.stage !== "input" && (
          <button type="button" className="btn secondary" onClick={reset}>
            New question
          </button>
        )}
      </header>

      {state.stage === "input" && (
        <QuestionInput
          level={state.level}
          onLevelChange={handleLevel}
          onSubmit={handleSubmit}
          busy={false}
        />
      )}

      {state.stage === "recognising" && (
        <div className="card stack">
          <h2 style={{ margin: 0 }}>Reading your image…</h2>
          <p className="muted" style={{ margin: 0 }}>
            <span className="spinner" /> Running OCR (handwriting-aware). This can
            take a few seconds.
          </p>
          {state.imagePreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="preview" src={state.imagePreview} alt="Uploading" />
          )}
        </div>
      )}

      {state.stage === "confirm" && (
        <ConfirmQuestion
          recognisedText={state.recognisedText}
          imagePreview={state.imagePreview}
          busy={false}
          onConfirm={(q) => void runSolve(q, state.level)}
          onBack={backToInput}
        />
      )}

      {state.stage === "solving" && (
        <div className="card stack">
          <h2 style={{ margin: 0 }}>Building your explanation…</h2>
          <p className="muted" style={{ margin: 0 }}>
            <span className="spinner" /> Writing steps, reasons, and the concept
            summary.
          </p>
          <div className="alert">
            <div className="small muted" style={{ marginBottom: "0.25rem" }}>
              Solving
            </div>
            <div style={{ whiteSpace: "pre-wrap" }}>{state.confirmedQuestion}</div>
          </div>
        </div>
      )}

      {state.stage === "solution" && state.solution && (
        <div className="stack">
          <SolutionView solution={state.solution} />
          <FollowUpChat
            question={state.confirmedQuestion}
            solution={state.solution}
            level={state.level}
            chat={state.chat}
            onChatChange={setChat}
          />
        </div>
      )}

      {state.stage === "error" && (
        <div className="card stack">
          <h2 style={{ margin: 0 }}>Something went wrong</h2>
          <div className="alert error">{state.error}</div>
          <div className="row">
            <button type="button" className="btn" onClick={backToInput}>
              Try again
            </button>
            <button type="button" className="btn secondary" onClick={reset}>
              Start over
            </button>
          </div>
        </div>
      )}

      <footer className="footer">
        Mathematics only · Puter.js user-pays AI · Confirm every recognised question
        before solving.
      </footer>
    </main>
  );
}
