import { google } from "googleapis";
import { fetchVideoTranscript } from "./youtubeTranscriptService.js";
import { analyzeTranscript } from "./transcriptAnalysisService.js";
import { getCuratedChannels } from "../constants/topChannels.js";

// init YouTube client
const youtube = google.youtube("v3");

// Helper function to fix YouTube thumbnail URLs
function fixYouTubeThumbnailUrl(url) {
  if (!url) return null;
  
  // Replace yt3.ggpht.com with yt3.googleusercontent.com
  let fixedUrl = url.replace('yt3.ggpht.com', 'yt3.googleusercontent.com');
  
  // Replace large size parameters with s120 for better loading
  fixedUrl = fixedUrl.replace(/s\d+/g, 's120');
  
  return fixedUrl;
}

// Helper: map Gemini category to our top channels category
function mapGeminiCategoryToChannelCategory(geminiCategory) {
  if (!geminiCategory) return null;
  
  const category = geminiCategory.toLowerCase();
  
  // Direct mappings
  if (category === "smartphones") return "smartphones";
  if (category === "laptops") return "laptops";
  if (category === "smartwatch" || category === "smartwatches") return "smartwatch";
  if (category === "televisions" || category === "tv" || category === "smart tv") return "televisions";
  if (category === "cameras") return "cameras";
  
  // Pattern-based mappings
  if (category.includes("earbuds") || category.includes("tws") || category.includes("wireless earphones")) return "earbuds";
  if (category.includes("headphones") || category.includes("headsets")) return "headphones";
  if (category.includes("appliance") || category.includes("home appliance")) return "appliances";
  if (category.includes("phone") || category.includes("mobile")) return "smartphones";
  if (category.includes("laptop") || category.includes("notebook")) return "laptops";
  if (category.includes("watch")) return "smartwatch";
  if (category.includes("tv") || category.includes("television")) return "televisions";
  if (category.includes("camera")) return "cameras";
  
  return null;
}

// Fallback: map query to probable category keywords (kept for backward compatibility)
function guessCategory(query) {
  const q = (query || "").toLowerCase();
  if (/laptop|notebook|macbook|thinkpad|xps|legion|vivobook|ideapad/.test(q)) return "laptops";
  if (/phone|smartphone|iphone|galaxy|pixel|oneplus|redmi|realme|vivo|oppo|xiaomi|nothing/.test(q)) return "smartphones";
  if (/earbud|earphone|tws|airpod|buds|in-?ear/.test(q)) return "earbuds";
  if (/headphone|headset|over[- ]?ear|on[- ]?ear/.test(q)) return "headphones";
  if (/watch|smartwatch|fitbit|galaxy watch|apple watch/.test(q)) return "smartwatch";
  if (/tv|television|oled|qled|uhd|4k/.test(q)) return "televisions";
  if (/camera|dslr|mirrorless|sony a\d|canon r|lumix/.test(q)) return "cameras";
  if (/fridge|air conditioner|ac|washing machine|microwave|appliance/.test(q)) return "appliances";
  return null;
}

// Search for specific product videos from curated YouTubers
export async function searchVideosForProduct(query, geminiMetadata = null) {
  // Use Gemini category first, fallback to query-based guessing
  let category = null;
  if (geminiMetadata?.category) {
    category = mapGeminiCategoryToChannelCategory(geminiMetadata.category);
  }
  if (!category) {
    category = guessCategory(query);
  }
  
  const curatedChannels = getCuratedChannels(category);
  const currentYear = new Date().getFullYear();

  console.log(`🎯 Searching for "${query}" videos from ${curatedChannels.length} curated ${category || 'unknown'} YouTubers`);
  console.log(`📺 Target YouTubers: ${curatedChannels.join(', ') || 'none'}`);

  const results = [];

  // Strategy 1: Search for product-specific videos from each curated YouTuber
  if (curatedChannels.length > 0) {
    for (const youtuber of curatedChannels.slice(0, 5)) { // Limit to top 5 YouTubers
      try {
        console.log(`🔍 Searching "${query}" videos from ${youtuber}...`);
        
        // Search specifically for this product + this YouTuber
        const channelSpecificSearch = await youtube.search.list({
          key: process.env.YOUTUBE_API_KEY,
          q: `${query} ${youtuber} review`,
          maxResults: 15,
          part: "snippet",
          type: "video",
          order: "relevance",
          publishedAfter: `${currentYear - 2}-01-01T00:00:00Z`, // Videos from last 2 years
          videoDuration: "medium", // 4-20 minutes, excludes shorts (< 4 min)
        });

        const items = channelSpecificSearch?.data?.items || [];


        // Filter videos that are actually from this YouTuber and match the product
        const youtuberVideos = items.filter(item => {
          const channelTitle = item?.snippet?.channelTitle || '';
          const videoTitle = item?.snippet?.title?.toLowerCase() || '';
          const productKeywords = query.toLowerCase().split(' ');
          
          // Check if video is from the target YouTuber
          const isFromYoutuber = channelTitle.toLowerCase().includes(youtuber.toLowerCase()) ||
                                youtuber.toLowerCase().includes(channelTitle.toLowerCase());
          
          // Check if video title contains product keywords
          const hasProductKeywords = productKeywords.some(keyword => 
            videoTitle.includes(keyword.toLowerCase())
          );
          
          // Exclude obvious shorts keywords
          const isNotShort = !videoTitle.includes('#shorts') && 
                           !videoTitle.includes('short') && 
                           !videoTitle.includes('quick') &&
                           !videoTitle.includes('60 seconds') &&
                           !videoTitle.includes('1 minute');
          
          return isFromYoutuber && hasProductKeywords && isNotShort;
        });

        if (youtuberVideos.length > 0) {
          // Get video details to check duration
          const videoIds = youtuberVideos.slice(0, 5).map(v => v.id.videoId);
          const videoDetails = await youtube.videos.list({
            key: process.env.YOUTUBE_API_KEY,
            id: videoIds.join(','),
            part: 'contentDetails,statistics',
          });

          // Filter for longer videos (at least 4 minutes)
          const longVideos = youtuberVideos.filter((video, index) => {
            const details = videoDetails?.data?.items?.[index];
            if (!details) return true; // Include if we can't get duration
            
            const duration = details.contentDetails?.duration || '';
            // Parse ISO 8601 duration (PT4M30S = 4 minutes 30 seconds)
            const minutes = parseInt(duration.match(/(\d+)M/)?.[1] || '0');
            const seconds = parseInt(duration.match(/(\d+)S/)?.[1] || '0');
            const totalMinutes = minutes + seconds / 60;
            
            return totalMinutes >= 4; // At least 4 minutes
          });

          if (longVideos.length > 0) {
            // Pick the most relevant long video
            const bestVideo = longVideos[0];
            results.push(bestVideo);
            console.log(`✅ Found long-form video from ${youtuber}: ${bestVideo.snippet.title.substring(0, 50)}...`);
          } else {
            console.log(`⚠️ No long-form ${query} videos found from ${youtuber}`);
          }
        } else {
          console.log(`⚠️ No ${query} videos found from ${youtuber}`);
        }
        
        // Stop when we have 5 videos
        if (results.length >= 5) break;
        
      } catch (error) {
        console.warn(`⚠️ Failed to search videos from ${youtuber}:`, error.message);
      }
    }
  }

  // Strategy 2: Fallback to general search if we don't have enough videos
  if (results.length < 3) {
    console.log(`🔄 Fallback: Need more videos, doing general search for long-form content...`);
    try {
      const generalSearch = await youtube.search.list({
        key: process.env.YOUTUBE_API_KEY,
        q: `${query} review ${currentYear}`,
        maxResults: 20,
        part: "snippet",
        type: "video",
        order: "viewCount",
        videoDuration: "medium", // 4-20 minutes, excludes shorts
      });

      const items = generalSearch?.data?.items || [];
      const existingIds = new Set(results.map(r => r?.id?.videoId).filter(Boolean));
      
      // Filter for quality review content
      const qualityVideos = items.filter(item => {
        const title = item?.snippet?.title?.toLowerCase() || '';
        const description = item?.snippet?.description?.toLowerCase() || '';
        
        // Must contain review-related keywords
        const hasReviewKeywords = title.includes('review') || 
                                 title.includes('unboxing') || 
                                 title.includes('hands on') ||
                                 title.includes('first look') ||
                                 description.includes('review');
        
        // Exclude shorts and quick videos
        const isNotShort = !title.includes('#shorts') && 
                          !title.includes('short') && 
                          !title.includes('quick') &&
                          !title.includes('60 seconds') &&
                          !title.includes('1 minute') &&
                          !title.includes('30 seconds');
        
        return hasReviewKeywords && isNotShort && !existingIds.has(item?.id?.videoId);
      });

      // Get video details to verify duration
      if (qualityVideos.length > 0) {
        const videoIds = qualityVideos.slice(0, 10).map(v => v.id.videoId);
        const videoDetails = await youtube.videos.list({
          key: process.env.YOUTUBE_API_KEY,
          id: videoIds.join(','),
          part: 'contentDetails',
        });

        const longVideos = qualityVideos.filter((video, index) => {
          const details = videoDetails?.data?.items?.[index];
          if (!details) return true;
          
          const duration = details.contentDetails?.duration || '';
          const minutes = parseInt(duration.match(/(\d+)M/)?.[1] || '0');
          const seconds = parseInt(duration.match(/(\d+)S/)?.[1] || '0');
          const totalMinutes = minutes + seconds / 60;
          
          return totalMinutes >= 4; // At least 4 minutes
        });

        for (const item of longVideos) {
          results.push(item);
          if (results.length >= 5) break;
        }
      }
      
      console.log(`🔄 Added ${results.length - existingIds.size} long-form fallback videos`);
    } catch (error) {
      console.warn("⚠️ General search fallback failed:", error.message);
    }
  }

  // Ensure unique videos and limit to 5
  const seen = new Set();
  const unique = [];
  for (const item of results) {
    const id = item?.id?.videoId;
    if (id && !seen.has(id)) {
      seen.add(id);
      unique.push(item);
    }
    if (unique.length >= 5) break;
  }

  console.log(`🎬 Final result: ${unique.length} videos selected for analysis`);

  return unique.map((item) => ({
    videoId: item.id.videoId,
    videoTitle: item.snippet.title,
    videoUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    channelName: item.snippet.channelTitle,
    channelId: item.snippet.channelId,
    channelLogoUrl: null,
  }));
}

// Fetch channel logos for a set of channel IDs
async function enrichWithChannelLogos(videos) {
  const uniqueChannelIds = Array.from(new Set(videos.map(v => v.channelId).filter(Boolean)));
  if (!uniqueChannelIds.length) return videos;
  
  try {
    console.log(`🖼️ Fetching logos for ${uniqueChannelIds.length} channels: ${uniqueChannelIds.join(', ')}`);
    const res = await youtube.channels.list({
      key: process.env.YOUTUBE_API_KEY,
      id: uniqueChannelIds.join(','),
      part: 'snippet',
      maxResults: uniqueChannelIds.length,
    });
    
    const logoMap = new Map();
    const channelItems = res?.data?.items || [];
    console.log(`📡 Received ${channelItems.length} channel responses from YouTube API`);
    
    channelItems.forEach(channel => {
      const thumbnails = channel.snippet?.thumbnails;
      if (thumbnails) {
        // Try different thumbnail sizes in order of preference
        const rawLogoUrl = thumbnails.high?.url || 
                          thumbnails.medium?.url || 
                          thumbnails.default?.url ||
                          thumbnails.maxres?.url;
        
        if (rawLogoUrl) {
          // Fix the YouTube thumbnail URL
          const logoUrl = fixYouTubeThumbnailUrl(rawLogoUrl);
          logoMap.set(channel.id, logoUrl);
          console.log(`✅ Logo found for channel ${channel.snippet?.title}: ${logoUrl.substring(0, 50)}...`);
        } else {
          console.warn(`⚠️ No valid logo URL found for channel ${channel.snippet?.title}`);
        }
      } else {
        console.warn(`⚠️ No thumbnails available for channel ${channel.id}`);
      }
    });
    
    console.log(`✅ Successfully mapped ${logoMap.size}/${uniqueChannelIds.length} channel logos`);
    
    // Update videos with channel logos
    const updatedVideos = videos.map(video => {
      const logoUrl = logoMap.get(video.channelId);
      if (logoUrl) {
        console.log(`🔗 Assigning logo to ${video.channelName}: ${logoUrl}`);
      } else {
        console.warn(`❌ No logo found for channel ${video.channelName} (ID: ${video.channelId})`);
      }
      
      return {
        ...video,
        channelLogoUrl: logoUrl || null
      };
    });
    
    return updatedVideos;
  } catch (error) {
    console.error('❌ Channel logo fetch failed:', error.message);
    console.error('Full error:', error);
    return videos;
  }
}

// Expose transcript getter
export async function getTranscript(videoId) {
  return fetchVideoTranscript(videoId);
}

// Main orchestrator: generate insights per video using transcripts
export async function generateVideoInsights(query, geminiMetadata = null) {
  let videos = await searchVideosForProduct(query, geminiMetadata);
  videos = await enrichWithChannelLogos(videos);
  
  if (!videos.length) {
    console.warn("⚠️ No YouTube videos found for query:", query);
    return [];
  }

  console.log(`🎬 Processing ${videos.length} videos for insights`);
  const insights = [];
  
  for (const video of videos) {
    try {
      console.log(`🎬 Processing video: ${video.videoTitle}`);
      console.log(`📺 Channel: ${video.channelName} (ID: ${video.channelId})`);
      console.log(`🖼️ Logo URL: ${video.channelLogoUrl || 'None'}`);
      
      const transcript = await fetchVideoTranscript(video.videoId);
      if (!transcript) {
        console.log(`⏭️ Skipping video ${video.videoId} - no transcript available`);
        continue;
      }
      
      const analysis = await analyzeTranscript(transcript);
      insights.push({
        videoTitle: video.videoTitle,
        videoUrl: video.videoUrl,
        channelName: video.channelName,
        channelLogoUrl: video.channelLogoUrl,
        summary: analysis.summary,
        positives: analysis.positives,
        negatives: analysis.negatives,
      });
      
      console.log(`✅ Processed video: ${video.videoTitle.substring(0, 50)}...`);
    } catch (error) {
      console.warn(`⚠️ Skipping video ${video.videoId} due to error:`, error.message);
    }
  }

  console.log(`🎯 Successfully generated insights for ${insights.length} videos`);
  return insights;
}

// Backward-compatible name used elsewhere
export const analyzeYoutubeReviews = generateVideoInsights;

