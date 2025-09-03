# Robust Web Scraping Guide for Amazon & Flipkart

This guide provides comprehensive solutions for all the challenges you mentioned in web scraping Amazon and Flipkart products.

## 🎯 Key Problems Solved

### 1. **Resilient Selectors**
- **Problem**: Class names change frequently, breaking scrapers
- **Solution**: Multiple fallback selectors with priority ordering

```javascript
// Instead of single selector
const price = await page.$('.a-price .a-offscreen');

// Use fallback chain
const priceSelectors = [
  '.a-price.a-text-price.a-size-medium.apexPriceToPay .a-offscreen', // Deal price
  '.a-price-whole', // Main price
  '.a-price .a-offscreen', // General price
  '.a-price-range .a-offscreen' // Range price
];
```

### 2. **Dynamic Content Handling**
- **Problem**: Content loads dynamically via JavaScript
- **Solution**: Smart waiting strategies

```javascript
// Wait for specific content to load
await page.waitForFunction(() => {
  const priceEl = document.querySelector('.a-price .a-offscreen');
  return priceEl && priceEl.textContent.trim().length > 0;
}, { timeout: 10000 });

// Wait for images to load
await page.evaluate(() => {
  return Promise.all(Array.from(document.images)
    .filter(img => !img.complete)
    .map(img => new Promise(resolve => {
      img.onload = img.onerror = resolve;
    })));
});
```

### 3. **Price Validation**
- **Problem**: Wrong prices (MRP vs selling price)
- **Solution**: Price validation and prioritization

```javascript
async function validatePrice(page, selector) {
  const element = await page.$(selector);
  
  // Check for strikethrough styling
  const isStrikethrough = await page.evaluate(el => {
    const style = window.getComputedStyle(el);
    return style.textDecoration.includes('line-through') || 
           el.closest('.a-text-strike') !== null;
  }, element);
  
  return !isStrikethrough;
}
```

### 4. **Location-Based Pricing**
- **Problem**: Prices vary by location
- **Solution**: Automatic pincode setting

```javascript
async function setLocationContext(page, platform, pincode = '110001') {
  if (platform === 'amazon') {
    const locationButton = await page.$('#nav-global-location-slot');
    if (locationButton) {
      await locationButton.click();
      const pincodeInput = await page.$('#GLUXZipUpdateInput');
      if (pincodeInput) {
        await pincodeInput.clear();
        await pincodeInput.type(pincode);
        await page.keyboard.press('Enter');
      }
    }
  }
}
```

### 5. **Anti-Detection Measures**
- **Problem**: Getting blocked by anti-bot systems
- **Solution**: Multiple strategies

```javascript
// Rotate user agents
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36...',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36...'
];

// Remove automation indicators
await page.evaluateOnNewDocument(() => {
  Object.defineProperty(navigator, 'webdriver', {
    get: () => undefined,
  });
});

// Randomize timing
await wait(Math.random() * 2000 + 1000); // 1-3 seconds
```

## 🚀 Usage Examples

### Basic Product Scraping
```javascript
import { robustScrapeProduct } from './services/robustScrapingService.js';

// Scrape single product with location
const product = await robustScrapeProduct(
  'https://www.amazon.in/dp/B08N5WRWNW',
  {
    platform: 'amazon',
    pincode: '110001', // Delhi
    waitForDynamic: true,
    retries: 2
  }
);

console.log(product.name, product.price);
```

### Search-Based Scraping
```javascript
import { robustSearchProducts } from './services/robustScrapingService.js';

// Search and scrape multiple products
const products = await robustSearchProducts('iPhone 15', 'amazon', {
  pincode: '110001',
  maxProducts: 5,
  waitForDynamic: true
});

products.forEach(p => console.log(`${p.name} - ${p.price}`));
```

### Batch Scraping
```javascript
import { batchScrapeProducts } from './services/robustScrapingService.js';

const urlsToScrape = [
  { url: 'https://www.amazon.in/dp/B08N5WRWNW', platform: 'amazon' },
  { url: 'https://www.flipkart.com/product/p/abc123', platform: 'flipkart' }
];

const results = await batchScrapeProducts(urlsToScrape, {
  concurrency: 2, // Scrape 2 products simultaneously
  pincode: '110001'
});
```

### Integration with Existing Code
```javascript
// Replace your existing scrapeAmazon.js
import scrapeAmazonRobust from './services/enhancedScrapingService.js';

// Drop-in replacement
const products = await scrapeAmazonRobust('laptop');
```

## 🛠️ Selector Management

### Current Working Selectors (Updated 2025)

#### Amazon Selectors
```javascript
const amazonSelectors = {
  // Prices (in priority order)
  price: [
    '.a-price.a-text-price.a-size-medium.apexPriceToPay .a-offscreen', // Deal price
    '.a-price-whole', // Main price
    '.a-price .a-offscreen' // Standard price
  ],
  
  // Product titles
  title: ['#productTitle'],
  
  // Ratings
  rating: ['.a-icon-star span.a-icon-alt'],
  
  // Rating counts
  ratingCount: ['#acrCustomerReviewText']
};
```

#### Flipkart Selectors
```javascript
const flipkartSelectors = {
  // Prices (in priority order)
  price: [
    '._4b5DiR', // Discounted price
    '._30jeq3._1_WHN1', // Current selling price
    '._30jeq3' // General price
  ],
  
  // Product titles
  title: ['.B_NuCI', '._4rR01T'],
  
  // Ratings
  rating: ['._3LWZlK', '.XQDdHH']
};
```

### Testing Selectors
```javascript
import { testSelectors, generateSelectorReport } from './utils/selectorUtils.js';

// Test selectors on a live page
const results = await testSelectors(page, 'amazon', 'price');
console.log(`Working selectors: ${results.working.length}`);

// Generate comprehensive report
const report = await generateSelectorReport(page, 'amazon');
```

## 🔧 Configuration Options

### Timeout Settings
```javascript
const TIMEOUTS = {
  BROWSER_LAUNCH: 30000,    // Browser startup
  PAGE_LOAD: 45000,         // Page loading
  ELEMENT_WAIT: 15000,      // Element appearance
  TOTAL_OPERATION: 120000,  // Total scraping time
  BETWEEN_ACTIONS: 2000     // Delays between actions
};
```

### Location Settings
```javascript
const locations = {
  delhi: '110001',
  mumbai: '400001',
  bangalore: '560001',
  chennai: '600001'
};
```

### Browser Configuration
```javascript
const browserOptions = {
  headless: 'new',
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-blink-features=AutomationControlled',
    '--disable-dev-shm-usage'
  ]
};
```

## 🎯 Best Practices

### 1. **Always Use Fallbacks**
```javascript
// Bad
const price = await page.$('.specific-class');

// Good
const price = await extractWithFallbacks(page, [
  '.primary-selector',
  '.fallback-selector-1',
  '.fallback-selector-2'
]);
```

### 2. **Validate Extracted Data**
```javascript
// Validate price is not MRP
const isValidPrice = await validatePrice(page, selector);
if (!isValidPrice) continue; // Try next selector

// Validate reasonable ranges
const price = parseFloat(priceText.replace(/[^\d.]/g, ''));
if (price < 10 || price > 1000000) {
  console.log('Price seems unrealistic');
}
```

### 3. **Handle Dynamic Content**
```javascript
// Wait for content to load
await waitForDynamicContent(page, platform);

// Wait for specific conditions
await page.waitForFunction(() => {
  return document.querySelector('#productTitle')?.textContent?.length > 0;
});
```

### 4. **Use Proper Error Handling**
```javascript
try {
  const result = await robustScrapeProduct(url, options);
  return result;
} catch (error) {
  console.error(`Scraping failed: ${error.message}`);
  return generateFallbackData(); // Return placeholder data
}
```

### 5. **Implement Rate Limiting**
```javascript
// Wait between requests
await wait(Math.random() * 2000 + 1000); // 1-3 seconds

// Use concurrency limits
const results = await batchScrapeProducts(urls, { concurrency: 2 });
```

## 🧪 Testing Your Scraper

### Basic Testing
```bash
cd Backend
node test-robust-scraper.js
```

### Advanced Testing
```javascript
import { testScrapingConfigurations } from './services/enhancedScrapingService.js';

// Test different locations and platforms
const results = await testScrapingConfigurations('iPhone 15');
console.table(results);
```

### Selector Testing
```javascript
// Test current selectors
const page = await browser.newPage();
await page.goto('https://www.amazon.in/dp/B08N5WRWNW');
const report = await generateSelectorReport(page, 'amazon');
```

## 🚨 Common Issues & Solutions

### Issue: "Element not found"
**Solution**: Use multiple selectors with fallbacks
```javascript
const selectors = ['.primary', '.fallback1', '.fallback2'];
const element = await extractWithFallbacks(page, selectors);
```

### Issue: "Wrong price extracted"
**Solution**: Validate prices and prioritize selling price
```javascript
const isValidPrice = await validatePrice(page, selector);
if (!isValidPrice) continue; // Skip MRP/strikethrough prices
```

### Issue: "Content not loading"
**Solution**: Wait for dynamic content
```javascript
await waitForDynamicContent(page, platform);
await page.waitForFunction(() => document.readyState === 'complete');
```

### Issue: "Getting blocked"
**Solution**: Use anti-detection measures
```javascript
// Rotate user agents, add delays, remove automation indicators
await setupRobustPage(browser, { antiDetection: true });
```

## 📊 Performance Monitoring

### Track Success Rates
```javascript
const stats = {
  successful: 0,
  failed: 0,
  selectorFailures: {}
};

// Update stats after each scraping attempt
if (result.success) {
  stats.successful++;
} else {
  stats.failed++;
  stats.selectorFailures[result.failedSelector] = 
    (stats.selectorFailures[result.failedSelector] || 0) + 1;
}
```

### Monitor Performance
```javascript
const startTime = Date.now();
const result = await robustScrapeProduct(url);
const duration = Date.now() - startTime;

console.log(`Scraping took ${duration}ms`);
if (duration > 30000) {
  console.warn('Scraping is taking too long');
}
```

This robust scraping system addresses all your concerns and provides a production-ready solution for scraping Amazon and Flipkart reliably. The key is using multiple fallback strategies, proper error handling, and anti-detection measures.
