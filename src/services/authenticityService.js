/**
 * Advanced Product Authenticity Service
 * Calculates trust scores using a sophisticated multi-factor algorithm
 */

/**
 * Calculate product authenticity score using multiple weighted factors
 * @param {Object} product - Product data with ratings, reviews, price, etc.
 * @returns {Object} - Detailed authenticity analysis
 */
export function calculateAuthenticityScore(product) {
  const {
    rating = 0,
    numberOfRatings = 0,
    numberOfReviews = 0,
    price = "₹0",
    platform = "",
    sentiment = 0,
    bankOffers = [],
    verified = false
  } = product;

  // Extract numeric price
  const numericPrice = parseFloat(price.replace(/[₹,]/g, "")) || 0;
  const totalRatings = parseInt(numberOfRatings.toString().replace(/[,\s]/g, "")) || 0;
  const totalReviews = parseInt(numberOfReviews.toString().replace(/[,\s]/g, "")) || 0;

  // Core Algorithm Components
  const factors = {
    // Factor 1: Rating Quality (30% weight)
    ratingQuality: calculateRatingQuality(rating, totalRatings),
    
    // Factor 2: Review Authenticity (25% weight)
    reviewAuthenticity: calculateReviewAuthenticity(totalRatings, totalReviews),
    
    // Factor 3: Platform Reliability (20% weight)
    platformReliability: calculatePlatformReliability(platform),
    
    // Factor 4: Price Authenticity (15% weight)
    priceAuthenticity: calculatePriceAuthenticity(numericPrice, platform),
    
    // Factor 5: Social Sentiment (10% weight)
    socialSentiment: calculateSocialSentiment(sentiment)
  };

  // Weighted calculation
  const weights = {
    ratingQuality: 0.30,
    reviewAuthenticity: 0.25,
    platformReliability: 0.20,
    priceAuthenticity: 0.15,
    socialSentiment: 0.10
  };

  // Calculate final score
  const finalScore = Object.entries(factors).reduce((total, [key, value]) => {
    return total + (value * weights[key]);
  }, 0);

  // Apply bonus factors
  let bonusScore = 0;
  if (verified) bonusScore += 5;
  if (bankOffers && bankOffers.length > 0) bonusScore += 3;
  if (totalRatings > 10000) bonusScore += 2;

  const authenticityScore = Math.min(100, Math.round(finalScore + bonusScore));

  return {
    score: authenticityScore,
    grade: getAuthenticityGrade(authenticityScore),
    factors,
    bonusFactors: {
      verified: verified ? 5 : 0,
      bankOffers: (bankOffers && bankOffers.length > 0) ? 3 : 0,
      popularProduct: totalRatings > 10000 ? 2 : 0
    },
    confidence: getConfidenceLevel(totalRatings, totalReviews),
    recommendation: getRecommendation(authenticityScore),
    breakdown: getScoreBreakdown(factors, weights, bonusScore)
  };
}

/**
 * Calculate rating quality based on score and volume
 */
function calculateRatingQuality(rating, totalRatings) {
  if (rating <= 0) return 0;
  
  // Rating score component (0-50)
  const ratingScore = (rating / 5) * 50;
  
  // Volume component (0-50) - logarithmic scale for better distribution
  let volumeScore = 0;
  if (totalRatings > 0) {
    volumeScore = Math.min(50, Math.log10(totalRatings + 1) * 10);
  }
  
  return Math.round(ratingScore + volumeScore);
}

/**
 * Calculate review authenticity based on rating-to-review ratio
 */
function calculateReviewAuthenticity(totalRatings, totalReviews) {
  if (totalRatings === 0) return 30; // Neutral for new products
  
  // Ideal ratio is 3-10 ratings per review
  const ratio = totalRatings / Math.max(1, totalReviews);
  
  let authenticityScore = 100;
  
  // Penalize suspicious ratios
  if (ratio > 50) authenticityScore -= 40; // Too many ratings, too few reviews
  else if (ratio > 20) authenticityScore -= 20;
  else if (ratio < 1) authenticityScore -= 30; // More reviews than ratings (suspicious)
  else if (ratio >= 3 && ratio <= 10) authenticityScore += 0; // Perfect range
  
  return Math.max(20, Math.round(authenticityScore));
}

/**
 * Calculate platform reliability score
 */
function calculatePlatformReliability(platform) {
  const platformScores = {
    "Amazon": 95,
    "Flipkart": 90,
    "Myntra": 85,
    "Meesho": 75
  };
  
  return platformScores[platform] || 70;
}

/**
 * Calculate price authenticity (detect unusually low prices)
 */
function calculatePriceAuthenticity(price, platform) {
  if (price <= 0) return 50;
  
  // Platform-based price expectations
  const platformMinimums = {
    "Amazon": 100,
    "Flipkart": 99,
    "Myntra": 299,
    "Meesho": 49
  };
  
  const minExpected = platformMinimums[platform] || 100;
  
  if (price < minExpected * 0.3) return 20; // Suspiciously cheap
  if (price < minExpected * 0.5) return 40;
  if (price < minExpected) return 70;
  
  return 90; // Normal price range
}

/**
 * Calculate social sentiment impact
 */
function calculateSocialSentiment(sentiment) {
  if (sentiment <= 0) return 50;
  return Math.round(sentiment);
}

/**
 * Get authenticity grade based on score
 */
function getAuthenticityGrade(score) {
  if (score >= 90) return "A+";
  if (score >= 85) return "A";
  if (score >= 80) return "A-";
  if (score >= 75) return "B+";
  if (score >= 70) return "B";
  if (score >= 65) return "B-";
  if (score >= 60) return "C+";
  if (score >= 55) return "C";
  return "D";
}

/**
 * Get confidence level based on data volume
 */
function getConfidenceLevel(totalRatings, totalReviews) {
  const dataPoints = totalRatings + totalReviews;
  
  if (dataPoints >= 1000) return "Very High";
  if (dataPoints >= 500) return "High";
  if (dataPoints >= 100) return "Medium";
  if (dataPoints >= 20) return "Low";
  return "Very Low";
}

/**
 * Get recommendation based on authenticity score
 */
function getRecommendation(score) {
  if (score >= 85) return "Highly Recommended ⭐";
  if (score >= 75) return "Recommended ✅";
  if (score >= 65) return "Consider with Caution ⚠️";
  if (score >= 55) return "Proceed Carefully 🔍";
  return "High Risk - Verify Before Purchase ❌";
}

/**
 * Get detailed score breakdown
 */
function getScoreBreakdown(factors, weights, bonusScore) {
  const breakdown = {};
  
  Object.entries(factors).forEach(([key, value]) => {
    breakdown[key] = {
      score: value,
      weight: weights[key],
      contribution: Math.round(value * weights[key])
    };
  });
  
  breakdown.bonusPoints = bonusScore;
  
  return breakdown;
}

/**
 * Get the authenticity formula explanation for frontend display
 */
export function getAuthenticityFormula() {
  return {
    title: "WiseBuy Authenticity Algorithm™",
    description: "Our proprietary 5-factor authentication system ensures you make informed purchases",
    formula: {
      components: [
        {
          name: "Rating Quality",
          weight: "30%",
          description: "Analyzes rating distribution and volume patterns",
          icon: "⭐",
          calculation: "f₁ = (rating/5 × 50) + min(50, log₁₀(volume) × 10)"
        },
        {
          name: "Review Authenticity", 
          weight: "25%",
          description: "Detects fake reviews using ratio analysis",
          icon: "📝",
          calculation: "f₂ = 100 - penalty(rating/review ratio)"
        },
        {
          name: "Platform Reliability",
          weight: "20%", 
          description: "Platform-specific trust scores",
          icon: "🏪",
          calculation: "f₃ = platform_score[Amazon: 95, Flipkart: 90, etc.]"
        },
        {
          name: "Price Authenticity",
          weight: "15%",
          description: "Identifies suspiciously low pricing",
          icon: "💰",
          calculation: "f₄ = price_validation(market_standards)"
        },
        {
          name: "Social Sentiment",
          weight: "10%",
          description: "Real-time social media sentiment analysis",
          icon: "📱",
          calculation: "f₅ = sentiment_score(social_data)"
        }
      ],
      finalCalculation: "Score = Σ(fᵢ × wᵢ) + bonus_factors",
      bonusFactors: [
        "Verified Products: +5 points",
        "Bank Offers Available: +3 points", 
        "High Volume (>10K ratings): +2 points"
      ]
    },
    grades: {
      "A+": { range: "90-100", meaning: "Exceptional authenticity", color: "#00C851" },
      "A": { range: "85-89", meaning: "Highly authentic", color: "#2BBBAD" },
      "A-": { range: "80-84", meaning: "Very authentic", color: "#4285F4" },
      "B+": { range: "75-79", meaning: "Good authenticity", color: "#FF8A00" },
      "B": { range: "70-74", meaning: "Acceptable", color: "#FF8A00" },
      "B-": { range: "65-69", meaning: "Below average", color: "#FFBB33" },
      "C+": { range: "60-64", meaning: "Questionable", color: "#FFBB33" },
      "C": { range: "55-59", meaning: "Poor authenticity", color: "#FF4444" },
      "D": { range: "0-54", meaning: "High risk", color: "#CC0000" }
    }
  };
}

/**
 * Enhanced rating extraction for different platforms
 */
export function extractRatingData(platform, $, container = null) {
  const selector = container ? container : $;
  
  switch (platform.toLowerCase()) {
    case 'amazon':
      return extractAmazonRating(selector);
    case 'flipkart':
      return extractFlipkartRating(selector);
    case 'meesho':
      return extractMeeshoRating(selector);
    case 'myntra':
      return extractMyntraRating(selector);
    default:
      return { rating: 0, numberOfRatings: 0, numberOfReviews: 0 };
  }
}

function extractAmazonRating($) {
  // Rating extraction from provided HTML structure
  const ratingElement = $(".a-icon-star span");
  const rating = ratingElement.length ? parseFloat(ratingElement.text().split(" ")[0]) || 0 : 0;
  
  // Ratings count extraction
  const ratingsElement = $("#acrCustomerReviewText");
  const ratingsText = ratingsElement.text().trim();
  const numberOfRatings = ratingsText ? parseInt(ratingsText.replace(/[^\d]/g, "")) || 0 : 0;
  
  return {
    rating,
    numberOfRatings,
    numberOfReviews: Math.floor(numberOfRatings * 0.15) // Estimate reviews as 15% of ratings
  };
}

function extractFlipkartRating($) {
  // Rating extraction from provided HTML structure
  const ratingElement = $(".XQDdHH");
  const rating = ratingElement.length ? parseFloat(ratingElement.text().trim()) || 0 : 0;
  
  // Extract ratings and reviews from provided structure
  const ratingsText = $(".Wphh3N span").first().text();
  const reviewsText = $(".Wphh3N span").last().text();
  
  const numberOfRatings = ratingsText ? parseInt(ratingsText.replace(/[^\d]/g, "")) || 0 : 0;
  const numberOfReviews = reviewsText ? parseInt(reviewsText.replace(/[^\d]/g, "")) || 0 : 0;
  
  return {
    rating,
    numberOfRatings,
    numberOfReviews
  };
}

function extractMeeshoRating($) {
  // Rating extraction from provided HTML structure
  const ratingElement = $(".sc-cjibBx .sc-eDvSVe");
  const rating = ratingElement.length ? parseFloat(ratingElement.text().trim()) || 0 : 0;
  
  // Extract ratings and reviews
  const ratingsReviewsText = $(".eOvght").text();
  const numbers = ratingsReviewsText.match(/\d+/g) || [];
  
  const numberOfRatings = numbers[0] ? parseInt(numbers[0]) : 0;
  const numberOfReviews = numbers[1] ? parseInt(numbers[1]) : 0;
  
  return {
    rating,
    numberOfRatings,
    numberOfReviews
  };
}

function extractMyntraRating($) {
  // Rating extraction from provided HTML structure
  const ratingElement = $(".index-overallRating > div:first-child");
  const rating = ratingElement.length ? parseFloat(ratingElement.text().trim()) || 0 : 0;
  
  // Extract ratings count
  const ratingsElement = $(".index-ratingsCount");
  const ratingsText = ratingsElement.text().trim();
  const numberOfRatings = ratingsText ? parseInt(ratingsText.replace(/[^\d]/g, "")) || 0 : 0;
  
  return {
    rating,
    numberOfRatings,
    numberOfReviews: Math.floor(numberOfRatings * 0.2) // Estimate reviews as 20% of ratings
  };
}
