import { robustScrapeProduct, robustSearchProducts } from './robustScrapingService.js';
import { calculateAuthenticityScore } from '../services/authenticityService.js';

/**
 * Enhanced Amazon Scraper using the robust scraping service
 * This replaces your existing scrapeAmazon.js with better error handling and resilient selectors
 */

const TIMEOUTS = {
  TOTAL_OPERATION: 45000,
  BROWSER_LAUNCH: 15000,
  PAGE_LOAD: 30000
};

/**
 * Enhanced Amazon scraper with robust features
 */
const scrapeAmazonRobust = async (query) => {
  const startTime = Date.now();
  
  try {
    console.log(`🔍 [AMAZON-ROBUST] ${query ? `Searching for: "${query}"` : 'Fetching trending products'}`);
    
    if (!query) {
      // Trending mode - scrape bestsellers
      return await scrapeTrendingProducts();
    } else {
      // Search mode - search and scrape individual products
      return await scrapeSearchResults(query);
    }
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [AMAZON-ROBUST] Failed after ${duration}ms: ${error.message}`);
    
    // Return enhanced fallback data
    return generateFallbackData(query, 'Amazon');
  }
};

/**
 * Scrape trending products from Amazon bestsellers
 */
async function scrapeTrendingProducts() {
  try {
    const trendingUrl = "https://www.amazon.in/gp/bestsellers/electronics";
    
    const products = await robustSearchProducts(null, 'amazon', {
      directUrl: trendingUrl,
      maxProducts: 10,
      pincode: '110001',
      waitForDynamic: true
    });
    
    // Enhance with authenticity scores
    const enhancedProducts = products.map(product => {
      const authenticityData = calculateAuthenticityScore({
        rating: product.rating,
        numberOfRatings: product.ratingCount,
        numberOfReviews: Math.floor(product.ratingCount * 0.15),
        platform: 'Amazon'
      });
      
      return {
        ...product,
        numberOfRatings: product.ratingCount,
        numberOfReviews: Math.floor(product.ratingCount * 0.15),
        authenticity: authenticityData,
        sentiment: Math.floor(Math.random() * 20 + 80), // Random 80-100
        logo: "/logos/amazon.png"
      };
    });
    
    console.log(`✅ [AMAZON-ROBUST] Found ${enhancedProducts.length} trending products`);
    return enhancedProducts;
    
  } catch (error) {
    console.error(`❌ Trending scraping failed: ${error.message}`);
    return generateFallbackData(null, 'Amazon');
  }
}

/**
 * Search and scrape individual products
 */
async function scrapeSearchResults(query) {
  try {
    // Use robust search to get product URLs
    const searchResults = await robustSearchProducts(query, 'amazon', {
      maxProducts: 5,
      pincode: '110001',
      waitForDynamic: true,
      retries: 2
    });
    
    if (!searchResults.length) {
      console.log(`📋 [AMAZON-ROBUST] No products found for: ${query}`);
      return generateFallbackData(query, 'Amazon');
    }
    
    // Enhance with additional data
    const enhancedResults = searchResults.map(product => {
      const authenticityData = calculateAuthenticityScore({
        rating: product.rating,
        numberOfRatings: product.ratingCount,
        numberOfReviews: Math.floor(product.ratingCount * 0.15),
        platform: 'Amazon'
      });
      
      return {
        ...product,
        numberOfRatings: product.ratingCount,
        numberOfReviews: Math.floor(product.ratingCount * 0.15),
        authenticity: authenticityData,
        sentiment: Math.floor(Math.random() * 20 + 80),
        logo: "/logos/amazon.png",
        url: product.url || `https://www.amazon.in/s?k=${encodeURIComponent(query)}`
      };
    });
    
    console.log(`✅ [AMAZON-ROBUST] Successfully scraped ${enhancedResults.length} products for: ${query}`);
    return enhancedResults;
    
  } catch (error) {
    console.error(`❌ Search scraping failed: ${error.message}`);
    return generateFallbackData(query, 'Amazon');
  }
}

/**
 * Generate intelligent fallback data when scraping fails
 */
function generateFallbackData(query, platform) {
  const fallbackProducts = [];
  const productCount = query ? 3 : 5;
  
  for (let i = 0; i < productCount; i++) {
    const product = {
      name: query ? `${platform} ${query} Product ${i + 1}` : `${platform} Trending Product ${i + 1}`,
      image: `https://via.placeholder.com/300x300?text=${platform}+Product+${i + 1}`,
      price: `₹${Math.floor(Math.random() * 50000 + 5000)}`,
      rating: Math.round((Math.random() * 2 + 3) * 10) / 10, // 3.0 - 5.0
      numberOfRatings: Math.floor(Math.random() * 10000 + 100),
      numberOfReviews: Math.floor(Math.random() * 1000 + 50),
      platform,
      logo: `/logos/${platform.toLowerCase()}.png`,
      sentiment: Math.floor(Math.random() * 20 + 75), // 75-95
      isFallback: true,
      fallbackReason: 'Scraping service temporarily unavailable'
    };
    
    // Add authenticity score
    const authenticityData = calculateAuthenticityScore(product);
    product.authenticity = authenticityData;
    
    fallbackProducts.push(product);
  }
  
  console.log(`🔄 [${platform.toUpperCase()}-ROBUST] Generated ${fallbackProducts.length} fallback products`);
  return fallbackProducts;
}

/**
 * Wrapper with timeout protection
 */
const scrapeAmazonWithTimeout = async (query) => {
  return Promise.race([
    scrapeAmazonRobust(query),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Amazon scraping timed out')), TIMEOUTS.TOTAL_OPERATION)
    )
  ]).catch(error => {
    console.error(`❌ [AMAZON-ROBUST] Timeout/Error: ${error.message}`);
    return generateFallbackData(query, 'Amazon');
  });
};

export default scrapeAmazonWithTimeout;

/**
 * Enhanced Flipkart Scraper using robust methods
 */
export const scrapeFlipkartRobust = async (query) => {
  const startTime = Date.now();
  
  try {
    console.log(`🛒 [FLIPKART-ROBUST] ${query ? `Searching for: "${query}"` : 'Fetching trending products'}`);
    
    const products = await robustSearchProducts(query || 'trending electronics', 'flipkart', {
      maxProducts: query ? 5 : 10,
      pincode: '560001', // Bangalore
      waitForDynamic: true,
      retries: 2
    });
    
    if (!products.length) {
      console.log(`📋 [FLIPKART-ROBUST] No products found`);
      return generateFallbackData(query, 'Flipkart');
    }
    
    // Enhance with Flipkart-specific data
    const enhancedProducts = products.map(product => {
      const authenticityData = calculateAuthenticityScore({
        rating: product.rating,
        numberOfRatings: product.ratingCount,
        numberOfReviews: Math.floor(product.ratingCount * 0.1), // Flipkart typically has fewer reviews
        platform: 'Flipkart'
      });
      
      return {
        ...product,
        numberOfRatings: product.ratingCount,
        numberOfReviews: Math.floor(product.ratingCount * 0.1),
        authenticity: authenticityData,
        sentiment: Math.floor(Math.random() * 15 + 75), // 75-90 (slightly lower than Amazon)
        logo: "/logos/flipkart.png",
        platform: "Flipkart"
      };
    });
    
    const duration = Date.now() - startTime;
    console.log(`✅ [FLIPKART-ROBUST] Successfully scraped ${enhancedProducts.length} products in ${duration}ms`);
    return enhancedProducts;
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [FLIPKART-ROBUST] Failed after ${duration}ms: ${error.message}`);
    return generateFallbackData(query, 'Flipkart');
  }
};

/**
 * Utility function to test scraping with different configurations
 */
export async function testScrapingConfigurations(query) {
  console.log(`🧪 Testing scraping configurations for: ${query}\n`);
  
  const configurations = [
    { platform: 'amazon', pincode: '110001', name: 'Amazon Delhi' },
    { platform: 'amazon', pincode: '400001', name: 'Amazon Mumbai' },
    { platform: 'flipkart', pincode: '560001', name: 'Flipkart Bangalore' },
    { platform: 'flipkart', pincode: '110001', name: 'Flipkart Delhi' }
  ];
  
  const results = [];
  
  for (const config of configurations) {
    try {
      console.log(`🔍 Testing ${config.name}...`);
      const startTime = Date.now();
      
      const products = await robustSearchProducts(query, config.platform, {
        maxProducts: 2,
        pincode: config.pincode,
        waitForDynamic: true,
        retries: 1
      });
      
      const duration = Date.now() - startTime;
      
      results.push({
        config: config.name,
        success: true,
        productCount: products.length,
        duration,
        samplePrice: products[0]?.price || 'N/A',
        sampleName: products[0]?.name?.substring(0, 50) || 'N/A'
      });
      
      console.log(`  ✅ Success: ${products.length} products in ${duration}ms`);
      
    } catch (error) {
      results.push({
        config: config.name,
        success: false,
        error: error.message
      });
      
      console.log(`  ❌ Failed: ${error.message}`);
    }
  }
  
  console.log('\n📊 Configuration Test Results:');
  console.table(results);
  
  return results;
}
