import { robustScrapeProduct, robustSearchProducts, batchScrapeProducts } from './src/services/robustScrapingService.js';

/**
 * Test script for the robust scraping service
 * This demonstrates all the key features and best practices
 */

async function testRobustScraper() {
  console.log('🧪 Testing Robust Scraping Service\n');
  
  // Test 1: Single product scraping with location setting
  console.log('=== Test 1: Single Product Scraping ===');
  try {
    const amazonUrl = 'https://www.amazon.in/dp/B08N5WRWNW'; // Example iPhone product
    const result = await robustScrapeProduct(amazonUrl, {
      platform: 'amazon',
      pincode: '110001', // Delhi pincode for location-based pricing
      waitForDynamic: true,
      retries: 2
    });
    
    console.log('✅ Amazon Product:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ Amazon scraping failed:', error.message);
  }
  
  // Test 2: Flipkart product scraping
  console.log('\n=== Test 2: Flipkart Product Scraping ===');
  try {
    const flipkartUrl = 'https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itm6ac6485515ae4'; // Example
    const result = await robustScrapeProduct(flipkartUrl, {
      platform: 'flipkart',
      pincode: '560001', // Bangalore pincode
      waitForDynamic: true,
      retries: 2
    });
    
    console.log('✅ Flipkart Product:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('❌ Flipkart scraping failed:', error.message);
  }
  
  // Test 3: Search-based scraping
  console.log('\n=== Test 3: Search-Based Scraping ===');
  try {
    const searchResults = await robustSearchProducts('iPhone 15', 'amazon', {
      pincode: '110001',
      waitForDynamic: true
    });
    
    console.log(`✅ Found ${searchResults.length} products from search:`);
    searchResults.forEach((product, index) => {
      console.log(`${index + 1}. ${product.name} - ${product.price}`);
    });
  } catch (error) {
    console.error('❌ Search scraping failed:', error.message);
  }
  
  // Test 4: Batch scraping multiple products
  console.log('\n=== Test 4: Batch Scraping ===');
  try {
    const urlsToScrape = [
      { url: 'https://www.amazon.in/dp/B08N5WRWNW', platform: 'amazon' },
      { url: 'https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itm6ac6485515ae4', platform: 'flipkart' }
    ];
    
    const batchResults = await batchScrapeProducts(urlsToScrape, {
      concurrency: 2,
      pincode: '110001'
    });
    
    console.log(`✅ Batch scraping completed. Results: ${batchResults.length}`);
    batchResults.forEach((result, index) => {
      if (result.error) {
        console.log(`${index + 1}. Error: ${result.error}`);
      } else {
        console.log(`${index + 1}. ${result.name} - ${result.price}`);
      }
    });
  } catch (error) {
    console.error('❌ Batch scraping failed:', error.message);
  }
}

// Enhanced test for handling dynamic content and location-based pricing
async function testAdvancedFeatures() {
  console.log('\n🚀 Testing Advanced Features\n');
  
  // Test location-based pricing differences
  console.log('=== Testing Location-Based Pricing ===');
  try {
    const productUrl = 'https://www.amazon.in/dp/B08N5WRWNW';
    
    // Test with Delhi pincode
    const delhiResult = await robustScrapeProduct(productUrl, {
      platform: 'amazon',
      pincode: '110001',
      waitForDynamic: true
    });
    
    console.log('Delhi Price:', delhiResult.price);
    
    // Test with Mumbai pincode
    const mumbaiResult = await robustScrapeProduct(productUrl, {
      platform: 'amazon',
      pincode: '400001',
      waitForDynamic: true
    });
    
    console.log('Mumbai Price:', mumbaiResult.price);
    
    if (delhiResult.price !== mumbaiResult.price) {
      console.log('✅ Location-based pricing detected!');
    } else {
      console.log('📋 Same pricing across locations');
    }
    
  } catch (error) {
    console.error('❌ Location testing failed:', error.message);
  }
}

// Run tests
async function runAllTests() {
  try {
    await testRobustScraper();
    await testAdvancedFeatures();
    console.log('\n🎉 All tests completed!');
  } catch (error) {
    console.error('💥 Test suite failed:', error);
  }
}

// Export for use in other files
export {
  testRobustScraper,
  testAdvancedFeatures,
  runAllTests
};

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllTests();
}
