# Enhanced Sentiment Analysis System

## 📊 Overview

This enhanced sentiment analysis system calculates accurate product sentiment scores based on:

1. **Rating Distribution Analysis** (40-45% weight)
2. **Review Content Analysis** (30-35% weight) 
3. **Review Volume Confidence** (15% weight)
4. **Temporal Factors** (10% weight)

## 🎯 Key Features

### 1. **Comprehensive Data Extraction**

#### Amazon Rating Distribution
```javascript
// Extracts from product pages:
{
  avgRating: 4.2,
  totalReviews: 51,
  distribution: {
    5: 63,  // 63% of reviews are 5-star
    4: 21,  // 21% are 4-star
    3: 5,   // 5% are 3-star
    2: 3,   // 3% are 2-star
    1: 8    // 8% are 1-star
  }
}
```

#### Flipkart Rating Distribution
```javascript
// Extracts from product pages:
{
  avgRating: 4.2,
  totalReviews: 227,
  totalRatings: 2714,
  distribution: {
    5: 58,  // Based on actual counts
    4: 21,
    3: 7,
    2: 3,
    1: 11
  }
}
```

### 2. **Review Content Analysis**

#### Sentiment Keywords
```javascript
const SENTIMENT_KEYWORDS = {
  positive: [
    'excellent', 'amazing', 'great', 'good', 'best', 'awesome',
    'fantastic', 'wonderful', 'perfect', 'love', 'satisfied',
    'happy', 'recommend', 'worth', 'quality', 'fast', 'reliable'
  ],
  negative: [
    'bad', 'worst', 'terrible', 'awful', 'hate', 'disappointed',
    'poor', 'useless', 'defective', 'broken', 'waste', 'regret',
    'slow', 'expensive', 'cheap quality', 'fake', 'fraud'
  ],
  neutral: [
    'okay', 'fine', 'average', 'decent', 'acceptable', 'normal',
    'standard', 'typical', 'reasonable', 'moderate', 'fair'
  ]
};
```

#### Review Analysis Process
1. **Extract Reviews**: Get top 50 reviews from product pages
2. **Keyword Matching**: Count positive, negative, neutral keywords
3. **Length Weighting**: Longer reviews get more weight (up to 2x)
4. **Sentiment Scoring**: Calculate percentage breakdown

### 3. **Platform-Specific Weightings**

#### Amazon Weights
```javascript
{
  ratingDistribution: 0.4,  // 40% - Star distribution
  reviewContent: 0.35,      // 35% - Review text analysis  
  totalReviews: 0.15,       // 15% - Review volume factor
  recentReviews: 0.10       // 10% - Temporal weighting
}
```

#### Flipkart Weights
```javascript
{
  ratingDistribution: 0.45, // 45% - Higher weight (more reliable)
  reviewContent: 0.30,      // 30% - Slightly less detailed reviews
  totalReviews: 0.15,       // 15% - Same volume consideration
  recentReviews: 0.10       // 10% - Same temporal factor
}
```

### 4. **Confidence Scoring**

Volume-based confidence levels:
- **1000+ reviews**: 100% confidence
- **500-999 reviews**: 90% confidence  
- **100-499 reviews**: 80% confidence
- **50-99 reviews**: 70% confidence
- **10-49 reviews**: 60% confidence
- **<10 reviews**: 50% confidence

## 🔧 Implementation

### Quick Sentiment (for Search Results)
```javascript
import { calculateQuickSentiment } from './services/sentimentAnalysisService.js';

// Fast calculation for product listings
const sentiment = calculateQuickSentiment(4.5, 1250);
console.log(sentiment.overall); // 87%
console.log(sentiment.confidence); // 0.9
```

### Comprehensive Sentiment (for Product Pages)
```javascript
import { calculateComprehensiveSentiment } from './services/sentimentAnalysisService.js';

// Detailed analysis for individual products
const sentiment = await calculateComprehensiveSentiment(page, 'amazon');
console.log(sentiment.overall); // 84%
console.log(sentiment.confidence); // 0.85
console.log(sentiment.components.reviewBreakdown); // {positive: 65, negative: 20, neutral: 15}
```

## 📈 Sentiment Score Calculation

### Formula
```
Final Sentiment = (
  Distribution Sentiment × 0.4 +
  Review Content Sentiment × 0.35 +
  Volume-Weighted Distribution × 0.15 +
  Temporal-Weighted Reviews × 0.10
) × Confidence Factor
```

### Distribution Sentiment
```javascript
// Convert 5-star distribution to 0-100 scale
const weightedScore = (
  distribution[5] * 5 +
  distribution[4] * 4 +
  distribution[3] * 3 +
  distribution[2] * 2 +
  distribution[1] * 1
) / 100;

const sentiment = ((weightedScore - 1) / 4) * 100;
```

### Review Content Sentiment
```javascript
// Analyze keyword sentiment in reviews
const positiveScore = countPositiveKeywords(reviews);
const negativeScore = countNegativeKeywords(reviews);
const neutralScore = countNeutralKeywords(reviews);

const sentiment = 50 + (positiveScore - negativeScore) * 0.5;
```

## 🎨 Usage in Scrapers

### Updated Amazon Scraper
```javascript
// For search results (quick)
const quickSentiment = calculateQuickSentiment(rating, numberOfRatings);
product.sentiment = quickSentiment.overall;
product.sentimentConfidence = quickSentiment.confidence;

// For detailed product pages (comprehensive)
const sentimentData = await calculateComprehensiveSentiment(page, 'amazon', product);
product.sentiment = sentimentData.overall;
product.sentimentConfidence = sentimentData.confidence;
product.sentimentBreakdown = sentimentData.components;
```

### Updated Flipkart Scraper  
```javascript
// Quick sentiment calculation
const sentimentData = calculateQuickSentiment(rating, numberOfRatings);
product.sentiment = sentimentData.overall;
product.sentimentConfidence = sentimentData.confidence;
```

## 📊 Expected Results

### High-Quality Products (4.5+ rating, 1000+ reviews)
- **Sentiment**: 85-95%
- **Confidence**: 90-100%
- **Typical breakdown**: 70% positive, 20% neutral, 10% negative

### Average Products (3.5-4.0 rating, 100+ reviews)
- **Sentiment**: 60-75%
- **Confidence**: 70-80%  
- **Typical breakdown**: 50% positive, 30% neutral, 20% negative

### Poor Products (2.0-3.0 rating, any reviews)
- **Sentiment**: 30-50%
- **Confidence**: 60-80%
- **Typical breakdown**: 30% positive, 25% neutral, 45% negative

### New Products (<50 reviews)
- **Sentiment**: Based on available data
- **Confidence**: 50-60%
- **Note**: Lower confidence due to limited data

## 🧪 Testing

### Run Sentiment Tests
```bash
cd Backend
node test-sentiment-analysis.js
```

### Manual Testing
```javascript
// Test different scenarios
const testCases = [
  { rating: 4.7, reviews: 2500 }, // Premium product
  { rating: 3.5, reviews: 450 },  // Average product  
  { rating: 4.2, reviews: 8 },    // New product
  { rating: 2.3, reviews: 180 }   // Poor product
];

testCases.forEach(test => {
  const sentiment = calculateQuickSentiment(test.rating, test.reviews);
  console.log(`Rating: ${test.rating}, Reviews: ${test.reviews}`);
  console.log(`Sentiment: ${sentiment.overall}%`);
});
```

## 🔍 DOM Elements Used

### Amazon Reviews
```html
<!-- Individual review -->
<div data-hook="review-body" class="review-text">
  <span>Product review content here...</span>
</div>

<!-- Rating distribution -->
<div class="_cr-ratings-histogram_style_ratings-histogram-desktop__2txK-">
  <!-- 5-star breakdown percentages -->
</div>
```

### Flipkart Reviews
```html
<!-- Individual review -->
<div class="ZmyHeo">
  <div>Review content here...</div>
</div>

<!-- Rating distribution -->
<div class="lpANVI">
  <li class="fQ-FC1">
    <div class="BArk-j">1594</div> <!-- 5-star count -->
  </li>
  <!-- More star counts... -->
</div>
```

## 🎯 Benefits

1. **Accuracy**: Multi-factor analysis provides more reliable sentiment
2. **Platform Adaptation**: Different weights for Amazon vs Flipkart
3. **Confidence Scoring**: Know how reliable the sentiment is
4. **Scalability**: Quick sentiment for listings, detailed for products
5. **Fallback Handling**: Graceful degradation when data unavailable

## 🔧 Customization

### Adjust Platform Weights
```javascript
const customWeights = {
  amazon: {
    ratingDistribution: 0.5,  // Increase rating weight
    reviewContent: 0.3,       // Decrease review weight
    totalReviews: 0.15,
    recentReviews: 0.05
  }
};
```

### Add Custom Keywords
```javascript
SENTIMENT_KEYWORDS.positive.push('brilliant', 'outstanding');
SENTIMENT_KEYWORDS.negative.push('overpriced', 'disappointing');
```

This enhanced sentiment analysis system provides accurate, reliable sentiment scores that reflect real customer opinions and help users make informed purchasing decisions.
