// utils/fallbackImage.js
import axios from "axios";
import * as cheerio from "cheerio";

export const getGoogleFallbackImage = async (productName) => {
  try {
    const query = encodeURIComponent(`${productName} product photo`);
    const url = `https://duckduckgo.com/?q=${query}&iax=images&ia=images`;

    const { data } = await axios.get(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
      },
    });

    const tokenMatch = data.match(/vqd='(.*?)'/);
    if (!tokenMatch) return null;

    const vqd = tokenMatch[1];
    const apiUrl = `https://duckduckgo.com/i.js?l=us-en&o=json&q=${query}&vqd=${vqd}`;

    const response = await axios.get(apiUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
      },
    });

    const results = response.data.results;
    const image = results.find((img) => img.image && img.image.startsWith("https"));

    return image?.image || null;
  } catch (err) {
    console.error("🔴 Failed to fetch fallback image:", err.message);
    return null;
  }
};
