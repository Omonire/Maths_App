export type Level = "beginner" | "advanced";

export interface SolutionStep {
  title: string;
  math: string;
  why: string;
}

export interface Solution {
  confirmedQuestion: string;
  level: Level;
  steps: SolutionStep[];
  concept: string;
  finalAnswer: string;
  confidenceNotes: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type AppStage =
  | "input"
  | "recognising"
  | "confirm"
  | "solving"
  | "solution"
  | "error";

export interface AppState {
  stage: AppStage;
  imagePreview: string | null;
  recognisedText: string;
  confirmedQuestion: string;
  level: Level;
  solution: Solution | null;
  chat: ChatMessage[];
  error: string;
  chatBusy: boolean;
}
