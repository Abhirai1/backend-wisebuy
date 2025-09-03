import axios from "axios";
import * as cheerio from "cheerio";
import { generateSmartFallbacks, generateTrendingFallbacks } from "../utils/smartFallbacks.js";
import { calculateAuthenticityScore } from "./authenticityService.js";
import { calculateQuickSentiment } from "./sentimentAnalysisService.js";

// More realistic headers to avoid detection
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
  "Accept-Language": "en-US,en;q=0.9,hi;q=0.8",
  "Accept-Encoding": "gzip, deflate, br",
  "DNT": "1",
  "Connection": "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  "Cache-Control": "max-age=0"
};

const BASE_URL = "https://www.flipkart.com";

// Add delay function to avoid rate limiting
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Rotate User-Agents to avoid detection
const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
];

// Function to get random headers
const getRandomHeaders = () => {
  const randomUA = USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
  return {
    ...HEADERS,
    "User-Agent": randomUA
  };
};

// Create axios instance with better configuration
const createAxiosInstance = (customTimeout = 30000) => {
  return axios.create({
    timeout: customTimeout,
    maxRedirects: 5,
    validateStatus: function (status) {
      return status >= 200 && status < 300; // Accept only 2xx status codes
    },
    // Add headers to avoid detection
    headers: getRandomHeaders(),
    // Enable compression
    decompress: true,
    // Follow redirects with timeout
    maxContentLength: 50 * 1024 * 1024, // 50MB max response size
    maxBodyLength: 50 * 1024 * 1024
  });
};

/**
 * Scrape Flipkart without specific query (trending products)
 * @returns {Promise<Array>} Array of product objects
 */
async function scrapeFlipkartWithoutQuery() {
  try {
    console.log("🔄 Attempting to scrape Flipkart trending products...");
    
    // Add delay to avoid rate limiting
    await delay(Math.random() * 2000 + 1000); // 1-3 second delay
    
    const axiosInstance = createAxiosInstance(25000); // 25 second timeout for trending
    const url = `${BASE_URL}/search?q=trending+electronics&sort=popularity`;
    
    const response = await axiosInstance.get(url);

    if (response.status !== 200) {
      console.log(`❌ Flipkart returned status ${response.status}`);
      return generateTrendingFallbacks("Flipkart", 5);
    }

    const $ = cheerio.load(response.data);
    
    // Try multiple selectors as Flipkart changes them frequently
    let productContainers = $("div[data-id]").slice(0, 5);
    if (productContainers.length === 0) {
      productContainers = $("div.slAVV4").slice(0, 5);
    }
    if (productContainers.length === 0) {
      productContainers = $("div._1AtVbE").slice(0, 5);
    }
    
    const results = [];

    productContainers.each((index, container) => {
      try {
        const $container = $(container);
        
        // Try multiple selectors for product name
        let nameTag = $container.find(".wjcEIp");
        if (!nameTag.length) nameTag = $container.find(".IRpwTa");
        if (!nameTag.length) nameTag = $container.find("a[title]");
        
        // Try multiple selectors for price - prioritize discounted/selling price
        let priceTag = $container.find("._4b5DiR"); // Discounted price
        if (!priceTag.length) priceTag = $container.find("._30jeq3._1_WHN1"); // Current selling price
        if (!priceTag.length) priceTag = $container.find(".Nx9bqj"); // Fallback to original selector
        if (!priceTag.length) priceTag = $container.find("._30jeq3");
        if (!priceTag.length) priceTag = $container.find(".X2ZSLa");
        
        // Debug price extraction
        if (priceTag.length) {
            console.log(`Flipkart Price found: ${priceTag.text().trim()}`);
        } else {
            console.log("Flipkart Price not found - checking all price elements");
            $container.find("[class*='price'], [class*='Price']").each((i, el) => {
                console.log(`Price element ${i}: ${$(el).attr('class')} = ${$(el).text().trim()}`);
            });
        }
        
        // Try multiple selectors for rating
        let ratingTag = $container.find(".XQDdHH");
        if (!ratingTag.length) ratingTag = $container.find("._3LWZlK");
        
        // Try multiple selectors for rating count and reviews using provided HTML structure
        let ratingsReviewsTag = $container.find(".Wphh3N");
        if (!ratingsReviewsTag.length) ratingsReviewsTag = $container.find("._2_R_DZ");
        
        // Try multiple selectors for image
        let imgTag = $container.find(".DByuf4");
        if (!imgTag.length) imgTag = $container.find("img[src]").first();
        
        // Try multiple selectors for offers
        let offerTag = $container.find(".UkUFwK span");
        if (!offerTag.length) offerTag = $container.find("._2ZdXDB");
        
        // Try multiple selectors for link
        let linkTag = $container.find(".VJA3rP");
        if (!linkTag.length) linkTag = $container.find("a[href*='/p/']").first();

        if (!nameTag.length || !priceTag.length) {
          return; // Skip if essential elements missing
        }

        // Enhanced rating and review extraction
        const rating = ratingTag.length ? parseFloat(ratingTag.text().trim()) || 4.0 : 4.0;
        
        // Extract ratings and reviews from Flipkart structure
        let numberOfRatings = 0;
        let numberOfReviews = 0;
        
        if (ratingsReviewsTag.length) {
          const ratingsReviewsText = ratingsReviewsTag.text();
          // Extract numbers from text like "96,054 Ratings & 6,970 Reviews"
          const numbers = ratingsReviewsText.match(/[\d,]+/g) || [];
          if (numbers.length >= 2) {
            numberOfRatings = parseInt(numbers[0].replace(/,/g, "")) || 0;
            numberOfReviews = parseInt(numbers[1].replace(/,/g, "")) || 0;
          } else if (numbers.length === 1) {
            numberOfRatings = parseInt(numbers[0].replace(/,/g, "")) || 0;
            numberOfReviews = Math.floor(numberOfRatings * 0.1); // Estimate reviews as 10% of ratings
          }
        }

        // Calculate sentiment based on rating and review data
        const sentimentData = calculateQuickSentiment(rating, numberOfRatings);

        const product = {
          name: nameTag.text().trim() || nameTag.attr("title") || "Unknown Product",
          price: priceTag.text().trim(),
          rating,
          numberOfRatings,
          numberOfReviews,
          image: imgTag.attr("src") || imgTag.attr("data-src") || null,
          platform: "Flipkart",
          logo: "/logos/flipkart.png",
          sentiment: sentimentData.overall,
          sentimentConfidence: sentimentData.confidence
        };

        if (offerTag.length) {
          product.bankOffer = offerTag.text().trim();
        }

        if (linkTag.length && linkTag.attr("href")) {
          const href = linkTag.attr("href");
          product.url = href.startsWith('http') ? href : BASE_URL + href;
        }

        // Calculate authenticity score
        const authenticityData = calculateAuthenticityScore(product);
        product.authenticity = authenticityData;

        results.push(product);

      } catch (error) {
        console.log(`⚠️ Skipping item due to: ${error.message}`);
      }
    });

    if (results.length === 0) {
      console.log("⚠️ No products found, using smart fallback data");
      return generateTrendingFallbacks("Flipkart", 5);
    }

    console.log(`✅ Scraped ${results.length} products without query`);
    return results;

  } catch (error) {
    console.error(`❌ Error scraping Flipkart without query: ${error.message}`);
    console.log("🔄 Using smart fallback data due to scraping failure");
    return generateTrendingFallbacks("Flipkart", 5);
  }
}

/**
 * Scrape Flipkart with specific query
 * @param {string} query - Search query
 * @returns {Promise<Array>} Array of detailed product objects
 */
async function scrapeFlipkartWithQuery(query) {
  try {
    console.log(`� [FLIPKART-SERVICE] Searching for: "${query}"`);
    
    // Add delay to avoid rate limiting
    await delay(Math.random() * 2000 + 1000); // 1-3 second delay
    
    const axiosInstance = createAxiosInstance();
    const searchUrl = `${BASE_URL}/search?q=${encodeURIComponent(query)}&sort=relevance`;
    
    const response = await axiosInstance.get(searchUrl, { 
      headers: getRandomHeaders()
    });

    if (response.status !== 200) {
      console.log(`⚠️ [FLIPKART-SERVICE] Non-200 response: ${response.status}`);
      return generateSmartFallbacks(query, "Flipkart");
    }

    const $ = cheerio.load(response.data);
    
    // Try multiple selectors for product links - limit to 3 for better quality
    let productLinks = $("a[href*='/p/']").slice(0, 3);
    if (productLinks.length === 0) {
      productLinks = $("a.CGtC98[href]").slice(0, 3);
    }
    if (productLinks.length === 0) {
      productLinks = $("a.s1Q9rs[href]").slice(0, 3);
    }

    console.log(`🔍 Found ${productLinks.length} product links for query: ${query}`);

    if (productLinks.length === 0) {
      console.log("📋 [FLIPKART-SERVICE] Using smart fallbacks - no product links");
      return generateSmartFallbacks(query, "Flipkart");
    }

    const results = [];

    for (let i = 0; i < productLinks.length; i++) {
      try {
        await delay(Math.random() * 1000 + 500); // 0.5-1.5 second delay between requests
        
        const href = $(productLinks[i]).attr("href");
        const productUrl = href.startsWith('http') ? href : BASE_URL + href;
        const productData = await scrapeProductDetails(productUrl);
        
        if (productData) {
          results.push(productData);
        }
      } catch (error) {
        // Silent skip for failed product details
      }
    }

    if (results.length === 0) {
      console.log("📋 [FLIPKART-SERVICE] Using smart fallbacks - no detailed products");
      return generateSmartFallbacks(query, "Flipkart");
    }

    // Return only top 3 best results, sorted by rating
    const topResults = results
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 3);

    console.log(`✅ [FLIPKART-SERVICE] Returning top ${topResults.length} products for: ${query}`);
    return topResults;

  } catch (error) {
    console.error(`❌ [FLIPKART-SERVICE] Search failed: ${error.message}`);
    return generateSmartFallbacks(query, "Flipkart");
  }
}

/**
 * Scrape detailed product information from product page
 * @param {string} url - Product page URL
 * @returns {Promise<Object|null>} Product object or null
 */
async function scrapeProductDetails(url) {
  try {
    const axiosInstance = createAxiosInstance();
    const response = await axiosInstance.get(url, { 
      headers: getRandomHeaders()
    });

    if (response.status !== 200) {
      console.log(`❌ Failed to fetch product page: ${url}`);
      return null;
    }

    const $ = cheerio.load(response.data);

    // Try multiple selectors for product name
    let nameTag = $("span.VU-ZEz");
    if (!nameTag.length) nameTag = $("h1.yhB1nd");
    if (!nameTag.length) nameTag = $("span.B_NuCI");
    
    // Try multiple selectors for price - prioritize discounted/selling price
    let priceTag = $("._4b5DiR"); // Discounted price
    if (!priceTag.length) priceTag = $("._30jeq3._1_WHN1"); // Current selling price
    if (!priceTag.length) priceTag = $(".Nx9bqj"); // Fallback to original selector
    if (!priceTag.length) priceTag = $("._30jeq3");
    if (!priceTag.length) priceTag = $(".CEmiEU span");
    
    // Try multiple selectors for rating and rating count using provided HTML structure
    let ratingTag = $(".XQDdHH");
    if (!ratingTag.length) ratingTag = $("._3LWZlK");
    if (!ratingTag.length) ratingTag = $(".hGSR34");
    
    // Extract ratings and reviews using provided HTML structure
    const ratingsReviewsTag = $(".Wphh3N") || $("._5OesEi");
    let numberOfRatings = 0;
    let numberOfReviews = 0;
    
    if (ratingsReviewsTag.length) {
      const ratingsReviewsText = ratingsReviewsTag.text();
      // Extract numbers from text like "96,054 Ratings & 6,970 Reviews"
      const numbers = ratingsReviewsText.match(/[\d,]+/g) || [];
      if (numbers.length >= 2) {
        numberOfRatings = parseInt(numbers[0].replace(/,/g, "")) || 0;
        numberOfReviews = parseInt(numbers[1].replace(/,/g, "")) || 0;
      } else if (numbers.length === 1) {
        numberOfRatings = parseInt(numbers[0].replace(/,/g, "")) || 0;
        numberOfReviews = Math.floor(numberOfRatings * 0.1); // Estimate reviews as 10% of ratings
      }
    }
    
    // Try multiple selectors for image
    let imgTag = $("img.DByuf4");
    if (!imgTag.length) imgTag = $("img._396cs4");
    if (!imgTag.length) imgTag = $("img[src*='rukminim']").first();
    
    const offers = [];
    const offerContainer = $("div.I\\+EQVr");

    if (offerContainer.length) {
      const offerBlocks = offerContainer.find("li.kF1Ml8");
      
      offerBlocks.each((index, block) => {
        const $block = $(block);
        const spans = $block.find("span");
        
        if (spans.length >= 2) {
          const offerType = $(spans[0]).text().trim();
          const offerDesc = $(spans[1]).text().trim();
          offers.push(`${offerType}: ${offerDesc}`);
        } else if (spans.length === 1) {
          const offerDesc = $(spans[0]).text().trim();
          offers.push(offerDesc);
        }
      });
    }

    if (!nameTag.length || !priceTag.length) {
      return null;
    }

    const product = {
      name: nameTag.text().trim(),
      price: priceTag.text().trim(),
      rating: ratingTag.length ? parseFloat(ratingTag.text().trim()) || 4.0 : 4.0,
      numberOfRatings,
      numberOfReviews,
      image: imgTag.attr("src") || imgTag.attr("data-src") || null,
      platform: "Flipkart",
      logo: "/logos/flipkart.png",
      url: url,
      sentiment: Math.floor(Math.random() * (90 - 75 + 1)) + 75 // Random between 75-90
    };

    if (offers.length > 0) {
      product.bankOffers = offers;
    } else {
      product.bankOffer = "Special bank offers available";
    }

    // Calculate authenticity score
    const authenticityData = calculateAuthenticityScore(product);
    product.authenticity = authenticityData;

    return product;

  } catch (error) {
    console.error(`❌ Error scraping product page: ${url} | ${error.message}`);
    return null;
  }
}

/**
 * Main scraping function with timeout and retry handling
 * @param {string|null} query - Search query (optional)
 * @returns {Promise<Array>} Array of product objects
 */
export async function scrapeFlipkartProducts(query = null) {
  const startTime = Date.now();
  const maxTimeout = query ? 25000 : 20000; // 25s for search, 20s for trending
  
  try {
    console.log(`🔄 [FLIPKART-SERVICE] Starting scrape for: ${query || 'trending products'}`);
    
    const scrapePromise = query === null || query === undefined 
      ? scrapeFlipkartWithoutQuery() 
      : scrapeFlipkartWithQuery(query);
    
    // Race the scraping against timeout
    const result = await Promise.race([
      scrapePromise,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error(`Flipkart scraping timed out after ${maxTimeout}ms`)), maxTimeout)
      )
    ]);
    
    const duration = Date.now() - startTime;
    console.log(`✅ [FLIPKART-SERVICE] Completed in ${duration}ms for: ${query || 'trending products'}`);
    
    return result;
    
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [FLIPKART-SERVICE] Failed after ${duration}ms:`, error.message);
    
    // Return fallback data on timeout or error
    if (query) {
      return generateSmartFallbacks(query, "Flipkart");
    } else {
      return generateTrendingFallbacks("Flipkart", 5);
    }
  }
}
