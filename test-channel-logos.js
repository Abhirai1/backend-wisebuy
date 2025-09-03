import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

const youtube = google.youtube("v3");

async function testChannelLogos() {
  console.log("🧪 Testing YouTube channel logo fetching...\n");

  try {
    // Test with some known channel IDs
    const testChannelIds = [
      "UCOhHO2ICt0ti9KAh-QHvttQ", // Technical Guruji
      "UCRUeb2to4Ey2Jeu7W7E0pag", // Geekyranjit
      "UCQO3JUGk6FpWz3oGJ0Osk7Q", // MKBHD
    ];

    console.log(`🔍 Testing logo fetch for channels: ${testChannelIds.join(', ')}`);

    const res = await youtube.channels.list({
      key: process.env.YOUTUBE_API_KEY,
      id: testChannelIds.join(','),
      part: 'snippet',
      maxResults: testChannelIds.length,
    });

    const channels = res?.data?.items || [];
    console.log(`📡 Received ${channels.length} channel responses\n`);

    channels.forEach(channel => {
      console.log(`📺 Channel: ${channel.snippet?.title}`);
      console.log(`🆔 ID: ${channel.id}`);
      
      const thumbnails = channel.snippet?.thumbnails;
      if (thumbnails) {
        console.log(`🖼️ Available thumbnail sizes:`);
        Object.keys(thumbnails).forEach(size => {
          console.log(`   ${size}: ${thumbnails[size].url}`);
        });
        
        const bestLogo = thumbnails.high?.url || 
                        thumbnails.medium?.url || 
                        thumbnails.default?.url ||
                        thumbnails.maxres?.url;
        
        console.log(`✅ Best logo URL: ${bestLogo}`);
      } else {
        console.log(`❌ No thumbnails found`);
      }
      console.log('---\n');
    });

    // Test URL accessibility
    console.log("🌐 Testing URL accessibility...");
    for (const channel of channels) {
      const logoUrl = channel.snippet?.thumbnails?.high?.url;
      if (logoUrl) {
        try {
          const response = await fetch(logoUrl);
          console.log(`${response.ok ? '✅' : '❌'} ${channel.snippet?.title}: ${response.status} ${response.statusText}`);
        } catch (error) {
          console.log(`❌ ${channel.snippet?.title}: ${error.message}`);
        }
      }
    }

  } catch (error) {
    console.error("❌ Test failed:", error.message);
    console.error("Full error:", error);
  }
}

// Run the test
testChannelLogos();
