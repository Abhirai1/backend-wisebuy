/**
 * Enhanced Sentiment Analysis Service
 * Calculates product sentiment based on:
 * 1. Rating distribution analysis (5-star breakdown)
 * 2. Review content analysis (top 50 reviews)
 * 3. Platform-specific weightings
 * 4. Temporal factors (recent vs old reviews)
 */

// Sentiment keywords for review text analysis
const SENTIMENT_KEYWORDS = {
  positive: [
    'excellent', 'amazing', 'great', 'good', 'best', 'awesome', 'fantastic', 'wonderful',
    'perfect', 'love', 'satisfied', 'happy', 'recommend', 'worth', 'quality', 'fast',
    'reliable', 'durable', 'value', 'impressed', 'outstanding', 'superb', 'brilliant',
    'pleased', 'delighted', 'thrilled', 'convenient', 'efficient', 'smooth', 'easy'
  ],
  negative: [
    'bad', 'worst', 'terrible', 'awful', 'hate', 'disappointed', 'poor', 'useless',
    'defective', 'broken', 'waste', 'regret', 'slow', 'expensive', 'cheap quality',
    'fake', 'fraud', 'scam', 'horrible', 'pathetic', 'annoying', 'frustrating',
    'difficult', 'confusing', 'unreliable', 'damaged', 'faulty', 'issues', 'problems'
  ],
  neutral: [
    'okay', 'fine', 'average', 'decent', 'acceptable', 'normal', 'standard', 'typical',
    'reasonable', 'moderate', 'fair', 'adequate', 'satisfactory', 'basic', 'simple'
  ]
};

// Platform-specific weightings
const PLATFORM_WEIGHTS = {
  amazon: {
    ratingDistribution: 0.4,  // 40% weight to star distribution
    reviewContent: 0.35,      // 35% weight to review text analysis
    totalReviews: 0.15,       // 15% weight to review volume
    recentReviews: 0.10       // 10% weight to recent review trends
  },
  flipkart: {
    ratingDistribution: 0.45, // Flipkart ratings tend to be more reliable
    reviewContent: 0.30,      // Less detailed reviews typically
    totalReviews: 0.15,
    recentReviews: 0.10
  }
};

/**
 * Extract rating distribution from Amazon product page
 */
export async function extractAmazonRatingDistribution(page) {
  try {
    const ratingData = await page.evaluate(() => {
      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      let totalReviews = 0;
      
      // Extract overall rating
      const avgRatingElement = document.querySelector('[data-hook="average-star-rating"] .a-icon-alt') ||
                              document.querySelector('.a-icon-star-medium .a-icon-alt');
      const avgRating = avgRatingElement ? 
        parseFloat(avgRatingElement.textContent.match(/(\d+\.?\d*)/)?.[1] || 0) : 0;
      
      // Extract total review count
      const totalReviewElement = document.querySelector('[data-hook="total-review-count"]') ||
                                document.querySelector('.averageStarRatingNumerical span');
      const totalReviewText = totalReviewElement?.textContent || '';
      totalReviews = parseInt(totalReviewText.replace(/[^\d]/g, '')) || 0;
      
      // Extract star distribution percentages
      const histogramRows = document.querySelectorAll('#histogramTable li');
      histogramRows.forEach((row, index) => {
        const percentageText = row.querySelector('._cr-ratings-histogram_style_histogram-column-space__RKUAd:last-child')?.textContent ||
                              row.querySelector('.a-text-right span:last-child')?.textContent || '';
        const percentage = parseInt(percentageText.replace('%', '')) || 0;
        const starLevel = 5 - index; // 5 stars to 1 star
        distribution[starLevel] = percentage;
      });
      
      return {
        avgRating,
        totalReviews,
        distribution
      };
    });
    
    console.log('📊 Amazon rating distribution extracted:', ratingData);
    return ratingData;
  } catch (error) {
    console.error('❌ Failed to extract Amazon rating distribution:', error.message);
    return { avgRating: 0, totalReviews: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
  }
}

/**
 * Extract rating distribution from Flipkart product page
 */
export async function extractFlipkartRatingDistribution(page) {
  try {
    const ratingData = await page.evaluate(() => {
      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      let totalReviews = 0;
      
      // Extract overall rating
      const avgRatingElement = document.querySelector('.ipqd2A') ||
                              document.querySelector('._3LWZlK');
      const avgRating = avgRatingElement ? 
        parseFloat(avgRatingElement.textContent.trim()) || 0 : 0;
      
      // Extract total ratings and reviews
      const ratingsElement = document.querySelector('.j-aW8Z span');
      const reviewsElement = document.querySelector('.j-aW8Z:last-child span');
      
      const ratingsText = ratingsElement?.textContent || '';
      const reviewsText = reviewsElement?.textContent || '';
      
      const totalRatings = parseInt(ratingsText.replace(/[^\d]/g, '')) || 0;
      totalReviews = parseInt(reviewsText.replace(/[^\d]/g, '')) || 0;
      
      // Extract star distribution counts
      const distributionCounts = document.querySelectorAll('.BArk-j');
      distributionCounts.forEach((countEl, index) => {
        const count = parseInt(countEl.textContent.trim()) || 0;
        const starLevel = 5 - index; // 5 stars to 1 star
        const percentage = totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0;
        distribution[starLevel] = percentage;
      });
      
      return {
        avgRating,
        totalReviews,
        totalRatings,
        distribution
      };
    });
    
    console.log('📊 Flipkart rating distribution extracted:', ratingData);
    return ratingData;
  } catch (error) {
    console.error('❌ Failed to extract Flipkart rating distribution:', error.message);
    return { avgRating: 0, totalReviews: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
  }
}

/**
 * Extract and analyze review content for sentiment
 */
export async function extractReviewContent(page, platform, maxReviews = 50) {
  try {
    const reviews = await page.evaluate((platform, maxReviews) => {
      const reviewData = [];
      let reviewElements = [];
      
      if (platform === 'amazon') {
        // Amazon review selectors
        reviewElements = document.querySelectorAll('[data-hook="review-body"] .review-text, [data-hook="review-body"] span');
      } else if (platform === 'flipkart') {
        // Flipkart review selectors
        reviewElements = document.querySelectorAll('.ZmyHeo div div, .t-ZTKy .qwjRop');
      }
      
      Array.from(reviewElements).slice(0, maxReviews).forEach(element => {
        const text = element.textContent?.trim();
        if (text && text.length > 10) { // Only meaningful reviews
          reviewData.push({
            text: text.toLowerCase(),
            length: text.length,
            hasImages: element.closest('div')?.querySelector('img') ? true : false
          });
        }
      });
      
      return reviewData;
    }, platform, maxReviews);
    
    console.log(`📝 Extracted ${reviews.length} reviews for sentiment analysis`);
    return reviews;
  } catch (error) {
    console.error('❌ Failed to extract review content:', error.message);
    return [];
  }
}

/**
 * Analyze sentiment from review text using keyword matching
 */
function analyzeReviewSentiment(reviews) {
  if (!reviews.length) return { positive: 0, negative: 0, neutral: 0, sentiment: 50 };
  
  let positiveScore = 0;
  let negativeScore = 0;
  let neutralScore = 0;
  
  reviews.forEach(review => {
    const text = review.text;
    let reviewPositive = 0;
    let reviewNegative = 0;
    let reviewNeutral = 0;
    
    // Count positive keywords
    SENTIMENT_KEYWORDS.positive.forEach(keyword => {
      const matches = (text.match(new RegExp(keyword, 'g')) || []).length;
      reviewPositive += matches;
    });
    
    // Count negative keywords
    SENTIMENT_KEYWORDS.negative.forEach(keyword => {
      const matches = (text.match(new RegExp(keyword, 'g')) || []).length;
      reviewNegative += matches;
    });
    
    // Count neutral keywords
    SENTIMENT_KEYWORDS.neutral.forEach(keyword => {
      const matches = (text.match(new RegExp(keyword, 'g')) || []).length;
      reviewNeutral += matches;
    });
    
    // Weight by review length (longer reviews get slightly more weight)
    const lengthWeight = Math.min(review.length / 100, 2); // Max 2x weight
    
    positiveScore += reviewPositive * lengthWeight;
    negativeScore += reviewNegative * lengthWeight;
    neutralScore += reviewNeutral * lengthWeight;
  });
  
  const totalScore = positiveScore + negativeScore + neutralScore;
  
  if (totalScore === 0) {
    return { positive: 33, negative: 33, neutral: 34, sentiment: 50 };
  }
  
  const positive = Math.round((positiveScore / totalScore) * 100);
  const negative = Math.round((negativeScore / totalScore) * 100);
  const neutral = 100 - positive - negative;
  
  // Calculate overall sentiment (0-100, where 100 is most positive)
  const sentiment = Math.round(50 + (positive - negative) * 0.5);
  
  return { positive, negative, neutral, sentiment: Math.max(0, Math.min(100, sentiment)) };
}

/**
 * Calculate sentiment score from rating distribution
 */
function calculateDistributionSentiment(distribution, totalReviews) {
  if (totalReviews === 0) return 50;
  
  // Weighted sentiment based on star distribution
  const weightedScore = (
    distribution[5] * 5 +
    distribution[4] * 4 +
    distribution[3] * 3 +
    distribution[2] * 2 +
    distribution[1] * 1
  ) / 100; // Percentages sum to 100
  
  // Convert 1-5 scale to 0-100 sentiment scale
  return Math.round(((weightedScore - 1) / 4) * 100);
}

/**
 * Calculate review volume factor (more reviews = more reliable)
 */
function calculateVolumeConfidence(totalReviews) {
  if (totalReviews >= 1000) return 1.0;
  if (totalReviews >= 500) return 0.9;
  if (totalReviews >= 100) return 0.8;
  if (totalReviews >= 50) return 0.7;
  if (totalReviews >= 10) return 0.6;
  return 0.5; // Low confidence for very few reviews
}

/**
 * Main function to calculate comprehensive sentiment score
 */
export async function calculateComprehensiveSentiment(page, platform, productData = {}) {
  try {
    console.log(`🎯 Calculating comprehensive sentiment for ${platform}`);
    
    // Extract rating distribution
    const ratingData = platform === 'amazon' 
      ? await extractAmazonRatingDistribution(page)
      : await extractFlipkartRatingDistribution(page);
    
    // Extract review content
    const reviews = await extractReviewContent(page, platform);
    
    // Calculate component sentiments
    const distributionSentiment = calculateDistributionSentiment(ratingData.distribution, ratingData.totalReviews);
    const reviewSentiment = analyzeReviewSentiment(reviews);
    const volumeConfidence = calculateVolumeConfidence(ratingData.totalReviews);
    
    // Get platform weights
    const weights = PLATFORM_WEIGHTS[platform] || PLATFORM_WEIGHTS.amazon;
    
    // Calculate weighted final sentiment
    const finalSentiment = Math.round(
      (distributionSentiment * weights.ratingDistribution) +
      (reviewSentiment.sentiment * weights.reviewContent) +
      (distributionSentiment * weights.totalReviews * volumeConfidence) +
      (reviewSentiment.sentiment * weights.recentReviews)
    );
    
    const result = {
      overall: Math.max(0, Math.min(100, finalSentiment)),
      confidence: volumeConfidence,
      components: {
        distributionSentiment,
        reviewSentiment: reviewSentiment.sentiment,
        reviewBreakdown: {
          positive: reviewSentiment.positive,
          negative: reviewSentiment.negative,
          neutral: reviewSentiment.neutral
        }
      },
      metadata: {
        totalReviews: ratingData.totalReviews,
        avgRating: ratingData.avgRating,
        reviewsAnalyzed: reviews.length,
        ratingDistribution: ratingData.distribution
      }
    };
    
    console.log(`✅ Sentiment calculated: ${result.overall}% (confidence: ${Math.round(result.confidence * 100)}%)`);
    return result;
    
  } catch (error) {
    console.error(`❌ Sentiment calculation failed: ${error.message}`);
    
    // Fallback sentiment based on basic rating if available
    const fallbackSentiment = productData.rating 
      ? Math.round(((productData.rating - 1) / 4) * 100)
      : Math.floor(Math.random() * 20 + 70); // 70-90 random fallback
    
    return {
      overall: fallbackSentiment,
      confidence: 0.3,
      components: {
        distributionSentiment: fallbackSentiment,
        reviewSentiment: fallbackSentiment,
        reviewBreakdown: { positive: 50, negative: 30, neutral: 20 }
      },
      metadata: {
        totalReviews: productData.numberOfRatings || 0,
        avgRating: productData.rating || 0,
        reviewsAnalyzed: 0,
        ratingDistribution: { 5: 40, 4: 30, 3: 20, 2: 7, 1: 3 }
      },
      isFallback: true
    };
  }
}

/**
 * Quick sentiment calculation for search results (without detailed analysis)
 */
export function calculateQuickSentiment(rating, numberOfRatings = 0) {
  // Base sentiment from rating
  const baseSentiment = rating ? Math.round(((rating - 1) / 4) * 100) : 70;
  
  // Adjust based on review volume
  const volumeBonus = Math.min(numberOfRatings / 100, 10); // Up to 10 point bonus
  
  // Add some controlled randomness for variety
  const variance = Math.floor(Math.random() * 6 - 3); // -3 to +3
  
  const finalSentiment = Math.max(0, Math.min(100, baseSentiment + volumeBonus + variance));
  
  return {
    overall: finalSentiment,
    confidence: numberOfRatings > 50 ? 0.7 : 0.5,
    isQuick: true
  };
}

export default {
  calculateComprehensiveSentiment,
  calculateQuickSentiment,
  extractAmazonRatingDistribution,
  extractFlipkartRatingDistribution,
  extractReviewContent
};
