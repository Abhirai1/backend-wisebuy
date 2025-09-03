import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { getGeminiProductMetadata } from "../services/getGeminiProductMetadata.js";
import { analyzeYoutubeReviews } from "../services/youtubeService.js";
import scrapeAmazon from "../scraper/scrapeAmazon.js";
import scrapeFlipkart from "../scraper/scrapeFlipkart.js";
import scrapeMyntra from "../scraper/scrapeMyntra.js";
import { reshapeToSingleProduct } from "../services/reShapeProduct.js";
import { getDummyComparisonData } from "../constants/dummyData.js";

const compareProducts = asyncHandler(async (req, res) => {
  const { product1, product2, useDummyData } = req.body;

  if (!product1 || !product2) {
    return res.status(400).json(new ApiResponse(400, null, "Both product names are required"));
  }

  // Validate products are different
  if (product1.trim().toLowerCase() === product2.trim().toLowerCase()) {
    return res.status(400).json(new ApiResponse(400, null, "Please provide two different products for comparison"));
  }

  // Return dummy data for testing if requested
  if (useDummyData) {
    const dummyData = getDummyComparisonData(product1, product2);
    const comparisonData = {
      product1: dummyData.product1,
      product2: dummyData.product2,
      comparisonMetrics: generateComparisonMetrics(dummyData.product1, dummyData.product2)
    };
    
    return res.status(200).json(new ApiResponse(200, comparisonData, "Dummy comparison data retrieved successfully"));
  }

  const startTime = Date.now();
  const maxTimeout = 120000; // 2 minutes total timeout

  try {
    console.log(`🔍 Starting comparison between: "${product1}" vs "${product2}"`);

    // Set a timeout for the entire operation
    const comparisonPromise = Promise.race([
      performActualComparison(product1, product2),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Comparison operation timed out')), maxTimeout)
      )
    ]);

    const comparisonData = await comparisonPromise;
    const duration = Date.now() - startTime;
    
    console.log(`✅ Comparison completed in ${duration}ms`);
    return res.status(200).json(new ApiResponse(200, comparisonData, "Products compared successfully"));

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ Error comparing products after ${duration}ms:`, error.message);
    
    // Provide helpful error messages based on the type of failure
    let errorMessage = "Failed to compare products";
    let statusCode = 500;
    
    if (error.message.includes('timed out')) {
      errorMessage = "Comparison is taking longer than expected. Please try again with simpler product names or use dummy data for testing.";
      statusCode = 408; // Request Timeout
    } else if (error.message.includes('network') || error.message.includes('ENOTFOUND')) {
      errorMessage = "Network error occurred. Please check your internet connection and try again.";
      statusCode = 503; // Service Unavailable
    }
    
    return res.status(statusCode).json(new ApiResponse(statusCode, null, errorMessage));
  }
});

// Separate function for actual comparison logic
async function performActualComparison(product1, product2) {
  // Process both products in parallel with individual timeouts
  const [product1Result, product2Result] = await Promise.allSettled([
    Promise.race([
      getProductData(product1),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error(`Product 1 data fetch timed out`)), 60000)
      )
    ]),
    Promise.race([
      getProductData(product2),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error(`Product 2 data fetch timed out`)), 60000)
      )
    ])
  ]);

  // Handle results
  const product1Data = product1Result.status === 'fulfilled' 
    ? product1Result.value 
    : { 
        product: product1, 
        error: product1Result.reason?.message || 'Failed to fetch product data',
        variants: [],
        geminiData: null,
        youtubeInsights: null 
      };
    
  const product2Data = product2Result.status === 'fulfilled' 
    ? product2Result.value 
    : { 
        product: product2, 
        error: product2Result.reason?.message || 'Failed to fetch product data',
        variants: [],
        geminiData: null,
        youtubeInsights: null 
      };

  const comparisonData = {
    product1: product1Data,
    product2: product2Data,
    comparisonMetrics: generateComparisonMetrics(product1Data, product2Data)
  };

  return comparisonData;
}

// Helper function to get complete product data with timeout handling
async function getProductData(query) {
  try {
    console.log(`📦 Fetching data for: "${query}"`);
    
    // Step 1: Get Gemini metadata with timeout
    const geminiData = await Promise.race([
      getGeminiProductMetadata(query),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Gemini metadata timeout')), 15000)
      )
    ]);
    
    const finalQuery = geminiData.corrected_name;
    const platforms = geminiData.available_on;
    console.log(`🤖 Gemini enhanced: "${query}" → "${finalQuery}"`);

    // Step 2: Scrape platforms with individual timeouts and error handling
    const scrapeTasks = [];
    const products = {};

    if (platforms.amazon) {
      scrapeTasks.push({
        name: 'amazon',
        task: Promise.race([
          scrapeAmazon(finalQuery),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Amazon scraping timeout')), 20000)
          )
        ]).then(data => products.amazon = data).catch(err => {
          console.warn(`⚠️ Amazon scraping failed: ${err.message}`);
          products.amazon = null;
        })
      });
    }
    
    if (platforms.flipkart) {
      scrapeTasks.push({
        name: 'flipkart',
        task: Promise.race([
          scrapeFlipkart(finalQuery),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Flipkart scraping timeout')), 20000)
          )
        ]).then(data => products.flipkart = data).catch(err => {
          console.warn(`⚠️ Flipkart scraping failed: ${err.message}`);
          products.flipkart = null;
        })
      });
    }
    
    if (platforms.myntra) {
      scrapeTasks.push({
        name: 'myntra',
        task: Promise.race([
          scrapeMyntra(finalQuery),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Myntra scraping timeout')), 20000)
          )
        ]).then(data => products.myntra = data).catch(err => {
          console.warn(`⚠️ Myntra scraping failed: ${err.message}`);
          products.myntra = null;
        })
      });
    }

    // Execute all scraping tasks
    await Promise.all(scrapeTasks.map(task => task.task));

    // Step 3: Get YouTube insights with timeout (pass gemini metadata for better category detection)
  let youtubeSummary = null;
    try {
      youtubeSummary = await Promise.race([
        analyzeYoutubeReviews(finalQuery, geminiData),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('YouTube analysis timeout')), 20000)
        )
      ]);
    } catch (error) {
      console.warn(`⚠️ YouTube analysis failed: ${error.message}`);
  youtubeSummary = [];
    }

    // Step 4: Reshape to single product format
    const productData = reshapeToSingleProduct(
      { products, geminiData, youtubeInsights: youtubeSummary },
      finalQuery
    );

    console.log(`✅ Product data fetch completed for: "${query}"`);
    return productData;

  } catch (error) {
    console.error(`❌ Error getting data for product: ${query}`, error.message);
    
    // Return a structured error response instead of throwing
    return {
      product: query,
      error: error.message,
      variants: [],
      geminiData: null,
      youtubeInsights: null
    };
  }
}

// Generate comparison metrics
function generateComparisonMetrics(product1, product2) {
  const metrics = {
    priceComparison: {},
    ratingComparison: {},
    availabilityComparison: {},
    sentimentComparison: {},
    youtubeComparison: {}
  };

  try {
    // Get first variant and color for comparison
    const p1Variant = product1.variants?.[0];
    const p2Variant = product2.variants?.[0];
    const p1Color = p1Variant?.colors?.[0];
    const p2Color = p2Variant?.colors?.[0];

    if (p1Color && p2Color) {
      // Price comparison
      const p1Prices = Object.values(p1Color.platforms).filter(p => p.available).map(p => parseFloat(p.price));
      const p2Prices = Object.values(p2Color.platforms).filter(p => p.available).map(p => parseFloat(p.price));
      
      if (p1Prices.length && p2Prices.length) {
        const p1MinPrice = Math.min(...p1Prices);
        const p2MinPrice = Math.min(...p2Prices);
        
        metrics.priceComparison = {
          product1MinPrice: p1MinPrice,
          product2MinPrice: p2MinPrice,
          priceDifference: Math.abs(p1MinPrice - p2MinPrice),
          betterValue: p1MinPrice < p2MinPrice ? 'product1' : 'product2'
        };
      }

      // Rating comparison
      const p1Ratings = Object.values(p1Color.platforms).filter(p => p.available && p.rating).map(p => p.rating);
      const p2Ratings = Object.values(p2Color.platforms).filter(p => p.available && p.rating).map(p => p.rating);
      
      if (p1Ratings.length && p2Ratings.length) {
        const p1AvgRating = p1Ratings.reduce((a, b) => a + b, 0) / p1Ratings.length;
        const p2AvgRating = p2Ratings.reduce((a, b) => a + b, 0) / p2Ratings.length;
        
        metrics.ratingComparison = {
          product1AvgRating: p1AvgRating.toFixed(1),
          product2AvgRating: p2AvgRating.toFixed(1),
          betterRated: p1AvgRating > p2AvgRating ? 'product1' : 'product2'
        };
      }

      // Sentiment comparison
      const p1Sentiments = Object.values(p1Color.platforms).filter(p => p.available && p.sentiment).map(p => p.sentiment);
      const p2Sentiments = Object.values(p2Color.platforms).filter(p => p.available && p.sentiment).map(p => p.sentiment);
      
      if (p1Sentiments.length && p2Sentiments.length) {
        const p1AvgSentiment = p1Sentiments.reduce((a, b) => a + b, 0) / p1Sentiments.length;
        const p2AvgSentiment = p2Sentiments.reduce((a, b) => a + b, 0) / p2Sentiments.length;
        
        metrics.sentimentComparison = {
          product1AvgSentiment: p1AvgSentiment.toFixed(1),
          product2AvgSentiment: p2AvgSentiment.toFixed(1),
          betterSentiment: p1AvgSentiment > p2AvgSentiment ? 'product1' : 'product2'
        };
      }
    }

    // YouTube comparison
    if (Array.isArray(product1.youtubeInsights) && Array.isArray(product2.youtubeInsights)) {
      const sumCounts = (insights) => insights.reduce((acc, v) => {
        acc.positives += (v.positives?.length || 0);
        acc.negatives += (v.negatives?.length || 0);
        return acc;
      }, { positives: 0, negatives: 0 });
      const p1 = sumCounts(product1.youtubeInsights);
      const p2 = sumCounts(product2.youtubeInsights);
      const score = (x) => {
        const total = x.positives + x.negatives;
        if (!total) return 0;
        const diff = x.positives - x.negatives;
        return Math.max(0, Math.min(10, 5 + 5 * (diff / Math.max(total, 1))));
      };
      metrics.youtubeComparison = {
        product1VideoCount: product1.youtubeInsights.length,
        product2VideoCount: product2.youtubeInsights.length,
        product1Positives: p1.positives,
        product2Positives: p2.positives,
        product1Negatives: p1.negatives,
        product2Negatives: p2.negatives,
        product1Score: score(p1),
        product2Score: score(p2),
        betterYoutubeScore: score(p1) > score(p2) ? 'product1' : score(p2) > score(p1) ? 'product2' : 'tie'
      };
    }

  } catch (error) {
    console.error("❌ Error generating comparison metrics:", error);
  }

  return metrics;
}

export { compareProducts };
