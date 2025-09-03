// Test script for Flipkart scraping
import scrapeFlipkart from './src/scraper/scrapeFlipkart.js';

async function testFlipkartScraping() {
  console.log("🧪 Testing Flipkart scraping...");
  
  try {
    // Test with a simple query
    console.log("\n1. Testing with query 'smartphone':");
    const smartphoneResults = await scrapeFlipkart('smartphone');
    console.log(`Results: ${smartphoneResults.length} products`);
    
    if (smartphoneResults.length > 0) {
      console.log("Sample product:", smartphoneResults[0]);
    }
    
    // Test without query (trending)
    console.log("\n2. Testing trending products:");
    const trendingResults = await scrapeFlipkart();
    console.log(`Results: ${trendingResults.length} products`);
    
    if (trendingResults.length > 0) {
      console.log("Sample trending product:", trendingResults[0]);
    }
    
    console.log("\n✅ Test completed successfully!");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
  }
}

// Run the test
testFlipkartScraping();
