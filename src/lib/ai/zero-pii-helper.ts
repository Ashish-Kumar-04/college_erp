import "server-only";
import { stripPiiFromPrompt } from "@/lib/validators/operations";

export async function runZeroPiiAssistant(params: {
  mode: "teacher_draft_homework" | "student_concept_helper";
  prompt: string;
}): Promise<{ enabled: boolean; text: string }> {
  if (process.env.ENABLE_AI_FEATURES !== "true") {
    return {
      enabled: false,
      text: "AI features are disabled by school policy (ENABLE_AI_FEATURES=false).",
    };
  }

  const sanitizedPrompt = stripPiiFromPrompt(params.prompt).slice(0, 600);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      enabled: true,
      text: `[Offline AI Preview — Zero PII sent] Topic received: "${sanitizedPrompt}". Configure GEMINI_API_KEY for live responses.`,
    };
  }

  const systemInstruction =
    params.mode === "teacher_draft_homework"
      ? "Draft a clear, age-appropriate K-12 homework assignment with 3 concise questions and a grading rubric. Never ask for student personal info."
      : "Explain this K-12 school concept clearly step-by-step in friendly language without solving graded exam questions verbatim.";

  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemInstruction}\n\nPrompt: ${sanitizedPrompt}` }] }],
      }),
    }
  );

  if (!resp.ok) {
    return { enabled: true, text: "AI helper is temporarily unavailable." };
  }

  const json = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const answer = json.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
  return { enabled: true, text: answer };
}
