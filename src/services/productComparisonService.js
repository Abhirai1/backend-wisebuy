import { getGeminiProductMetadata } from "./getGeminiProductMetadata.js";
import { 
  scrapeAmazon, 
  scrapeFlipkart, 
  scrapeMyntra 
} from "../scraper/platformScrapers.js";
import { analyzeYoutubeReviews } from "./youtubeService.js";
import reshapeToSingleProduct from "./reShapeProduct.js";

// Timeout configurations
const TIMEOUTS = {
  TOTAL_COMPARISON: 120000,    // 2 minutes total
  SINGLE_PRODUCT: 60000,       // 1 minute per product
  GEMINI_METADATA: 15000,      // 15 seconds for Gemini
  PLATFORM_SCRAPING: 30000,    // 30 seconds per platform
  YOUTUBE_ANALYSIS: 25000,     // 25 seconds for YouTube
  RETRY_DELAY: 2000           // 2 seconds between retries
};

/**
 * Retry function with exponential backoff
 */
async function retryWithBackoff(fn, maxRetries = 3, initialDelay = TIMEOUTS.RETRY_DELAY) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      console.log(`⚠️ Attempt ${attempt}/${maxRetries} failed: ${error.message}`);
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Exponential backoff: 2s, 4s, 8s
      const delay = initialDelay * Math.pow(2, attempt - 1);
      console.log(`⏱️ Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

/**
 * Promise with timeout wrapper
 */
function withTimeout(promise, timeoutMs, operation) {
  return Promise.race([
    promise,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`${operation} timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
}

/**
 * Compare two products by fetching their data and generating comparison insights
 * @param {string} product1Query - First product query
 * @param {string} product2Query - Second product query
 * @returns {Promise<Object>} Comparison result with both products and analysis
 */
export async function compareProducts(product1Query, product2Query) {
  const startTime = Date.now();
  
  try {
    console.log(`🔍 Starting comparison: "${product1Query}" vs "${product2Query}"`);

    // Wrap entire comparison in timeout
    const comparisonResult = await withTimeout(
      performComparison(product1Query, product2Query),
      TIMEOUTS.TOTAL_COMPARISON,
      "Product comparison"
    );

    const duration = Date.now() - startTime;
    console.log(`✅ Comparison completed in ${duration}ms`);
    
    return comparisonResult;

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ Error in product comparison after ${duration}ms:`, error.message);
    
    // Return partial results if available
    if (error.message.includes('timed out')) {
      return {
        error: 'Comparison request timed out. Please try again.',
        product1: { product: product1Query, error: 'Timeout occurred' },
        product2: { product: product2Query, error: 'Timeout occurred' },
        comparison: null,
        timestamp: new Date().toISOString()
      };
    }
    
    throw new Error(`Comparison failed: ${error.message}`);
  }
}

/**
 * Internal comparison logic
 */
async function performComparison(product1Query, product2Query) {
  // Fetch data for both products in parallel with individual timeouts
  const [product1Result, product2Result] = await Promise.allSettled([
    withTimeout(
      fetchSingleProductData(product1Query),
      TIMEOUTS.SINGLE_PRODUCT,
      `Product 1 data fetch (${product1Query})`
    ),
    withTimeout(
      fetchSingleProductData(product2Query),
      TIMEOUTS.SINGLE_PRODUCT,
      `Product 2 data fetch (${product2Query})`
    )
  ]);

  // Extract data from results
  const product1Data = product1Result.status === 'fulfilled' 
    ? product1Result.value 
    : { product: product1Query, error: product1Result.reason?.message || 'Failed to fetch data' };
    
  const product2Data = product2Result.status === 'fulfilled' 
    ? product2Result.value 
    : { product: product2Query, error: product2Result.reason?.message || 'Failed to fetch data' };

  // Generate comparison insights (only if both products have data)
  let comparisonInsights = null;
  if (!product1Data.error && !product2Data.error) {
    try {
      comparisonInsights = await generateComparisonInsights(product1Data, product2Data);
    } catch (error) {
      console.warn("⚠️ Failed to generate comparison insights:", error.message);
      comparisonInsights = { error: 'Could not generate comparison metrics' };
    }
  }

  return {
    product1: product1Data,
    product2: product2Data,
    comparison: comparisonInsights,
    timestamp: new Date().toISOString()
  };
}

/**
 * Fetch complete data for a single product with robust error handling
 * @param {string} query - Product search query
 * @returns {Promise<Object>} Complete product data
 */
async function fetchSingleProductData(query) {
  try {
    console.log(`📦 Fetching data for: "${query}"`);
    
    // Step 1: Get AI-enhanced product metadata with retry
    const geminiData = await retryWithBackoff(async () => {
      return await withTimeout(
        getGeminiProductMetadata(query),
        TIMEOUTS.GEMINI_METADATA,
        `Gemini metadata for ${query}`
      );
    }, 2); // Only 2 retries for Gemini to save time

    const finalQuery = geminiData.corrected_name;
    const platforms = geminiData.available_on;
    console.log(`🤖 Gemini enhanced: "${query}" → "${finalQuery}"`);

    // Step 2: Scrape platform data with individual timeouts and retries
    const scrapeTasks = [];
    const products = {};

    if (platforms.amazon) {
      scrapeTasks.push({
        name: 'amazon',
        task: () => withTimeout(
          scrapeAmazon(finalQuery),
          TIMEOUTS.PLATFORM_SCRAPING,
          `Amazon scraping for ${finalQuery}`
        )
      });
    }
    
    if (platforms.flipkart) {
      scrapeTasks.push({
        name: 'flipkart',
        task: () => withTimeout(
          scrapeFlipkart(finalQuery),
          TIMEOUTS.PLATFORM_SCRAPING,
          `Flipkart scraping for ${finalQuery}`
        )
      });
    }
    
    if (platforms.myntra) {
      scrapeTasks.push({
        name: 'myntra',
        task: () => withTimeout(
          scrapeMyntra(finalQuery),
          TIMEOUTS.PLATFORM_SCRAPING,
          `Myntra scraping for ${finalQuery}`
        )
      });
    }

    // Execute platform scraping with individual error handling
    const scrapingResults = await Promise.allSettled(
      scrapeTasks.map(async ({ name, task }) => {
        try {
          const result = await retryWithBackoff(task, 2);
          products[name] = result;
          console.log(`✅ ${name} scraping completed for ${finalQuery}`);
        } catch (error) {
          console.warn(`⚠️ ${name} scraping failed for ${finalQuery}:`, error.message);
          products[name] = null; // Set as null instead of failing entirely
        }
      })
    );

    // Check if we got any platform data
    const successfulPlatforms = Object.keys(products).filter(key => products[key] !== null);
    console.log(`📊 Successfully scraped ${successfulPlatforms.length}/${scrapeTasks.length} platforms for ${finalQuery}`);

    // Step 3: Get YouTube insights with timeout and fallback (pass gemini metadata for better targeting)
  let youtubeInsights = null;
    try {
      youtubeInsights = await withTimeout(
        retryWithBackoff(() => analyzeYoutubeReviews(finalQuery, geminiData), 2),
        TIMEOUTS.YOUTUBE_ANALYSIS,
        `YouTube analysis for ${finalQuery}`
      );
      console.log(`📺 YouTube analysis completed for ${finalQuery}`);
    } catch (error) {
      console.warn(`⚠️ YouTube analysis failed for ${finalQuery}:`, error.message);
  youtubeInsights = [];
    }

    // Step 4: Reshape to single product view
    const singleProductView = reshapeToSingleProduct(
      { products, geminiData, youtubeInsights },
      finalQuery
    );

    return {
      ...singleProductView,
      originalQuery: query,
      geminiData,
      youtubeInsights,
      dataQuality: {
        platformsScraped: successfulPlatforms.length,
        totalPlatforms: scrapeTasks.length,
  hasYoutubeData: Array.isArray(youtubeInsights) && youtubeInsights.length > 0,
        completionRate: Math.round((successfulPlatforms.length / scrapeTasks.length) * 100)
      }
    };

  } catch (error) {
    console.error(`❌ Error fetching data for "${query}":`, error.message);
    
    // Return structured error response instead of throwing
    return {
      product: query,
      originalQuery: query,
      error: error.message,
      variants: [],
      geminiData: null,
      youtubeInsights: null,
      dataQuality: {
        platformsScraped: 0,
        totalPlatforms: 0,
  hasYoutubeData: false,
        completionRate: 0
      }
    };
  }
}

/**
 * Generate AI-powered comparison insights between two products
 * @param {Object} product1 - First product data
 * @param {Object} product2 - Second product data
 * @returns {Promise<Object>} Comparison insights
 */
async function generateComparisonInsights(product1, product2) {
  try {
    // Calculate price comparison
    const priceComparison = calculatePriceComparison(product1, product2);
    
    // Calculate feature comparison
    const featureComparison = calculateFeatureComparison(product1, product2);
    
    // Calculate platform availability
    const platformComparison = calculatePlatformComparison(product1, product2);
    
    // Calculate YouTube sentiment comparison
    const sentimentComparison = calculateSentimentComparison(product1, product2);

    // Generate winner analysis
    const winner = determineWinner(product1, product2, {
      price: priceComparison,
      features: featureComparison,
      platforms: platformComparison,
      sentiment: sentimentComparison
    });

    return {
      price: priceComparison,
      features: featureComparison,
      platforms: platformComparison,
      sentiment: sentimentComparison,
      winner,
      summary: generateComparisonSummary(product1, product2, winner)
    };

  } catch (error) {
    console.error("❌ Error generating comparison insights:", error.message);
    return {
      error: "Failed to generate comparison insights",
      message: error.message
    };
  }
}

/**
 * Calculate price comparison between products
 */
function calculatePriceComparison(product1, product2) {
  const getLowestPrice = (product) => {
    if (!product.variants || product.variants.length === 0) return null;
    
    let lowestPrice = Infinity;
    for (const variant of product.variants) {
      for (const color of variant.colors || []) {
        for (const [platform, data] of Object.entries(color.platforms || {})) {
          if (data.available && data.price) {
            const price = parseFloat(data.price.replace(/[₹,]/g, ''));
            if (price < lowestPrice) lowestPrice = price;
          }
        }
      }
    }
    return lowestPrice === Infinity ? null : lowestPrice;
  };

  const price1 = getLowestPrice(product1);
  const price2 = getLowestPrice(product2);

  if (!price1 || !price2) {
    return {
      product1Price: price1,
      product2Price: price2,
      difference: null,
      winner: null,
      message: "Price comparison unavailable due to missing data"
    };
  }

  const difference = Math.abs(price1 - price2);
  const percentageDiff = ((difference / Math.min(price1, price2)) * 100).toFixed(1);
  
  return {
    product1Price: price1,
    product2Price: price2,
    difference,
    percentageDifference: percentageDiff,
    winner: price1 < price2 ? 'product1' : price2 < price1 ? 'product2' : 'tie',
    savings: price1 < price2 ? price2 - price1 : price1 - price2
  };
}

/**
 * Calculate feature comparison (variants, colors, platform availability)
 */
function calculateFeatureComparison(product1, product2) {
  const getFeatureCount = (product) => ({
    variants: product.variants?.length || 0,
    colors: product.variants?.reduce((total, v) => total + (v.colors?.length || 0), 0) || 0,
    platforms: product.variants?.reduce((total, v) => {
      const platformSet = new Set();
      v.colors?.forEach(c => {
        Object.keys(c.platforms || {}).forEach(p => platformSet.add(p));
      });
      return Math.max(total, platformSet.size);
    }, 0) || 0
  });

  const features1 = getFeatureCount(product1);
  const features2 = getFeatureCount(product2);

  return {
    product1Features: features1,
    product2Features: features2,
    winner: {
      variants: features1.variants > features2.variants ? 'product1' : 
                features2.variants > features1.variants ? 'product2' : 'tie',
      colors: features1.colors > features2.colors ? 'product1' : 
              features2.colors > features1.colors ? 'product2' : 'tie',
      platforms: features1.platforms > features2.platforms ? 'product1' : 
                 features2.platforms > features1.platforms ? 'product2' : 'tie'
    }
  };
}

/**
 * Calculate platform availability comparison
 */
function calculatePlatformComparison(product1, product2) {
  const getPlatforms = (product) => {
    const platforms = new Set();
    product.variants?.forEach(variant => {
      variant.colors?.forEach(color => {
        Object.entries(color.platforms || {}).forEach(([platform, data]) => {
          if (data.available) platforms.add(platform);
        });
      });
    });
    return Array.from(platforms);
  };

  const platforms1 = getPlatforms(product1);
  const platforms2 = getPlatforms(product2);
  const commonPlatforms = platforms1.filter(p => platforms2.includes(p));

  return {
    product1Platforms: platforms1,
    product2Platforms: platforms2,
    commonPlatforms,
    winner: platforms1.length > platforms2.length ? 'product1' : 
            platforms2.length > platforms1.length ? 'product2' : 'tie'
  };
}

/**
 * Calculate sentiment comparison from YouTube insights
 */
function calculateSentimentComparison(product1, product2) {
  const toScore = (insights) => {
    if (!Array.isArray(insights) || insights.length === 0) return 0;
    const agg = insights.reduce((acc, v) => {
      acc.pos += (v.positives?.length || 0);
      acc.neg += (v.negatives?.length || 0);
      return acc;
    }, { pos: 0, neg: 0 });
    const total = agg.pos + agg.neg;
    if (!total) return 0;
    const diff = agg.pos - agg.neg;
    // Map to 0..10 range, centered at 5
    return Math.max(0, Math.min(10, 5 + 5 * (diff / total)));
  };

  const sentiment1 = toScore(product1.youtubeInsights);
  const sentiment2 = toScore(product2.youtubeInsights);

  return {
    product1Sentiment: sentiment1,
    product2Sentiment: sentiment2,
    difference: Math.abs(sentiment1 - sentiment2),
    winner: sentiment1 > sentiment2 ? 'product1' : 
            sentiment2 > sentiment1 ? 'product2' : 'tie'
  };
}

/**
 * Determine overall winner based on all factors
 */
function determineWinner(product1, product2, comparisons) {
  const scores = { product1: 0, product2: 0 };

  // Price factor (30% weight)
  if (comparisons.price.winner === 'product1') scores.product1 += 3;
  else if (comparisons.price.winner === 'product2') scores.product2 += 3;

  // Features factor (25% weight)
  ['variants', 'colors', 'platforms'].forEach(feature => {
    if (comparisons.features.winner[feature] === 'product1') scores.product1 += 0.8;
    else if (comparisons.features.winner[feature] === 'product2') scores.product2 += 0.8;
  });

  // Platform availability (20% weight)
  if (comparisons.platforms.winner === 'product1') scores.product1 += 2;
  else if (comparisons.platforms.winner === 'product2') scores.product2 += 2;

  // Sentiment factor (25% weight)
  if (comparisons.sentiment.winner === 'product1') scores.product1 += 2.5;
  else if (comparisons.sentiment.winner === 'product2') scores.product2 += 2.5;

  return {
    product1Score: scores.product1,
    product2Score: scores.product2,
    winner: scores.product1 > scores.product2 ? 'product1' : 
            scores.product2 > scores.product1 ? 'product2' : 'tie',
    margin: Math.abs(scores.product1 - scores.product2)
  };
}

/**
 * Generate a summary of the comparison
 */
function generateComparisonSummary(product1, product2, winner) {
  const product1Name = product1.product || product1.originalQuery;
  const product2Name = product2.product || product2.originalQuery;

  if (winner.winner === 'tie') {
    return `Both ${product1Name} and ${product2Name} are very close in overall value, with a score difference of only ${winner.margin.toFixed(1)} points.`;
  }

  const winnerName = winner.winner === 'product1' ? product1Name : product2Name;
  const loserName = winner.winner === 'product1' ? product2Name : product1Name;
  
  return `${winnerName} emerges as the better choice with a ${winner.margin.toFixed(1)} point advantage over ${loserName} based on price, features, availability, and user sentiment.`;
}
