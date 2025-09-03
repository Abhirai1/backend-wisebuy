// Required dependencies
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import { smartPlatformCorrection } from "../utils/smartPlatformCorrection.js"

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const generateGeminiPrompt = (query) => `
You are a smart e-commerce assistant.

A user has searched for the product: "${query}"

Your task is to identify the most likely product category and determine whether this product would typically be available on each of the following platforms:
- Amazon
- Flipkart
- Meesho
- Myntra

Also correct the product name if there is a spelling mistake.

Return your response strictly in the following JSON format:

{
  "corrected_name": "<corrected or standardized product name>",
  "category": "<predicted category>",
  "available_on": {
    "amazon": true/false,
    "flipkart": true/false,
    "meesho": true/false,
    "myntra": true/false
  }
}

If you're unsure, make your best educated guess.
`;

export async function getGeminiProductMetadata(query) {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = generateGeminiPrompt(query);
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}") + 1;
    const jsonString = text.slice(jsonStart, jsonEnd);

    const parsed = JSON.parse(jsonString);

    // 🔧 Apply optimized correction
    parsed.available_on = smartPlatformCorrection({
      ...parsed.available_on,
    }, parsed.category, query);

    return parsed;
  } catch (err) {
    console.error("🔥 Gemini parse error:", err.message);

    return {
      corrected_name: query,
      category: "miscellaneous",
      available_on: smartPlatformCorrection({
        amazon: true,
        flipkart: true,
        meesho: false,
        myntra: false
      }, "miscellaneous", query)
    };
  }
}
