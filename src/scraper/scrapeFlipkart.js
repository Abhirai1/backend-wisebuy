
import { scrapeFlipkartProducts } from "../services/flipkartScrapingService.js";

const scrapeFlipkart = async (query) => {
  try {
    const searchType = query ? `search: "${query}"` : "trending products";
    console.log(`🛒 [FLIPKART] Starting scrape - ${searchType}`);
    
    // Use local service instead of external Python API
    const products = await scrapeFlipkartProducts(query);
    
    if (products && products.length > 0) {
      // Check if these are fallback products
      const hasFallbackData = products.some(p => p.image && p.image.includes('placeholder'));
      
      if (hasFallbackData) {
        console.log(`🎯 [FLIPKART] Smart fallback data provided - ${products.length} curated products`);
      } else {
        console.log(`✅ [FLIPKART] Live scraping successful - ${products.length} products found`);
      }
      
      return products;
    } else {
      console.log(`⚠️ [FLIPKART] No products found for ${searchType}`);
      return [];
    }
  } catch (err) {
    console.error(`❌ [FLIPKART] Scraping failed: ${err.message}`);
    return [];
  }
};

export default scrapeFlipkart;