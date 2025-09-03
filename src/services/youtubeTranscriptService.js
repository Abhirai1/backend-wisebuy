import { YoutubeTranscript } from 'youtube-transcript';
import axios from 'axios';
import * as cheerio from 'cheerio';

/**
 * Fetch YouTube video transcript
 * @param {string} videoId - YouTube video ID
 * @returns {Promise<string>} Transcript text or empty string if not available
 */
export async function fetchVideoTranscript(videoId) {
  try {
    console.log(`🔍 Fetching transcript for video: ${videoId}`);
    
    // First try official captions via library
    try {
      const transcript = await YoutubeTranscript.fetchTranscript(videoId);
      if (transcript && transcript.length > 0) {
        const transcriptText = transcript
          .map(item => item.text)
          .join(' ')
          .replace(/\[.*?\]/g, '') // Remove bracketed noise like [Music]
          .replace(/\s+/g, ' ')
          .trim();
        console.log(`✅ Captions fetched via API for video: ${videoId} (${transcriptText.length} chars)`);
        return transcriptText;
      }
      console.log(`ℹ️ No official captions; falling back to scraping for video: ${videoId}`);
    } catch (e) {
      console.log(`ℹ️ Caption API failed for ${videoId}: ${e.message}. Falling back to scraping.`);
    }

    // Fallback: scrape third-party transcript page
    const url = `https://youtubetotranscript.com/transcript?v=${encodeURIComponent(videoId)}`;
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Cache-Control': 'no-cache'
    };
    const resp = await axios.get(url, { headers, timeout: 15000 });
    const html = resp.data || '';
    const $ = cheerio.load(html);
    const container = $('#transcript-main');
    if (!container || container.length === 0) {
      console.log(`⚠️ Transcript container not found on page for ${videoId}`);
      return "";
    }
    // Extract text; handle potential nested tags
    const text = container.text().replace(/\s+/g, ' ').replace(/\[.*?\]/g, '').trim();
    if (!text) {
      console.log(`⚠️ Empty transcript text extracted for ${videoId}`);
      return "";
    }
    console.log(`✅ Successfully scraped transcript for video: ${videoId} (${text.length} chars)`);
    return text;
    
  } catch (error) {
    console.warn(`⚠️ Could not fetch transcript for video ${videoId}: ${error.message}`);
    return "";
  }
}
