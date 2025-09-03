// controller/productInfoController.ts

import {
  scrapeAmazon,
  scrapeFlipkart,
  scrapeMeesho,
  scrapeMyntra,
} from "../scraper/platformScrapers.js";
import { getGeminiProductMetadata } from "../services/getGeminiProductMetadata.js";
import reshapeToSingleProduct from "../services/reShapeProduct.js";
import { analyzeYoutubeReviews } from "../services/youtubeService.js";


export const getProductInfo = async (req, res) => {
  const { query } = req.query;

  try {
    if (!query) {
      // No query? Send trending results
      console.log("🔍 [PRODUCT-CTRL] Fetching trending products from all platforms");
      
      const [amazon, flipkart, myntra] = await Promise.all([
        scrapeAmazon(null),
        scrapeFlipkart(null),
        scrapeMyntra(null)
      ]);

      console.log("✅ [PRODUCT-CTRL] Trending products fetched successfully");
      return res.status(200).json({
        products: {
          amazon,
          flipkart,
          myntra
        },
        geminiData: null,
        youtubeInsights: null
      });
    }

    console.log(`🔍 [PRODUCT-CTRL] Processing search for: "${query}"`);

    const geminiData = await getGeminiProductMetadata(query);
    const finalQuery = geminiData.corrected_name;
    const platforms = geminiData.available_on;

    console.log(`🤖 [PRODUCT-CTRL] Gemini corrected query: "${finalQuery}", platforms: ${Object.keys(platforms).filter(k => platforms[k]).join(', ')}`);

    const scrapeTasks = [];
    const products = {};

    if (platforms.amazon) scrapeTasks.push(scrapeAmazon(finalQuery).then(d => products.amazon = d));
    if (platforms.flipkart) scrapeTasks.push(scrapeFlipkart(finalQuery).then(d => products.flipkart = d));
    // if (platforms.meesho) scrapeTasks.push(scrapeMeesho(finalQuery).then(d => products.meesho = d));
    if (platforms.myntra) scrapeTasks.push(scrapeMyntra(finalQuery).then(d => products.myntra = d));

    await Promise.all(scrapeTasks);
    console.log(`🔍 [PRODUCT-CTRL] All platform scraping completed`);

  const youtubeSummary = await analyzeYoutubeReviews(finalQuery, geminiData);
    console.log(`📺 [PRODUCT-CTRL] YouTube analysis completed`);

    const singleProductView = reshapeToSingleProduct(
      { products, geminiData, youtubeInsights: youtubeSummary },
      finalQuery // or a nicer display name if you have one separately
    );

    console.log(`✅ [PRODUCT-CTRL] Product data successfully processed for: "${query}"`);
    res.status(200).json({
      product: singleProductView.product,
      variants: singleProductView.variants,
      geminiData,
      youtubeInsights: youtubeSummary
    });
  } catch (err) {
    console.error(`❌ [PRODUCT-CTRL] Error: ${err.message}`);
    res.status(500).json({ error: "Internal Server Error" });
  }
};
