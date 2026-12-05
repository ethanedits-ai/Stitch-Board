import { AiTailorAnalysis, BoardId, StoredImage } from "../types";
import { storedImageToBase64 } from "./imageUtils";

export interface AnalyzeFabricParams {
  image: StoredImage;
  notes?: string;
  board?: BoardId;
  subject?: string;
}

export async function requestAiTailorAnalysis({
  image,
  notes,
  board,
  subject,
}: AnalyzeFabricParams): Promise<AiTailorAnalysis> {
  const { base64, mimeType } = await storedImageToBase64(image);

  const response = await fetch("/api/ai-tailor", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType,
      notes: notes ?? "",
      board,
      subject,
    }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof payload?.error === "string"
        ? payload.error
        : `AI Tailor request failed (${response.status}).`
    );
  }

  if (!payload?.analysis) {
    throw new Error("AI Tailor response was missing structured analysis data.");
  }

  return payload.analysis as AiTailorAnalysis;
}
