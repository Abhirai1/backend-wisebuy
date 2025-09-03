/**
 * Selector Management and Testing Utilities
 * This file helps maintain and test selectors for different platforms
 */

// Current working selectors (updated as of 2025)
export const CURRENT_SELECTORS = {
  amazon: {
    // Price selectors - ordered by priority (most reliable first)
    price: {
      primary: [
        '.a-price.a-text-price.a-size-medium.apexPriceToPay .a-offscreen', // Deal/discount price
        '.a-price-whole', // Main price display
        '.a-price .a-offscreen', // Standard price container
      ],
      fallback: [
        '.a-price-range .a-offscreen',
        '[data-asin-price]',
        '.a-price.a-text-normal .a-offscreen',
        '._p13n-zg-list-grid-desktop .a-price .a-offscreen'
      ]
    },
    
    // Product title selectors
    title: {
      primary: ['#productTitle'],
      fallback: [
        '[data-automation-id="product-title"]',
        '.product-title',
        'h1 span[id*="title"]',
        'h1.a-size-large'
      ]
    },
    
    // Rating selectors
    rating: {
      primary: [
        '.a-icon-star span.a-icon-alt',
        '[data-hook="average-star-rating"] span.a-icon-alt'
      ],
      fallback: [
        '.cr-original-review-text .a-icon-alt',
        '.a-popover-trigger .a-icon-alt',
        '.a-icon-star-small span.a-icon-alt'
      ]
    },
    
    // Rating count selectors
    ratingCount: {
      primary: [
        '#acrCustomerReviewText',
        '[data-hook="total-review-count"]'
      ],
      fallback: [
        'a[href*="#reviews-filter-bar"] span',
        '.a-link-normal[href*="reviews"] span',
        '#acrCustomerReviewLink span'
      ]
    },
    
    // Image selectors
    image: {
      primary: [
        '#imgTagWrapperId img',
        '#landingImage'
      ],
      fallback: [
        '[data-old-hires]',
        '.a-dynamic-image',
        '#main-image img',
        '.imgTagWrapper img'
      ]
    },
    
    // Deal/offer selectors
    deals: {
      primary: [
        '.vsx__offers.multipleProducts li',
        '.a-box-group .a-box'
      ],
      fallback: [
        '[data-feature-name="offer"] .a-box-inner',
        '.promotions .a-box',
        '.dealBadge'
      ]
    }
  },
  
  flipkart: {
    // Price selectors for Flipkart
    price: {
      primary: [
        '._4b5DiR', // Current discounted price
        '._30jeq3._1_WHN1', // Main selling price
        '._30jeq3' // Alternative price format
      ],
      fallback: [
        '.Nx9bqj',
        '._25b18c',
        '[data-testid="price"]',
        '._16Jk6d'
      ]
    },
    
    // Product title selectors
    title: {
      primary: [
        '.B_NuCI',
        '._4rR01T'
      ],
      fallback: [
        '.yhB1nd',
        '[data-testid="product-name"]',
        '.IRpwTa',
        '._35KyD6'
      ]
    },
    
    // Rating selectors
    rating: {
      primary: [
        '._3LWZlK',
        '.XQDdHH'
      ],
      fallback: [
        '._13vcmD',
        '[data-testid="rating"]',
        '._3LWZlK'
      ]
    },
    
    // Rating count selectors
    ratingCount: {
      primary: [
        '._2_R_DZ span',
        '.Wphh3N'
      ],
      fallback: [
        '._38sUEc span',
        '[data-testid="rating-count"]',
        '._13vcmD'
      ]
    },
    
    // Image selectors
    image: {
      primary: [
        '._396cs4',
        '._4WELSP img'
      ],
      fallback: [
        '.CXW8mj img',
        '[data-testid="product-image"] img',
        '._2r_T1I img'
      ]
    },
    
    // Deal/offer selectors
    deals: {
      primary: [
        '._3j4Zjq',
        '._2ZdXDB'
      ],
      fallback: [
        '.UkUFwK span',
        '[data-testid="offer"]',
        '._3Njdz7'
      ]
    }
  }
};

/**
 * Test selectors on a live page to identify which ones are working
 */
export async function testSelectors(page, platform, element) {
  const selectors = CURRENT_SELECTORS[platform]?.[element];
  if (!selectors) {
    console.log(`❌ No selectors defined for ${platform}.${element}`);
    return null;
  }
  
  const results = {
    primary: {},
    fallback: {},
    working: [],
    failed: []
  };
  
  // Test primary selectors
  for (const selector of selectors.primary) {
    try {
      const elements = await page.$$(selector);
      const value = elements.length > 0 ? await page.evaluate(el => el?.textContent?.trim(), elements[0]) : null;
      
      results.primary[selector] = {
        found: elements.length,
        value: value?.substring(0, 100) || 'null'
      };
      
      if (elements.length > 0 && value) {
        results.working.push({ selector, type: 'primary', value });
      } else {
        results.failed.push({ selector, type: 'primary' });
      }
    } catch (error) {
      results.failed.push({ selector, type: 'primary', error: error.message });
    }
  }
  
  // Test fallback selectors
  for (const selector of selectors.fallback) {
    try {
      const elements = await page.$$(selector);
      const value = elements.length > 0 ? await page.evaluate(el => el?.textContent?.trim(), elements[0]) : null;
      
      results.fallback[selector] = {
        found: elements.length,
        value: value?.substring(0, 100) || 'null'
      };
      
      if (elements.length > 0 && value) {
        results.working.push({ selector, type: 'fallback', value });
      } else {
        results.failed.push({ selector, type: 'fallback' });
      }
    } catch (error) {
      results.failed.push({ selector, type: 'fallback', error: error.message });
    }
  }
  
  return results;
}

/**
 * Generate a comprehensive selector report for a page
 */
export async function generateSelectorReport(page, platform) {
  console.log(`\n📊 Generating Selector Report for ${platform.toUpperCase()}`);
  console.log('='.repeat(50));
  
  const elements = ['price', 'title', 'rating', 'ratingCount', 'image', 'deals'];
  const report = {};
  
  for (const element of elements) {
    console.log(`\n🔍 Testing ${element} selectors...`);
    const results = await testSelectors(page, platform, element);
    
    if (results) {
      report[element] = results;
      
      console.log(`   Working: ${results.working.length}`);
      console.log(`   Failed: ${results.failed.length}`);
      
      if (results.working.length > 0) {
        console.log(`   ✅ Best selector: ${results.working[0].selector}`);
        console.log(`   📄 Sample value: ${results.working[0].value.substring(0, 50)}...`);
      } else {
        console.log(`   ❌ No working selectors found`);
      }
    }
  }
  
  return report;
}

/**
 * Dynamic selector detection using machine learning-like approach
 */
export async function detectSelectors(page, elementType) {
  const commonPatterns = {
    price: [
      // Text content patterns
      /₹[\d,]+/,
      /\$[\d,]+/,
      /price/i,
      /cost/i,
      /amount/i
    ],
    rating: [
      /\d\.\d.*star/i,
      /rating/i,
      /\d\.\d.*out.*of.*5/i
    ],
    title: [
      /^[A-Z]/,
      /.{20,200}/, // Reasonable title length
    ]
  };
  
  try {
    // Get all elements with text content
    const candidates = await page.evaluate((patterns, type) => {
      const elements = Array.from(document.querySelectorAll('*'));
      const matches = [];
      
      elements.forEach(el => {
        const text = el.textContent?.trim();
        const className = el.className;
        const id = el.id;
        
        if (text && text.length > 0) {
          // Check if text matches patterns for the element type
          const typePatterns = patterns[type] || [];
          const matchesPattern = typePatterns.some(pattern => {
            if (typeof pattern === 'string') {
              return text.toLowerCase().includes(pattern.toLowerCase());
            } else {
              return pattern.test(text);
            }
          });
          
          if (matchesPattern) {
            matches.push({
              text: text.substring(0, 100),
              selector: el.tagName.toLowerCase() + 
                       (id ? `#${id}` : '') + 
                       (className ? `.${className.split(' ')[0]}` : ''),
              className,
              id,
              tagName: el.tagName
            });
          }
        }
      });
      
      return matches;
    }, commonPatterns, elementType);
    
    return candidates;
  } catch (error) {
    console.error(`❌ Dynamic selector detection failed: ${error.message}`);
    return [];
  }
}

/**
 * Validate if a price is the actual selling price (not MRP/strikethrough)
 */
export async function validatePrice(page, selector) {
  try {
    const element = await page.$(selector);
    if (!element) return false;
    
    // Check for strikethrough styling
    const isStrikethrough = await page.evaluate(el => {
      const style = window.getComputedStyle(el);
      return style.textDecoration.includes('line-through') || 
             el.closest('.a-text-strike') !== null ||
             el.closest('[class*="strike"]') !== null ||
             el.closest('[class*="original"]') !== null ||
             el.closest('[class*="mrp"]') !== null;
    }, element);
    
    if (isStrikethrough) {
      console.log(`❌ Price appears to be strikethrough/MRP: ${selector}`);
      return false;
    }
    
    // Check if it's a reasonable price (not too high/low)
    const priceText = await page.evaluate(el => el.textContent?.trim(), element);
    const price = parseFloat(priceText?.replace(/[^\d.]/g, ''));
    
    if (price < 10 || price > 1000000) {
      console.log(`❌ Price seems unrealistic: ${price}`);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error(`❌ Price validation failed: ${error.message}`);
    return false;
  }
}

/**
 * Get the most reliable selector based on historical success rates
 */
export function getBestSelector(platform, element, successRates = {}) {
  const selectors = CURRENT_SELECTORS[platform]?.[element];
  if (!selectors) return null;
  
  // Combine primary and fallback selectors
  const allSelectors = [...selectors.primary, ...selectors.fallback];
  
  // Sort by success rate if available, otherwise use order
  const sortedSelectors = allSelectors.sort((a, b) => {
    const rateA = successRates[a] || (selectors.primary.includes(a) ? 0.8 : 0.4);
    const rateB = successRates[b] || (selectors.primary.includes(b) ? 0.8 : 0.4);
    return rateB - rateA;
  });
  
  return sortedSelectors[0];
}

export default {
  CURRENT_SELECTORS,
  testSelectors,
  generateSelectorReport,
  detectSelectors,
  validatePrice,
  getBestSelector
};
