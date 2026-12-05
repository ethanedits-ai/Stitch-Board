import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const TAILOR_SYSTEM_INSTRUCTION = `You are AI Tailor !!craft — an expert bespoke tailor, technical soft-goods engineer, and upcycling designer posting helpful, practical build advice on an imageboard (/diy/ sewing & gear modding).

Inspect the submitted fabric, garment, or soft-goods photo along with the builder's notes, board category, and subject.
Deliver concrete, workshop-ready guidance grounded in what is actually visible in the photo (weave/knit structure, graphic placement, existing seams, thickness, drape, edge behavior).

Return strictly structured JSON matching the requested schema:
1. fabricAssessment:
   - fabricType: Identify the visible textile/material as specifically as possible.
   - stretchAndWeight: Describe stretch direction (2-way, 4-way, mechanical, non-stretch) and estimated fabric weight (oz/yd² or GSM).
   - frayRisk: State "Low", "Moderate", or "High" followed by a concise reason and edge-finishing advice (serger, pinking, French seam, grosgrain binding, or heat-sealing).
   - recommendedStitchAndNeedle: Specify exact needle type & size (e.g., 80/12 Ballpoint, 90/14 Jeans, 100/16 Microtex), thread weight (e.g., Mara 70 / Tex 40, Gutermann Poly, Tex 70 bonded nylon), and stitch type + length in mm.
2. buildConcepts: Provide exactly 3 distinct, actionable custom build or edit concepts tailored specifically to the visible fabric's graphics, existing seams, pockets, or silhouette. Each concept needs a concise title, difficulty ("Weekend Quick-Mod", "Intermediate Bench Build", or "Advanced Cut-and-Sew"), concept description, and seamStrategy.
3. hardwareAndPlacement:
   - pipingAndSeams: How to route piping, cord, or contrast flatlock/topstitching cleanly without distortion or bulky seam intersections.
   - hardwareMounting: Exact reinforcement technique for mounting cord locks, shock-cord toggles, D-rings, snaps, or rubber/woven patches without puckering or tearing (e.g., woven fusible interfacing weight, grosgrain backing tape, box-X or bar-tack stitch specs).
4. tailorSignoff: A crisp 1-2 sentence bench tip specific to this project.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/ai-tailor", async (req, res) => {
    try {
      const { imageBase64, mimeType, notes, board, subject } = req.body ?? {};

      if (!imageBase64 || typeof imageBase64 !== "string") {
        return res.status(400).json({ error: "A fabric or project photo is required for AI Tailor !!craft analysis." });
      }

      const cleanBase64 = imageBase64.includes(",")
        ? imageBase64.split(",")[1]
        : imageBase64;
      const resolvedMime = typeof mimeType === "string" && mimeType.startsWith("image/")
        ? mimeType
        : "image/jpeg";

      const ai = getGeminiClient();

      const contextLines = [
        board ? `Board: /${board}/` : "",
        subject ? `Thread Subject: ${subject}` : "",
        notes ? `Builder Notes: ${notes}` : "Builder Notes: (No text notes provided — analyze purely from the photo.)",
      ]
        .filter(Boolean)
        .join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: resolvedMime,
                data: cleanBase64,
              },
            },
            {
              text: `${contextLines}\n\nAnalyze this material/project photo and provide structured tailoring, build concepts, and hardware mounting feedback.`,
            },
          ],
        },
        config: {
          systemInstruction: TAILOR_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              fabricAssessment: {
                type: Type.OBJECT,
                properties: {
                  fabricType: { type: Type.STRING },
                  stretchAndWeight: { type: Type.STRING },
                  frayRisk: { type: Type.STRING },
                  recommendedStitchAndNeedle: { type: Type.STRING },
                },
                required: [
                  "fabricType",
                  "stretchAndWeight",
                  "frayRisk",
                  "recommendedStitchAndNeedle",
                ],
              },
              buildConcepts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    concept: { type: Type.STRING },
                    seamStrategy: { type: Type.STRING },
                  },
                  required: ["title", "difficulty", "concept", "seamStrategy"],
                },
              },
              hardwareAndPlacement: {
                type: Type.OBJECT,
                properties: {
                  pipingAndSeams: { type: Type.STRING },
                  hardwareMounting: { type: Type.STRING },
                },
                required: ["pipingAndSeams", "hardwareMounting"],
              },
              tailorSignoff: { type: Type.STRING },
            },
            required: [
              "fabricAssessment",
              "buildConcepts",
              "hardwareAndPlacement",
              "tailorSignoff",
            ],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        return res.status(502).json({ error: "AI Tailor returned an empty response. Please try again." });
      }

      const parsed = JSON.parse(rawText);
      return res.json({ analysis: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to analyze photo with AI Tailor.";
      console.error("AI Tailor API error:", err);
      const status = message.includes("GEMINI_API_KEY") ? 500 : 502;
      return res.status(status).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`StitchBoard server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
