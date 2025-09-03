import puppeteer from "puppeteer";
import { wait } from "../utils/wait.js";

/**
 * Robust Web Scraper Service for Amazon and Flipkart
 * Addresses all major scraping challenges:
 * 1. Resilient selectors with fallbacks
 * 2. Dynamic content handling
 * 3. Location-based pricing
 * 4. Anti-detection measures
 * 5. Proper error handling
 */

// Enhanced timeout configurations
const TIMEOUTS = {
  BROWSER_LAUNCH: 30000,
  PAGE_LOAD: 45000,
  ELEMENT_WAIT: 15000,
  TOTAL_OPERATION: 120000,
  BETWEEN_ACTIONS: 2000,
  NAVIGATION: 30000
};

// Comprehensive selector strategies for resilient scraping
const SELECTORS = {
  amazon: {
    // Price selectors in order of preference (actual selling price first)
    price: [
      '.a-price.a-text-price.a-size-medium.apexPriceToPay .a-offscreen', // Deal price
      '.a-price-whole', // Main price
      '.a-price .a-offscreen', // General price
      '.a-price-range .a-offscreen', // Range price
      '[data-asin-price]', // Data attribute
      '.a-price.a-text-normal .a-offscreen', // Normal price
      '.a-price-symbol + .a-price-whole' // Symbol + whole
    ],
    
    // Product name selectors
    name: [
      '#productTitle',
      '[data-automation-id="product-title"]',
      '.product-title',
      'h1 span[id*="title"]',
      'h1.a-size-large'
    ],
    
    // Rating selectors
    rating: [
      '.a-icon-star span.a-icon-alt',
      '[data-hook="average-star-rating"] span.a-icon-alt',
      '.cr-original-review-text .a-icon-alt',
      '.a-popover-trigger .a-icon-alt'
    ],
    
    // Rating count selectors
    ratingCount: [
      '#acrCustomerReviewText',
      '[data-hook="total-review-count"]',
      'a[href*="#reviews-filter-bar"] span',
      '.a-link-normal[href*="reviews"] span'
    ],
    
    // Image selectors
    image: [
      '#imgTagWrapperId img',
      '#landingImage',
      '[data-old-hires]',
      '.a-dynamic-image',
      '#main-image img'
    ],
    
    // Offers/deals selectors
    offers: [
      '.vsx__offers.multipleProducts li',
      '.a-box-group .a-box',
      '[data-feature-name="offer"] .a-box-inner',
      '.promotions .a-box'
    ]
  },
  
  flipkart: {
    // Price selectors for Flipkart (selling price first)
    price: [
      '._4b5DiR', // Discounted price
      '._30jeq3._1_WHN1', // Current selling price
      '._30jeq3', // General price
      '.Nx9bqj', // Alternative price
      '._25b18c', // Another price format
      '[data-testid="price"]'
    ],
    
    // Product name selectors
    name: [
      '.B_NuCI',
      '._4rR01T',
      '.yhB1nd',
      '[data-testid="product-name"]',
      '.IRpwTa'
    ],
    
    // Rating selectors
    rating: [
      '._3LWZlK',
      '.XQDdHH',
      '._13vcmD',
      '[data-testid="rating"]'
    ],
    
    // Rating count selectors
    ratingCount: [
      '._2_R_DZ span',
      '.Wphh3N',
      '._38sUEc span',
      '[data-testid="rating-count"]'
    ],
    
    // Image selectors
    image: [
      '._396cs4',
      '._4WELSP img',
      '.CXW8mj img',
      '[data-testid="product-image"] img'
    ],
    
    // Offers selectors
    offers: [
      '._3j4Zjq',
      '._2ZdXDB',
      '.UkUFwK span',
      '[data-testid="offer"]'
    ]
  }
};

// User agents for rotation
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0'
];

/**
 * Enhanced Puppeteer browser setup with anti-detection
 */
async function createRobustBrowser() {
  const browser = await puppeteer.launch({
    headless: 'new', // Use new headless mode
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-gpu',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-features=TranslateUI',
      '--disable-ipc-flooding-protection',
      '--disable-blink-features=AutomationControlled',
      '--flag-switches-begin --disable-blink-features=AutomationControlled --flag-switches-end'
    ],
    defaultViewport: {
      width: 1366,
      height: 768
    }
  });

  return browser;
}

/**
 * Setup page with enhanced anti-detection measures
 */
async function setupRobustPage(browser, options = {}) {
  const page = await browser.newPage();
  
  // Randomize user agent
  const userAgent = USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
  await page.setUserAgent(userAgent);
  
  // Set realistic headers
  await page.setExtraHTTPHeaders({
    'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
    'Accept-Encoding': 'gzip, deflate, br',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
  });
  
  // Remove automation indicators
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    });
    
    // Mock plugins
    Object.defineProperty(navigator, 'plugins', {
      get: () => [1, 2, 3, 4, 5],
    });
    
    // Mock languages
    Object.defineProperty(navigator, 'languages', {
      get: () => ['en-US', 'en'],
    });
    
    // Override permissions
    const originalQuery = window.navigator.permissions.query;
    window.navigator.permissions.query = (parameters) => (
      parameters.name === 'notifications' ?
        Promise.resolve({ state: Cypress.DENIED }) :
        originalQuery(parameters)
    );
  });
  
  // Set location if specified (for location-based pricing)
  if (options.location) {
    await page.setGeolocation(options.location);
  }
  
  return page;
}

/**
 * Resilient element extraction with multiple selector fallbacks
 */
async function extractWithFallbacks(page, selectors, extractType = 'text', timeout = TIMEOUTS.ELEMENT_WAIT) {
  for (const selector of selectors) {
    try {
      // Wait for element with timeout
      await page.waitForSelector(selector, { timeout: 3000 }).catch(() => {});
      
      const element = await page.$(selector);
      if (!element) continue;
      
      let value;
      switch (extractType) {
        case 'text':
          value = await page.evaluate(el => el?.textContent?.trim(), element);
          break;
        case 'attribute':
          value = await page.evaluate((el, attr) => el?.getAttribute(attr), element, extractType.split(':')[1]);
          break;
        case 'src':
          value = await page.evaluate(el => el?.src || el?.getAttribute('data-src'), element);
          break;
        case 'href':
          value = await page.evaluate(el => el?.href || el?.getAttribute('href'), element);
          break;
        default:
          value = await page.evaluate(el => el?.textContent?.trim(), element);
      }
      
      if (value && value.length > 0) {
        console.log(`✅ Extracted ${extractType} using selector: ${selector} -> ${value.substring(0, 100)}...`);
        return value;
      }
    } catch (error) {
      console.log(`⚠️ Selector failed: ${selector} - ${error.message}`);
      continue;
    }
  }
  
  console.log(`❌ All selectors failed for extraction type: ${extractType}`);
  return null;
}

/**
 * Enhanced waiting strategies for dynamic content
 */
async function waitForDynamicContent(page, platform) {
  try {
    // Wait for initial DOM content
    await page.waitForLoadState?.('domcontentloaded').catch(() => {});
    
    // Platform-specific waits
    if (platform === 'amazon') {
      // Wait for Amazon's lazy loading
      await page.waitForFunction(() => {
        return document.querySelector('#productTitle') || 
               document.querySelector('.a-price') ||
               document.readyState === 'complete';
      }, { timeout: TIMEOUTS.ELEMENT_WAIT }).catch(() => {});
      
      // Wait for price rendering
      await page.waitForFunction(() => {
        const priceEl = document.querySelector('.a-price .a-offscreen');
        return priceEl && priceEl.textContent.trim().length > 0;
      }, { timeout: 10000 }).catch(() => {});
      
    } else if (platform === 'flipkart') {
      // Wait for Flipkart's React components
      await page.waitForFunction(() => {
        return document.querySelector('._4b5DiR') || 
               document.querySelector('._30jeq3') ||
               document.readyState === 'complete';
      }, { timeout: TIMEOUTS.ELEMENT_WAIT }).catch(() => {});
    }
    
    // Additional wait for JavaScript execution
    await wait(3000);
    
    // Wait for images to load
    await page.evaluate(() => {
      return Promise.all(Array.from(document.images).filter(img => !img.complete).map(img => new Promise(resolve => {
        img.onload = img.onerror = resolve;
      })));
    }).catch(() => {});
    
  } catch (error) {
    console.log(`⚠️ Dynamic content wait failed: ${error.message}`);
  }
}

/**
 * Set location for geo-specific pricing
 */
async function setLocationContext(page, platform, pincode = '110001') {
  try {
    if (platform === 'amazon') {
      // Amazon location setting
      const locationButton = await page.$('#nav-global-location-slot');
      if (locationButton) {
        await locationButton.click();
        await wait(2000);
        
        const pincodeInput = await page.$('#GLUXZipUpdateInput');
        if (pincodeInput) {
          await pincodeInput.clear();
          await pincodeInput.type(pincode);
          await page.keyboard.press('Enter');
          await wait(3000);
        }
      }
    } else if (platform === 'flipkart') {
      // Flipkart location setting
      const pincodeButton = await page.$('._2aK_ys');
      if (pincodeButton) {
        await pincodeButton.click();
        await wait(2000);
        
        const pincodeInput = await page.$('input[placeholder*="pincode"]');
        if (pincodeInput) {
          await pincodeInput.clear();
          await pincodeInput.type(pincode);
          await page.keyboard.press('Enter');
          await wait(3000);
        }
      }
    }
  } catch (error) {
    console.log(`⚠️ Location setting failed: ${error.message}`);
  }
}

/**
 * Advanced price extraction with validation
 */
async function extractPrice(page, platform) {
  const selectors = SELECTORS[platform]?.price || [];
  
  for (const selector of selectors) {
    try {
      const priceText = await extractWithFallbacks(page, [selector], 'text');
      if (!priceText) continue;
      
      // Clean and validate price
      const cleanPrice = priceText.replace(/[^\d.,₹]/g, '').trim();
      
      // Check if it's a valid price (not MRP or crossed out)
      const priceElement = await page.$(selector);
      if (priceElement) {
        const isStrikethrough = await page.evaluate(el => {
          const style = window.getComputedStyle(el);
          return style.textDecoration.includes('line-through') || 
                 el.closest('.a-text-strike') !== null ||
                 el.closest('[class*="strike"]') !== null;
        }, priceElement);
        
        if (isStrikethrough) {
          console.log(`⚠️ Skipping strikethrough price: ${priceText}`);
          continue;
        }
      }
      
      if (cleanPrice && cleanPrice.length > 0) {
        // Format price properly
        const formattedPrice = cleanPrice.startsWith('₹') ? cleanPrice : `₹${cleanPrice}`;
        console.log(`✅ Valid price extracted: ${formattedPrice}`);
        return formattedPrice;
      }
    } catch (error) {
      console.log(`⚠️ Price extraction failed for selector ${selector}: ${error.message}`);
    }
  }
  
  return null;
}

/**
 * Extract rating with proper parsing
 */
async function extractRating(page, platform) {
  const selectors = SELECTORS[platform]?.rating || [];
  
  const ratingText = await extractWithFallbacks(page, selectors, 'text');
  if (!ratingText) return { rating: 0, count: 0 };
  
  // Parse rating from various formats
  const ratingMatch = ratingText.match(/(\d+\.?\d*)/);
  const rating = ratingMatch ? parseFloat(ratingMatch[1]) : 0;
  
  // Extract rating count
  const countSelectors = SELECTORS[platform]?.ratingCount || [];
  const countText = await extractWithFallbacks(page, countSelectors, 'text');
  
  let count = 0;
  if (countText) {
    const countMatch = countText.match(/([\d,]+)/);
    count = countMatch ? parseInt(countMatch[1].replace(/,/g, '')) : 0;
  }
  
  return { rating, count };
}

/**
 * Main robust scraping function
 */
export async function robustScrapeProduct(url, options = {}) {
  const {
    platform = 'amazon',
    pincode = '110001',
    waitForDynamic = true,
    retries = 2
  } = options;
  
  let browser;
  let attempt = 0;
  
  while (attempt < retries) {
    try {
      attempt++;
      console.log(`🔄 Scraping attempt ${attempt}/${retries} for ${platform}: ${url}`);
      
      browser = await createRobustBrowser();
      const page = await setupRobustPage(browser);
      
      // Navigate to page
      await page.goto(url, { 
        waitUntil: 'networkidle0', 
        timeout: TIMEOUTS.NAVIGATION 
      });
      
      // Set location context
      await setLocationContext(page, platform, pincode);
      
      // Wait for dynamic content
      if (waitForDynamic) {
        await waitForDynamicContent(page, platform);
      }
      
      // Extract product data
      const productData = await extractProductData(page, platform);
      
      if (productData.name && productData.price) {
        console.log(`✅ Successfully scraped: ${productData.name}`);
        return productData;
      } else {
        throw new Error('Essential product data missing');
      }
      
    } catch (error) {
      console.log(`❌ Attempt ${attempt} failed: ${error.message}`);
      
      if (attempt === retries) {
        throw error;
      }
      
      // Wait before retry
      await wait(5000 * attempt);
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }
}

/**
 * Extract all product data from page
 */
async function extractProductData(page, platform) {
  const selectors = SELECTORS[platform];
  
  // Extract basic data
  const name = await extractWithFallbacks(page, selectors.name, 'text');
  const price = await extractPrice(page, platform);
  const image = await extractWithFallbacks(page, selectors.image, 'src');
  const { rating, count } = await extractRating(page, platform);
  
  // Extract offers
  const offers = [];
  try {
    const offerElements = await page.$$(selectors.offers[0]);
    for (const element of offerElements.slice(0, 3)) {
      const offerText = await page.evaluate(el => el.textContent?.trim(), element);
      if (offerText && offerText.length > 10) {
        offers.push(offerText);
      }
    }
  } catch (error) {
    console.log(`⚠️ Offer extraction failed: ${error.message}`);
  }
  
  return {
    name,
    price,
    image,
    rating,
    ratingCount: count,
    offers: offers.length > 0 ? offers : undefined,
    platform: platform.charAt(0).toUpperCase() + platform.slice(1),
    logo: `/logos/${platform}.png`,
    scrapedAt: new Date().toISOString()
  };
}

/**
 * Batch scraping with concurrency control
 */
export async function batchScrapeProducts(urls, options = {}) {
  const { concurrency = 2 } = options;
  const results = [];
  
  // Process URLs in batches
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const batchPromises = batch.map(urlInfo => 
      robustScrapeProduct(urlInfo.url, { 
        ...options, 
        platform: urlInfo.platform 
      }).catch(error => ({
        url: urlInfo.url,
        error: error.message
      }))
    );
    
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
    
    // Wait between batches
    if (i + concurrency < urls.length) {
      await wait(5000);
    }
  }
  
  return results;
}

/**
 * Search products with robust scraping
 */
export async function robustSearchProducts(query, platform = 'amazon', options = {}) {
  let browser;
  
  try {
    browser = await createRobustBrowser();
    const page = await setupRobustPage(browser, options);
    
    // Build search URL
    const searchUrl = platform === 'amazon' 
      ? `https://www.amazon.in/s?k=${encodeURIComponent(query)}`
      : `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;
    
    await page.goto(searchUrl, { 
      waitUntil: 'networkidle0', 
      timeout: TIMEOUTS.NAVIGATION 
    });
    
    await waitForDynamicContent(page, platform);
    
    // Extract product URLs
    const productUrls = await extractProductUrls(page, platform);
    
    // Close search page
    await browser.close();
    
    // Scrape individual products
    const products = await batchScrapeProducts(
      productUrls.map(url => ({ url, platform })),
      { ...options, concurrency: 2 }
    );
    
    return products.filter(p => !p.error);
    
  } catch (error) {
    console.error(`❌ Search failed: ${error.message}`);
    return [];
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Extract product URLs from search results
 */
async function extractProductUrls(page, platform) {
  const urls = [];
  
  try {
    if (platform === 'amazon') {
      const links = await page.$$eval('a.a-link-normal.s-no-outline', elements => 
        elements.slice(0, 5).map(el => el.href)
      );
      urls.push(...links);
    } else if (platform === 'flipkart') {
      const links = await page.$$eval('a[href*="/p/"]', elements => 
        elements.slice(0, 5).map(el => el.href.startsWith('http') ? el.href : `https://www.flipkart.com${el.href}`)
      );
      urls.push(...links);
    }
  } catch (error) {
    console.log(`⚠️ URL extraction failed: ${error.message}`);
  }
  
  return urls;
}

export default {
  robustScrapeProduct,
  batchScrapeProducts,
  robustSearchProducts
};
