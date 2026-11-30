// Gemini model used for receipt scanning and monthly insights.
// Google retires model versions regularly (gemini-1.5-flash now returns 404),
// so the model can be overridden with GEMINI_MODEL without a code change.
// See https://ai.google.dev/gemini-api/docs/models for current model IDs.
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
