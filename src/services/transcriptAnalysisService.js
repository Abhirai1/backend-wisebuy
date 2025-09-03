import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

/**
 * Analyze a YouTube video transcript and return insights
 * @param {string} transcriptText - Full transcript text
 * @returns {Promise<{summary:string, positives:string[], negatives:string[]}>}
 */
export async function analyzeTranscript(transcriptText) {
  if (!transcriptText || transcriptText.trim().length < 50) {
    return { summary: "Transcript too short or unavailable.", positives: [], negatives: [] };
  }

  const prompt = `Analyze this YouTube video transcript. Provide a concise summary, highlight 3-5 positive points and 3-5 negative points about the product.

Return ONLY valid JSON with this exact schema:
{
  "summary": "...",
  "positives": ["...", "..."],
  "negatives": ["...", "..."]
}

Transcript:
${transcriptText}`.trim();

  try {
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    const raw = result.response.text().trim();
    const cleaned = raw.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
    const data = JSON.parse(cleaned);
    // normalize arrays
    return {
      summary: typeof data.summary === "string" ? data.summary : "",
      positives: Array.isArray(data.positives) ? data.positives.slice(0, 5) : [],
      negatives: Array.isArray(data.negatives) ? data.negatives.slice(0, 5) : [],
    };
  } catch (err) {
    console.warn("⚠️ Transcript analysis failed:", err.message);
    return { summary: "Analysis unavailable.", positives: [], negatives: [] };
  }
}
