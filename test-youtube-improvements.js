import { generateVideoInsights, searchVideosForProduct } from "./src/services/youtubeService.js";
import { getGeminiProductMetadata } from "./src/services/getGeminiProductMetadata.js";
import { getCuratedChannels } from "./src/constants/topChannels.js";
import dotenv from "dotenv";

dotenv.config();

async function testYouTubeImprovements() {
  console.log("🧪 Testing YouTube improvements with targeted search...\n");

  try {
    // Test with OnePlus Nord CE 5 (smartphones category)
    const testQuery = "OnePlus Nord CE 5";
    console.log(`🔍 Testing query: "${testQuery}"`);

    // Test 1: Get Gemini metadata
    console.log("\n1️⃣ Getting Gemini metadata...");
    const geminiData = await getGeminiProductMetadata(testQuery);
    console.log(`📊 Category: ${geminiData.category}`);
    
    // Get curated channels for this category
    const curatedChannels = getCuratedChannels(geminiData.category?.toLowerCase());
    console.log(`📺 Curated YouTubers for ${geminiData.category}: ${curatedChannels.slice(0, 5).join(', ')}`);

    // Test 2: Search for specific videos from each YouTuber
    console.log("\n2️⃣ Testing targeted video search...");
    const videos = await searchVideosForProduct(testQuery, geminiData);
    
    console.log(`\n🎬 Found ${videos.length} targeted videos:`);
    videos.forEach((video, index) => {
      console.log(`\n${index + 1}. ${video.videoTitle}`);
      console.log(`   🎯 Channel: ${video.channelName}`);
      console.log(`   🆔 Video ID: ${video.videoId}`);
      console.log(`   🔗 URL: ${video.videoUrl}`);
    });

    // Test 3: Full insights generation (with transcript analysis)
    console.log("\n3️⃣ Testing full insights generation...");
    const insights = await generateVideoInsights(testQuery, geminiData);
    
    console.log(`\n✨ Generated insights for ${insights.length} videos:`);
    insights.forEach((insight, index) => {
      console.log(`\n${index + 1}. ${insight.videoTitle.substring(0, 60)}...`);
      console.log(`   📺 Channel: ${insight.channelName}`);
      console.log(`   🖼️ Logo: ${insight.channelLogoUrl ? "✅" : "❌"}`);
      console.log(`   📝 Summary: ${insight.summary?.substring(0, 100)}...`);
      console.log(`   👍 Positives: ${insight.positives?.length || 0} points`);
      console.log(`   👎 Negatives: ${insight.negatives?.length || 0} points`);
    });

    // Test 4: Test with different product category
    console.log("\n4️⃣ Testing with laptop category...");
    const laptopQuery = "MacBook Air M3";
    const laptopGemini = await getGeminiProductMetadata(laptopQuery);
    const laptopVideos = await searchVideosForProduct(laptopQuery, laptopGemini);
    
    console.log(`\n� Laptop search results (${laptopGemini.category}):`);
    laptopVideos.forEach((video, index) => {
      console.log(`${index + 1}. ${video.channelName}: ${video.videoTitle.substring(0, 50)}...`);
    });

    console.log("\n✅ All tests completed successfully!");

  } catch (error) {
    console.error("❌ Test failed:", error.message);
    console.error(error.stack);
  }
}

// Run the test
testYouTubeImprovements();
