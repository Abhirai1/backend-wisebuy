// Comprehensive dummy data for testing product comparison functionality
export const DUMMY_PRODUCTS = {
  smartphones: {
    product1: {
      product: "iPhone 15",
      geminiData: {
        category: "Smartphone",
        brand: "Apple",
        corrected_name: "iPhone 15",
        available_on: { amazon: true, flipkart: true, myntra: false, meesho: false }
      },
      youtubeInsights: [
        {
          videoTitle: "iPhone 15 Complete Review - Worth the Upgrade?",
          videoUrl: "https://www.youtube.com/watch?v=example1",
          channelName: "Technical Guruji",
          channelLogoUrl: "https://yt3.ggpht.com/ytc/APkrFKZ4-example1",
          summary: "Comprehensive review of iPhone 15 highlighting the new USB-C port, improved cameras, and Dynamic Island features. Great overall package but expensive.",
          positives: [
            "Excellent camera quality with 48MP main sensor",
            "Great performance with A16 Bionic chip", 
            "Premium build quality and design",
            "USB-C finally adopted",
            "Improved battery life"
          ],
          negatives: [
            "Expensive pricing especially for Pro models",
            "Battery life could be better for heavy users",
            "Limited zoom capabilities compared to competitors"
          ]
        },
        {
          videoTitle: "iPhone 15 vs iPhone 14 - Major Differences!",
          videoUrl: "https://www.youtube.com/watch?v=example2",
          channelName: "MKBHD",
          channelLogoUrl: "https://yt3.ggpht.com/ytc/APkrFKZ4-example2",
          summary: "Detailed comparison between iPhone 15 and iPhone 14, focusing on the new features and whether it's worth upgrading.",
          positives: [
            "Dynamic Island is genuinely useful",
            "Camera improvements are noticeable",
            "Better thermal management"
          ],
          negatives: [
            "Price increase from previous generation",
            "No major design changes",
            "Storage still starts at 128GB"
          ]
        }
      ],
      variants: [
        {
          variant_name: "128GB",
          colors: [
            {
              color: "Blue",
              images: ["https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=400&h=400&fit=crop"],
              platforms: {
                amazon: {
                  available: true,
                  price: "79900",
                  rating: 4.4,
                  sentiment: 88,
                  url: "https://amazon.in/iphone-15"
                },
                flipkart: {
                  available: true,
                  price: "78999",
                  rating: 4.3,
                  sentiment: 85,
                  url: "https://flipkart.com/iphone-15"
                }
              }
            }
          ]
        }
      ]
    },
    product2: {
      product: "Samsung Galaxy S24",
      geminiData: {
        category: "Smartphone",
        brand: "Samsung",
        corrected_name: "Samsung Galaxy S24",
        available_on: { amazon: true, flipkart: true, myntra: false, meesho: false }
      },
      youtubeInsights: [
        {
          videoTitle: "Galaxy S24 Review - Samsung's AI Revolution!",
          videoUrl: "https://www.youtube.com/watch?v=example3",
          channelName: "Mrwhosetheboss",
          channelLogoUrl: "https://yt3.ggpht.com/ytc/APkrFKZ4-example3",
          summary: "In-depth review of Samsung Galaxy S24 focusing on the new AI features, camera improvements, and overall performance. Great display and features.",
          positives: [
            "Brilliant Dynamic AMOLED display",
            "AI features are genuinely useful",
            "Good camera performance in all conditions",
            "Fast charging and wireless charging",
            "Great multitasking capabilities"
          ],
          negatives: [
            "Heating issues during intensive gaming",
            "OneUI can feel heavy compared to stock Android",
            "Battery optimization needs improvement"
          ]
        },
        {
          videoTitle: "Samsung Galaxy S24 Camera Test - AI Magic!",
          videoUrl: "https://www.youtube.com/watch?v=example4",
          channelName: "TechBurner",
          channelLogoUrl: "https://yt3.ggpht.com/ytc/APkrFKZ4-example4",
          summary: "Detailed camera testing of Galaxy S24 with various scenarios and AI photography features. Impressive results in most conditions.",
          positives: [
            "AI photography features work well",
            "Night mode improvements",
            "Video stabilization is excellent"
          ],
          negatives: [
            "Some AI features require internet connection",
            "Processing can be slow sometimes",
            "Portrait mode edge detection needs work"
          ]
        }
      ],
      variants: [
        {
          variant_name: "128GB",
          colors: [
            {
              color: "Phantom Black",
              images: ["https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&h=400&fit=crop"],
              platforms: {
                amazon: {
                  available: true,
                  price: "74999",
                  rating: 4.2,
                  sentiment: 82,
                  url: "https://amazon.in/galaxy-s24"
                },
                flipkart: {
                  available: true,
                  price: "73999",
                  rating: 4.1,
                  sentiment: 80,
                  url: "https://flipkart.com/galaxy-s24"
                }
              }
            }
          ]
        }
      ]
    }
  },
  laptops: {
    product1: {
      product: "MacBook Air M3",
      geminiData: {
        category: "Laptop",
        brand: "Apple",
        corrected_name: "MacBook Air M3",
        available_on: { amazon: true, flipkart: true, myntra: false, meesho: false }
      },
      youtubeInsights: [
        {
          videoTitle: "MacBook Air M3 Review - The Perfect Laptop?",
          videoUrl: "https://www.youtube.com/watch?v=macbook1",
          channelName: "MKBHD",
          channelLogoUrl: "https://yt3.ggpht.com/ytc/APkrFKZ4-macbook1",
          summary: "Comprehensive review of MacBook Air M3 showcasing the performance improvements, battery life, and design refinements. Excellent for most users.",
          positives: [
            "Exceptional performance with M3 chip",
            "Outstanding battery life up to 18 hours",
            "Silent operation with no fans",
            "Brilliant Retina display",
            "Premium build quality"
          ],
          negatives: [
            "Limited port selection",
            "Expensive storage upgrades",
            "Only supports one external display"
          ]
        },
        {
          videoTitle: "MacBook Air M3 vs M2 - Worth the Upgrade?",
          videoUrl: "https://www.youtube.com/watch?v=macbook2",
          channelName: "Dave Lee",
          channelLogoUrl: "https://yt3.ggpht.com/ytc/APkrFKZ4-macbook2",
          summary: "Detailed comparison between M3 and M2 MacBook Air models, analyzing performance gains and value proposition.",
          positives: [
            "Noticeable performance improvements in GPU",
            "Better efficiency and thermal management",
            "Fast SSD storage performance"
          ],
          negatives: [
            "No touchscreen option",
            "Price increase from M2 model",
            "RAM upgrades are expensive"
          ]
        }
      ],
      variants: [
        {
          variant_name: "256GB",
          colors: [
            {
              color: "Space Gray",
              images: ["https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=400&h=400&fit=crop"],
              platforms: {
                amazon: {
                  available: true,
                  price: "134900",
                  rating: 4.5,
                  sentiment: 90,
                  url: "https://amazon.in/macbook-air-m3"
                },
                flipkart: {
                  available: true,
                  price: "133999",
                  rating: 4.4,
                  sentiment: 88,
                  url: "https://flipkart.com/macbook-air-m3"
                }
              }
            }
          ]
        }
      ]
    },
    product2: {
      product: "Dell XPS 13",
      geminiData: {
        category: "Laptop",
        brand: "Dell",
        corrected_name: "Dell XPS 13",
        available_on: { amazon: true, flipkart: true, myntra: false, meesho: false }
      },
      youtubeInsights: [
        {
          videoTitle: "Dell XPS 13 Full Review - Best Windows Ultrabook 2024?",
          videoUrl: "https://youtube.com/watch?v=zQeWQ3_coP0",
          channelName: "Unbox Therapy",
          channelLogoUrl: "https://yt3.ggpht.com/a/AATXAJxdujGjYJP-OJ6QSvJGzwJzKSi9vvE3kJvg6aX7",
          summary: "Dell XPS 13 continues to be a strong Windows ultrabook choice with excellent build quality and performance. The new design improvements make it even more appealing.",
          positives: [
            "Excellent build quality and design",
            "Great keyboard and trackpad",
            "Sharp 4K display option",
            "Good performance with Intel processors",
            "Compact and portable design",
            "Strong Windows ecosystem integration"
          ],
          negatives: [
            "Limited port selection",
            "Can get warm under load",
            "Battery life could be better",
            "Higher-end models are expensive"
          ]
        }
      ],
      variants: [
        {
          variant_name: "512GB",
          colors: [
            {
              color: "Platinum Silver",
              images: ["https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop"],
              platforms: {
                amazon: {
                  available: true,
                  price: "119999",
                  rating: 4.3,
                  sentiment: 85,
                  url: "https://amazon.in/dell-xps-13"
                },
                flipkart: {
                  available: true,
                  price: "118999",
                  rating: 4.2,
                  sentiment: 83,
                  url: "https://flipkart.com/dell-xps-13"
                }
              }
            }
          ]
        }
      ]
    }
  },
  headphones: {
    product1: {
      product: "Sony WH-1000XM5",
      geminiData: {
        category: "Headphones",
        brand: "Sony",
        corrected_name: "Sony WH-1000XM5",
        available_on: { amazon: true, flipkart: true, myntra: false, meesho: false }
      },
      youtubeInsights: [
        {
          videoTitle: "Sony WH-1000XM5 Review - BEST Noise Cancelling Headphones?",
          videoUrl: "https://youtube.com/watch?v=jPo_jgF8Poo",
          channelName: "Peter McKinnon",
          channelLogoUrl: "https://yt3.ggpht.com/a/AATXAJz2CK8HJ9sC7QfNQK7xL_YnB3wEjrGwJ3kH1l8g",
          summary: "Sony WH-1000XM5 delivers industry-leading noise cancellation and audio quality. The new design and improved comfort make them excellent for long listening sessions.",
          positives: [
            "Best-in-class noise cancellation",
          "Excellent audio quality",
          "Comfortable for long use",
          "Great battery life up to 30 hours",
          "Smart features and app integration",
          "Quick charge functionality"
        ],
        negatives: [
          "Not foldable unlike previous models",
          "Touch controls can be sensitive",
          "Expensive compared to competitors",
          "Case is bulky"
        ]
      }
    ],
      variants: [
        {
          variant_name: "Standard",
          colors: [
            {
              color: "Black",
              images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop"],
              platforms: {
                amazon: {
                  available: true,
                  price: "34990",
                  rating: 4.6,
                  sentiment: 92,
                  url: "https://amazon.in/sony-wh1000xm5"
                },
                flipkart: {
                  available: true,
                  price: "33999",
                  rating: 4.5,
                  sentiment: 90,
                  url: "https://flipkart.com/sony-wh1000xm5"
                }
              }
            }
          ]
        }
      ]
    },
    product2: {
      product: "Bose QuietComfort 45",
      geminiData: {
        category: "Headphones",
        brand: "Bose",
        corrected_name: "Bose QuietComfort 45",
        available_on: { amazon: true, flipkart: true, myntra: false, meesho: false }
      },
      youtubeInsights: [
        {
          videoTitle: "Bose QuietComfort 45 Review - Still Worth It in 2024?",
          videoUrl: "https://youtube.com/watch?v=kM2QHJ4oPno",
          channelName: "MKBHD",
          channelLogoUrl: "https://yt3.ggpht.com/a/AATXAJwQoDQK-6dGjFi_aLDWEz8rMXKbV2kJtWqL2Y8A",
          summary: "Bose QuietComfort 45 offers excellent noise cancellation and comfort. Known for their balanced sound signature and reliable build quality.",
          positives: [
            "Excellent noise cancellation",
            "Very comfortable fit",
            "Balanced sound signature",
            "Reliable build quality",
            "Good battery life",
            "Easy-to-use controls"
          ],
          negatives: [
            "Audio quality not as detailed as competitors",
            "Limited customization options",
            "Expensive pricing",
            "App could be better"
          ]
        }
      ],
      variants: [
        {
          variant_name: "Standard",
          colors: [
            {
              color: "Black",
              images: ["https://images.unsplash.com/photo-1583394838901-1e90edbbb1d8?w=400&h=400&fit=crop"],
              platforms: {
                amazon: {
                  available: true,
                  price: "32999",
                  rating: 4.4,
                  sentiment: 87,
                  url: "https://amazon.in/bose-qc45"
                },
                flipkart: {
                  available: true,
                  price: "31999",
                  rating: 4.3,
                  sentiment: 85,
                  url: "https://flipkart.com/bose-qc45"
                }
              }
            }
          ]
        }
      ]
    }
  }
};

export function getDummyComparisonData(product1Name, product2Name) {
  // Simple matching logic for demo purposes
  const productCategories = Object.keys(DUMMY_PRODUCTS);
  
  // Try to find matching products based on keywords
  for (const category of productCategories) {
    const categoryProducts = DUMMY_PRODUCTS[category];
    
    // Check if both products can be found in this category
    const p1Match = findProductMatch(product1Name, categoryProducts);
    const p2Match = findProductMatch(product2Name, categoryProducts);
    
    if (p1Match && p2Match) {
      return {
        product1: categoryProducts[p1Match],
        product2: categoryProducts[p2Match]
      };
    }
  }
  
  // Default to smartphones if no match found
  return {
    product1: DUMMY_PRODUCTS.smartphones.product1,
    product2: DUMMY_PRODUCTS.smartphones.product2
  };
}

function findProductMatch(productName, categoryProducts) {
  const lowerName = productName.toLowerCase();
  
  // Check if product name contains keywords from any dummy product
  for (const [key, product] of Object.entries(categoryProducts)) {
    const productKeywords = product.product.toLowerCase().split(' ');
    if (productKeywords.some(keyword => lowerName.includes(keyword))) {
      return key;
    }
  }
  
  return null;
}
