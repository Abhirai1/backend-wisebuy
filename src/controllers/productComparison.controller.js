import { compareProducts } from "../services/productComparisonService.js";

/**
 * Handle product comparison requests
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
export const compareProductsController = async (req, res) => {
  try {
    const { product1, product2 } = req.query;

    // Validate input
    if (!product1 || !product2) {
      return res.status(400).json({
        error: "Both product1 and product2 query parameters are required",
        example: "/api/v1/products/compare?product1=iPhone 15&product2=Samsung Galaxy S24"
      });
    }

    if (product1.trim() === product2.trim()) {
      return res.status(400).json({
        error: "Cannot compare a product with itself",
        message: "Please provide two different products to compare"
      });
    }

    console.log(`🔍 [COMPARISON-CTRL] Request: "${product1}" vs "${product2}"`);

    // Perform comparison
    const comparisonResult = await compareProducts(product1.trim(), product2.trim());

    console.log(`✅ [COMPARISON-CTRL] Comparison completed successfully`);

    res.status(200).json({
      success: true,
      comparison: comparisonResult
    });

  } catch (error) {
    console.error(`❌ [COMPARISON-CTRL] Error: ${error.message}`);
    
    res.status(500).json({
      success: false,
      error: "Internal server error during product comparison",
      message: error.message
    });
  }
};

/**
 * Get dummy comparison data for testing
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
export const getDummyComparison = async (req, res) => {
  try {
    console.log("📊 [COMPARISON-CTRL] Providing dummy comparison data for testing");

    const dummyComparison = {
      success: true,
      comparison: {
        product1: {
          product: "iPhone 15 Pro",
          originalQuery: "iPhone 15 Pro",
          variants: [
            {
              variant_name: "128GB",
              colors: [
                {
                  color: "Natural Titanium",
                  images: ["https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/iphone-15-pro-natural-titanium-select?wid=470&hei=556&fmt=png-alpha&.v=1693009278145"],
                  platforms: {
                    amazon: {
                      price: "134900",
                      available: true,
                      rating: 4.5,
                      sentiment: 89,
                      bankOffers: ["5% cashback on Amazon Pay ICICI Bank Credit Card"]
                    },
                    flipkart: {
                      price: "134900",
                      available: true,
                      rating: 4.4,
                      sentiment: 87,
                      bankOffers: ["No cost EMI available"]
                    }
                  }
                }
              ]
            }
          ],
          geminiData: {
            corrected_name: "iPhone 15 Pro",
            category: "Mobile Phones",
            available_on: { amazon: true, flipkart: true, meesho: false, myntra: false }
          },
          youtubeInsights: {
            rating: 4.6,
            summary: "Excellent camera quality and performance, but battery life could be better",
            positive: ["Amazing camera", "Fast performance", "Premium build quality"],
            negative: ["Expensive", "Battery life", "No major upgrades from previous gen"]
          }
        },
        product2: {
          product: "Samsung Galaxy S24 Ultra",
          originalQuery: "Samsung Galaxy S24 Ultra",
          variants: [
            {
              variant_name: "256GB",
              colors: [
                {
                  color: "Titanium Black",
                  images: ["https://images.samsung.com/in/smartphones/galaxy-s24-ultra/images/galaxy-s24-ultra-highlights-color-titanium-black.jpg"],
                  platforms: {
                    amazon: {
                      price: "129999",
                      available: true,
                      rating: 4.3,
                      sentiment: 85,
                      bankOffers: ["₹10,000 instant discount on HDFC Bank Credit Cards"]
                    },
                    flipkart: {
                      price: "129999",
                      available: true,
                      rating: 4.4,
                      sentiment: 88,
                      bankOffers: ["Exchange offer up to ₹50,000"]
                    }
                  }
                }
              ]
            }
          ],
          geminiData: {
            corrected_name: "Samsung Galaxy S24 Ultra",
            category: "Mobile Phones",
            available_on: { amazon: true, flipkart: true, meesho: false, myntra: false }
          },
          youtubeInsights: {
            rating: 4.4,
            summary: "Excellent S Pen functionality and display, great for productivity",
            positive: ["S Pen functionality", "Beautiful display", "Good battery life"],
            negative: ["Expensive", "Heavy weight", "Camera processing issues"]
          }
        },
        comparison: {
          price: {
            product1Price: 134900,
            product2Price: 129999,
            difference: 4901,
            percentageDifference: "3.8",
            winner: "product2",
            savings: 4901
          },
          features: {
            product1Features: { variants: 1, colors: 1, platforms: 2 },
            product2Features: { variants: 1, colors: 1, platforms: 2 },
            winner: { variants: "tie", colors: "tie", platforms: "tie" }
          },
          platforms: {
            product1Platforms: ["amazon", "flipkart"],
            product2Platforms: ["amazon", "flipkart"],
            commonPlatforms: ["amazon", "flipkart"],
            winner: "tie"
          },
          sentiment: {
            product1Sentiment: 4.6,
            product2Sentiment: 4.4,
            difference: 0.2,
            winner: "product1"
          },
          winner: {
            product1Score: 2.5,
            product2Score: 3.0,
            winner: "product2",
            margin: 0.5
          },
          summary: "Samsung Galaxy S24 Ultra emerges as the better choice with a 0.5 point advantage over iPhone 15 Pro based on price, features, availability, and user sentiment."
        },
        timestamp: new Date().toISOString()
      }
    };

    res.status(200).json(dummyComparison);

  } catch (error) {
    console.error("❌ Error providing dummy comparison:", error.message);
    res.status(500).json({
      success: false,
      error: "Failed to provide dummy comparison data"
    });
  }
};
