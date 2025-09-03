// controllers/trending.controller.js
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  scrapeAmazon,
  scrapeFlipkart,
  scrapeMeesho,
  scrapeMyntra,
} from "../scraper/platformScrapers.js";
import { getGoogleFallbackImage } from "../utils/fallbackImage.js";

// import redis from "../utils/redis.js";
// const TRENDING_CACHE_KEY = "trending_products";
// const CACHE_EXPIRY_SECONDS = 3 * 60 * 60; // 3 hours

export const getTrendingProducts = asyncHandler(async (req, res) => {
  // 1. Check Redis cache
  // const cachedData = await redis.get(TRENDING_CACHE_KEY);
  // if (cachedData) {
  //   console.log("✅ Served from Redis cache");
  //   return res.status(200).json({
  //     success: true,
  //     message: "Trending products (from cache)",
  //     data: JSON.parse(cachedData),
  //   });
  // }

  console.log("♻️ Scraping platforms for trending products...");

  // 2. Scrape data
  const [amazon, flipkart, meesho, myntra] = await Promise.all([
    scrapeAmazon(),
    scrapeFlipkart(),
    scrapeMeesho(),
    scrapeMyntra(),
  ]);

  const allProducts = [...amazon, ...flipkart, ...meesho, ...myntra];
  const map = new Map();

  for (const product of allProducts) {
    const key = product.name.toLowerCase();

    if (!map.has(key)) {
      map.set(key, {
        id: key,
        name: product.name,
        image: product.image || null,
        rating: product.rating,
        description: "Top rated item from multiple platforms",
        prices: [],
        sentiment: product.sentiment,
        platforms: new Set(),
      });
    }

    const entry = map.get(key);

    // Avoid duplicate platforms
    if (!entry.platforms.has(product.platform)) {
      entry.prices.push({
        platform: product.platform,
        price: product.price,
        logo: product.logo,
      });
      entry.platforms.add(product.platform);
    }

    // Prioritize filling in image
    if (!entry.image && product.image) {
      entry.image = product.image;
    }
  }

  let final = Array.from(map.values());

  // 3. Handle missing images via Google fallback
  await Promise.all(
    final.map(async (item) => {
      if (!item.image) {
        item.image = await getGoogleFallbackImage(item.name);
      }
      delete item.platforms; // Clean internal field before sending
    })
  );

  // 4. Sort by number of platforms (multi-platform presence = higher relevance)
  final.sort((a, b) => b.prices.length - a.prices.length);

  // 5. Select top 12–15 well-formed entries
  final = final.filter(item => item.image).slice(0, 12);

  // 6. Optional: Cache in Redis
  // await redis.setex(TRENDING_CACHE_KEY, CACHE_EXPIRY_SECONDS, JSON.stringify(final));
  // console.log("💾 Fresh data cached in Redis");

  res.status(200).json({
    success: true,
    message: "Trending products scraped, merged & cleaned",
    data: final,
  });
});
