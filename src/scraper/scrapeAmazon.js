import puppeteer from "puppeteer";
import { wait } from "../utils/wait.js";
import { HEADERS } from "../constants.js";
import { calculateAuthenticityScore, extractRatingData } from "../services/authenticityService.js";
import { calculateComprehensiveSentiment, calculateQuickSentiment } from "../services/sentimentAnalysisService.js";

// Timeout configurations for Amazon scraping
const TIMEOUTS = {
  BROWSER_LAUNCH: 15000,    // 15 seconds for browser launch
  PAGE_LOAD: 30000,         // 30 seconds for page load
  TOTAL_SCRAPING: 45000,    // 45 seconds total timeout
  WAIT_BETWEEN_ACTIONS: 3000 // 3 seconds between actions
};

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

const scrapeAmazon = async (query) => {
  let browser;
  const startTime = Date.now();

  try {
    console.log(`🔍 [AMAZON-SCRAPER] ${query ? `Searching for: "${query}"` : 'Fetching trending products'}`);
    
    // Browser launch with timeout
    browser = await withTimeout(
      puppeteer.launch({
        headless: true,
        args: [
          "--no-sandbox", 
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-gpu"
        ],
      }),
      TIMEOUTS.BROWSER_LAUNCH,
      "Browser launch"
    );

    const page = await browser.newPage();
    await page.setUserAgent(HEADERS["User-Agent"]);
    await page.setExtraHTTPHeaders({
      "Accept-Language": HEADERS["Accept-Language"],
    });

    // Set page timeout
    page.setDefaultTimeout(TIMEOUTS.PAGE_LOAD);

    if (!query) {
      // 🧊 Trending Mode (Top 10) with timeout
      const url = "https://www.amazon.in/gp/bestsellers/electronics";
      await withTimeout(
        page.goto(url, { waitUntil: "domcontentloaded" }),
        TIMEOUTS.PAGE_LOAD,
        "Amazon trending page load"
      );
      await wait(TIMEOUTS.WAIT_BETWEEN_ACTIONS);

      const products = await withTimeout(
        page.evaluate(() => {
          const items = [];
          document.querySelectorAll(".zg-grid-general-faceout").forEach((el, idx) => {
            if (items.length >= 10) return;
            const name = el.querySelector("img")?.alt;
            const image = el.querySelector("img")?.src;
            // Enhanced price extraction - prioritize selling price
            let price = el.querySelector(".a-price .a-offscreen")?.innerText?.trim();
            if (!price) price = el.querySelector(".p13n-sc-price")?.innerText?.trim();
            if (!price) price = el.querySelector(".a-price-whole")?.innerText?.trim();
            
            // Enhanced rating extraction
            const ratingText = el.querySelector(".a-icon-alt")?.innerText;
            const rating = parseFloat(ratingText?.split(" ")[0]) || 0;
            
            // Extract ratings count from Amazon trending
            const ratingsElement = el.querySelector("#acrCustomerReviewText") || 
                                 el.querySelector("span[aria-label*='Reviews']") ||
                                 el.querySelector("a[href*='reviews']");
            const ratingsText = ratingsElement?.innerText?.trim() || ratingsElement?.getAttribute("aria-label") || "";
            const numberOfRatings = ratingsText ? parseInt(ratingsText.replace(/[^\d]/g, "")) || 0 : 0;
            const numberOfReviews = Math.floor(numberOfRatings * 0.15); // Estimate reviews as 15% of ratings

            if (name && price) {
              const quickSentiment = calculateQuickSentiment(rating, numberOfRatings);
              items.push({
                name: name.trim(),
                image,
                price: price.startsWith("₹") ? price : `₹${price}`,
                rating,
                numberOfRatings,
                numberOfReviews,
                platform: "Amazon",
                logo: "/logos/amazon.png",
                sentiment: quickSentiment.overall,
                sentimentConfidence: quickSentiment.confidence,
              });
            }
          });
          return items;
        }),
        TIMEOUTS.PAGE_LOAD,
        "Amazon trending data extraction"
      );

      // Calculate authenticity scores for each product
      const productsWithAuthenticity = products.map(product => {
        const authenticityData = calculateAuthenticityScore(product);
        return {
          ...product,
          authenticity: authenticityData
        };
      });

      const duration = Date.now() - startTime;
      console.log(`✅ [AMAZON-SCRAPER] Found ${productsWithAuthenticity.length} trending products in ${duration}ms`);
      return productsWithAuthenticity;
    }

    // 🔍 Search Mode (Top 5) with timeout
    const searchUrl = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
    await withTimeout(
      page.goto(searchUrl, { waitUntil: "domcontentloaded" }),
      TIMEOUTS.PAGE_LOAD,
      "Amazon search page load"
    );
    await wait(TIMEOUTS.WAIT_BETWEEN_ACTIONS);

    const productLinks = await page.evaluate(() => {
      const anchors = Array.from(document.querySelectorAll("a.a-link-normal.s-no-outline"));
      return anchors.slice(0, 3).map((a) => a.href);
    });

    if (!productLinks.length) {
      console.log("📋 [AMAZON-SCRAPER] No product links found, returning empty array");
      return [];
    }

    console.log(`🔍 [AMAZON-SCRAPER] Found ${productLinks.length} product links to scrape`);
    const detailedProducts = [];

    for (let i = 0; i < productLinks.length; i++) {
      const productPage = await browser.newPage();
      await productPage.setUserAgent(HEADERS["User-Agent"]);
      await productPage.setExtraHTTPHeaders({
        "Accept-Language": HEADERS["Accept-Language"],
      });

      const url = productLinks[i];
      // console.log(`🔗 Visiting (${i + 1}/5): ${url}`);
      await productPage.goto(url, { waitUntil: "domcontentloaded" });
      await wait(3000);

      // const productHTML = await productPage.content();
      // fs.writeFileSync(`amazon-product-${i + 1}.html`, productHTML);

      const product = await productPage.evaluate(() => {
        const name = document.querySelector("#productTitle")?.innerText?.trim();
        const image = document.querySelector("#imgTagWrapperId img")?.src;
        // Enhanced price extraction - multiple selectors for selling price
        let price = document.querySelector(".a-price .a-offscreen")?.innerText?.trim();
        if (!price) price = document.querySelector(".a-price-whole")?.innerText?.trim();
        if (!price) price = document.querySelector(".a-price-range .a-offscreen")?.innerText?.trim();
        if (!price) price = document.querySelector(".a-price.a-text-price .a-offscreen")?.innerText?.trim();
        
        // Enhanced rating extraction based on provided HTML structure
        const ratingText = document.querySelector(".a-icon-star span")?.innerText;
        const rating = parseFloat(ratingText?.split(" ")[0]) || 0;
        
        // Extract number of ratings using provided HTML structure
        const ratingsElement = document.querySelector("#acrCustomerReviewText") ||
                              document.querySelector("span[aria-label*='ratings']");
        const ratingsText = ratingsElement?.innerText?.trim() || ratingsElement?.getAttribute("aria-label") || "";
        const numberOfRatings = ratingsText ? parseInt(ratingsText.replace(/[^\d]/g, "")) || 0 : 0;
        const numberOfReviews = Math.floor(numberOfRatings * 0.15); // Estimate reviews as 15% of ratings

        let offers = [];
        const offerContainer = document.querySelector(".vsx__offers.multipleProducts");
        if (offerContainer) {
          offerContainer.querySelectorAll("li.a-carousel-card").forEach((offerEl) => {
            const title = offerEl.querySelector(".offers-items-title")?.innerText?.trim();
            const desc = offerEl.querySelector(".offers-items-content .a-truncate-full")?.innerText?.trim()
              || offerEl.querySelector(".offers-items-content span")?.innerText?.trim();
            if (title && desc) {
              offers.push({ type: title, description: desc });
            }
          });
        }

        return {
          name,
          image,
          price,
          rating,
          numberOfRatings,
          numberOfReviews,
          platform: "Amazon",
          logo: "/logos/amazon.png",
          bankOffers: offers.length ? offers : undefined,
        };
      });

      if (product.name && product.price) {
        // Calculate comprehensive sentiment for detailed product
        const sentimentData = await calculateComprehensiveSentiment(productPage, 'amazon', product);
        
        // Calculate authenticity score
        const authenticityData = calculateAuthenticityScore(product);
        
        // Add sentiment and authenticity data
        product.sentiment = sentimentData.overall;
        product.sentimentConfidence = sentimentData.confidence;
        product.sentimentBreakdown = sentimentData.components;
        product.authenticity = authenticityData;
        
        detailedProducts.push(product);
      }

      await productPage.close();
    }

    const duration = Date.now() - startTime;
    console.log(`✅ [AMAZON-SCRAPER] Successfully scraped ${detailedProducts.length} products for: ${query} in ${duration}ms`);
    return detailedProducts;
  } catch (err) {
    const duration = Date.now() - startTime;
    console.error(`❌ [AMAZON-SCRAPER] Failed after ${duration}ms: ${err.message}`);
    
    // Return fallback data on timeout or error
    return [{
      name: `Amazon ${query} Product`,
      image: "https://via.placeholder.com/300x300?text=Amazon+Product",
      price: "₹999",
      rating: 4.0,
      platform: "Amazon",
      logo: "/logos/amazon.png",
      sentiment: 75, // Conservative fallback sentiment
      sentimentConfidence: 0.3,
      error: err.message.includes('timeout') ? 'Request timed out' : 'Scraping failed'
    }];
    return [];
  } finally {
    if (browser) await browser.close();
  }
};

/**
 * Amazon scraper with overall timeout protection
 */
const scrapeAmazonWithTimeout = async (query) => {
  return withTimeout(
    scrapeAmazon(query),
    TIMEOUTS.TOTAL_SCRAPING,
    "Amazon scraping operation"
  ).catch(error => {
    console.error(`❌ [AMAZON-SCRAPER] Timeout/Error: ${error.message}`);
    // Return fallback data
    return [{
      name: `Amazon ${query || 'Trending'} Product`,
      image: "https://via.placeholder.com/300x300?text=Amazon+Product",
      price: "₹999",
      rating: 4.0,
      platform: "Amazon",
      logo: "/logos/amazon.png",
      sentiment: 75, // Conservative fallback sentiment
      sentimentConfidence: 0.3,
      error: 'Service temporarily unavailable'
    }];
  });
};

export default scrapeAmazonWithTimeout;
