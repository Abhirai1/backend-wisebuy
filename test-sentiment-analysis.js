import puppeteer from 'puppeteer';
import { calculateComprehensiveSentiment, calculateQuickSentiment, extractAmazonRatingDistribution, extractFlipkartRatingDistribution } from './src/services/sentimentAnalysisService.js';

/**
 * Test script for enhanced sentiment analysis
 * This demonstrates the new sentiment calculation features
 */

async function testSentimentAnalysis() {
  console.log('🧪 Testing Enhanced Sentiment Analysis\n');
  
  let browser;
  
  try {
    browser = await puppeteer.launch({ headless: false }); // Set to false to see the browser
    
    // Test 1: Amazon Product Sentiment Analysis
    console.log('=== Test 1: Amazon Product Sentiment ===');
    await testAmazonSentiment(browser);
    
    // Test 2: Flipkart Product Sentiment Analysis  
    console.log('\n=== Test 2: Flipkart Product Sentiment ===');
    await testFlipkartSentiment(browser);
    
    // Test 3: Quick Sentiment Calculation
    console.log('\n=== Test 3: Quick Sentiment Calculation ===');
    testQuickSentiment();
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function testAmazonSentiment(browser) {
  try {
    const page = await browser.newPage();
    
    // Navigate to an Amazon product with reviews
    const amazonUrl = 'https://www.amazon.in/dp/B08N5WRWNW'; // iPhone example
    console.log(`🔗 Navigating to: ${amazonUrl}`);
    
    await page.goto(amazonUrl, { waitUntil: 'networkidle0', timeout: 30000 });
    
    // Extract rating distribution
    console.log('📊 Extracting rating distribution...');
    const ratingData = await extractAmazonRatingDistribution(page);
    console.log('Rating Data:', JSON.stringify(ratingData, null, 2));
    
    // Calculate comprehensive sentiment
    console.log('🎯 Calculating comprehensive sentiment...');
    const sentimentData = await calculateComprehensiveSentiment(page, 'amazon');
    
    console.log('✅ Amazon Sentiment Analysis Results:');
    console.log(`   Overall Sentiment: ${sentimentData.overall}%`);
    console.log(`   Confidence: ${Math.round(sentimentData.confidence * 100)}%`);
    console.log(`   Distribution Sentiment: ${sentimentData.components.distributionSentiment}%`);
    console.log(`   Review Sentiment: ${sentimentData.components.reviewSentiment}%`);
    console.log(`   Reviews Analyzed: ${sentimentData.metadata.reviewsAnalyzed}`);
    console.log(`   Total Reviews: ${sentimentData.metadata.totalReviews}`);
    console.log(`   Average Rating: ${sentimentData.metadata.avgRating}`);
    
    await page.close();
    
  } catch (error) {
    console.error('❌ Amazon sentiment test failed:', error.message);
  }
}

async function testFlipkartSentiment(browser) {
  try {
    const page = await browser.newPage();
    
    // Navigate to a Flipkart product with reviews
    const flipkartUrl = 'https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itm6ac6485515ae4';
    console.log(`🔗 Navigating to: ${flipkartUrl}`);
    
    await page.goto(flipkartUrl, { waitUntil: 'networkidle0', timeout: 30000 });
    
    // Extract rating distribution
    console.log('📊 Extracting rating distribution...');
    const ratingData = await extractFlipkartRatingDistribution(page);
    console.log('Rating Data:', JSON.stringify(ratingData, null, 2));
    
    // Calculate comprehensive sentiment
    console.log('🎯 Calculating comprehensive sentiment...');
    const sentimentData = await calculateComprehensiveSentiment(page, 'flipkart');
    
    console.log('✅ Flipkart Sentiment Analysis Results:');
    console.log(`   Overall Sentiment: ${sentimentData.overall}%`);
    console.log(`   Confidence: ${Math.round(sentimentData.confidence * 100)}%`);
    console.log(`   Distribution Sentiment: ${sentimentData.components.distributionSentiment}%`);
    console.log(`   Review Sentiment: ${sentimentData.components.reviewSentiment}%`);
    console.log(`   Reviews Analyzed: ${sentimentData.metadata.reviewsAnalyzed}`);
    console.log(`   Total Reviews: ${sentimentData.metadata.totalReviews}`);
    console.log(`   Average Rating: ${sentimentData.metadata.avgRating}`);
    
    await page.close();
    
  } catch (error) {
    console.error('❌ Flipkart sentiment test failed:', error.message);
  }
}

function testQuickSentiment() {
  console.log('⚡ Testing quick sentiment calculation...');
  
  const testCases = [
    { rating: 4.5, numberOfRatings: 1250, name: 'High-rated popular product' },
    { rating: 3.2, numberOfRatings: 45, name: 'Average product with few reviews' },
    { rating: 4.8, numberOfRatings: 15000, name: 'Excellent product with many reviews' },
    { rating: 2.1, numberOfRatings: 200, name: 'Poor product' },
    { rating: 0, numberOfRatings: 0, name: 'No ratings available' }
  ];
  
  testCases.forEach((testCase, index) => {
    const sentiment = calculateQuickSentiment(testCase.rating, testCase.numberOfRatings);
    console.log(`${index + 1}. ${testCase.name}:`);
    console.log(`   Rating: ${testCase.rating}, Reviews: ${testCase.numberOfRatings}`);
    console.log(`   Sentiment: ${sentiment.overall}%, Confidence: ${Math.round(sentiment.confidence * 100)}%`);
  });
}

// Demonstrate sentiment analysis in different scenarios
async function demonstrateSentimentScenarios() {
  console.log('\n🎬 Demonstrating Sentiment Analysis Scenarios\n');
  
  // Scenario 1: High-rated product with many positive reviews
  console.log('📈 Scenario 1: Premium Product with Excellent Reviews');
  const premiumSentiment = calculateQuickSentiment(4.7, 2500);
  console.log(`   Expected: High sentiment (85-95%)`);
  console.log(`   Actual: ${premiumSentiment.overall}%`);
  
  // Scenario 2: Average product with mixed reviews
  console.log('\n📊 Scenario 2: Average Product with Mixed Reviews');
  const averageSentiment = calculateQuickSentiment(3.5, 450);
  console.log(`   Expected: Moderate sentiment (60-75%)`);
  console.log(`   Actual: ${averageSentiment.overall}%`);
  
  // Scenario 3: New product with few reviews
  console.log('\n🆕 Scenario 3: New Product with Limited Reviews');
  const newProductSentiment = calculateQuickSentiment(4.2, 8);
  console.log(`   Expected: Good sentiment but low confidence`);
  console.log(`   Actual: ${newProductSentiment.overall}%, Confidence: ${Math.round(newProductSentiment.confidence * 100)}%`);
  
  // Scenario 4: Poor product with negative sentiment
  console.log('\n📉 Scenario 4: Poor Product with Negative Reviews');
  const poorSentiment = calculateQuickSentiment(2.3, 180);
  console.log(`   Expected: Low sentiment (30-50%)`);
  console.log(`   Actual: ${poorSentiment.overall}%`);
}

// Export functions for use in other files
export {
  testSentimentAnalysis,
  testAmazonSentiment,
  testFlipkartSentiment,
  testQuickSentiment,
  demonstrateSentimentScenarios
};

// Run tests if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('🚀 Starting Sentiment Analysis Tests...\n');
  
  testSentimentAnalysis()
    .then(() => demonstrateSentimentScenarios())
    .then(() => {
      console.log('\n🎉 All sentiment analysis tests completed!');
      console.log('\n📝 Summary of Enhanced Features:');
      console.log('   ✅ Rating distribution analysis (5-star breakdown)');
      console.log('   ✅ Review content sentiment analysis (keyword-based)');
      console.log('   ✅ Platform-specific weightings (Amazon vs Flipkart)');
      console.log('   ✅ Volume-based confidence scoring');
      console.log('   ✅ Quick sentiment for search results');
      console.log('   ✅ Comprehensive sentiment for product pages');
      console.log('   ✅ Fallback mechanisms for error handling');
    })
    .catch(error => {
      console.error('💥 Test suite failed:', error);
    });
}
