// utils/redis.js
import Redis from "ioredis";

const redis = new Redis(); // connects to localhost:6379 by default

redis.on("connect", () => {
  console.log("🔗 Redis connected");
});

redis.on("error", (err) => {
  console.error("❌ Redis connection error:", err);
});

export default redis;
