#!/usr/bin/env node

import { execSync } from 'child_process';
import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Utility functions
function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function formatNumber(num) {
  return num.toLocaleString('en-US');
}

function categorizeContent(title) {
  const lower = title.toLowerCase();

  if (lower.match(/how to|tutorial|guide|learn/)) return 'Tutorial';
  if (lower.match(/review|vs|comparison|versus/)) return 'Review/Comparison';
  if (lower.match(/\d+\s+(tips|ways|things|mistakes|reasons)/)) return 'List/Listicle';
  if (lower.match(/explained|what is|understanding/)) return 'Educational';
  if (lower.match(/project|build|create|making/)) return 'Project/Build';

  return 'Other';
}

function analyzeTitle(title) {
  const patterns = {
    hasNumber: /\d+/.test(title),
    hasHowTo: /how to/i.test(title),
    hasQuestion: /\?/.test(title),
    hasBeginner: /beginner|basics|intro|101|getting started/i.test(title),
    hasAdvanced: /advanced|expert|master|pro/i.test(title),
    hasTimeframe: /in \d+ (minutes|mins|hours|days)/i.test(title),
    startsWithNumber: /^\d+/.test(title),
    startsWithHowTo: /^how to/i.test(title)
  };

  return patterns;
}

function checkYtDlp() {
  try {
    execSync('which yt-dlp', { encoding: 'utf-8' });
    return true;
  } catch (error) {
    console.error('\n❌ Error: yt-dlp is required but not installed.\n');
    console.error('Install with:');
    console.error('  - macOS: brew install yt-dlp');
    console.error('  - Linux: pip install yt-dlp  or  sudo apt install yt-dlp');
    console.error('  - Windows: pip install yt-dlp\n');
    process.exit(1);
  }
}

function parseChannelInput(input) {
  // Handle various input formats
  if (input.startsWith('@')) {
    return `https://youtube.com/${input}`;
  }
  if (input.includes('youtube.com') || input.includes('youtu.be')) {
    return input;
  }
  // Assume it's a channel handle
  return `https://youtube.com/@${input}`;
}

function fetchChannelData(channelUrl) {
  console.log('🔍 Fetching channel data...');

  try {
    const output = execSync(
      `yt-dlp --dump-json --flat-playlist --playlist-end 20 "${channelUrl}" 2>/dev/null`,
      {
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024 // 10MB buffer
      }
    );

    // Parse each line as a separate JSON object
    const videos = output
      .trim()
      .split('\n')
      .filter(line => line.trim())
      .map(line => {
        try {
          return JSON.parse(line);
        } catch (e) {
          return null;
        }
      })
      .filter(v => v !== null);

    if (videos.length === 0) {
      console.error('\n❌ Error: Could not find channel or no videos available.\n');
      process.exit(1);
    }

    console.log(`✅ Found ${videos.length} videos`);
    return videos;

  } catch (error) {
    console.error('\n❌ Error: Failed to fetch channel data.');
    console.error('Please check the channel name and your internet connection.\n');
    console.error('Error details:', error.message);
    process.exit(1);
  }
}

function fetchDetailedVideoData(videoIds) {
  console.log('📊 Fetching detailed statistics...');

  const detailedVideos = [];

  for (const id of videoIds) {
    try {
      const output = execSync(
        `yt-dlp --dump-json --no-playlist "https://youtube.com/watch?v=${id}" 2>/dev/null`,
        {
          encoding: 'utf-8',
          maxBuffer: 10 * 1024 * 1024
        }
      );

      const videoData = JSON.parse(output.trim());
      detailedVideos.push(videoData);

    } catch (error) {
      console.warn(`⚠️  Could not fetch details for video ${id}`);
    }
  }

  return detailedVideos;
}

function analyzeVideos(videos) {
  console.log('🧠 Analyzing performance patterns...');

  // Sort by views
  const sortedVideos = [...videos].sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
  const top10 = sortedVideos.slice(0, 10);

  // Content type analysis
  const contentTypes = {};
  videos.forEach(v => {
    const type = categorizeContent(v.title);
    if (!contentTypes[type]) {
      contentTypes[type] = { count: 0, totalViews: 0 };
    }
    contentTypes[type].count++;
    contentTypes[type].totalViews += v.view_count || 0;
  });

  // Calculate average views per content type
  Object.keys(contentTypes).forEach(type => {
    contentTypes[type].avgViews = Math.round(contentTypes[type].totalViews / contentTypes[type].count);
  });

  // Duration analysis
  const durationBuckets = {
    '0-5 min': { videos: [], range: [0, 300] },
    '5-10 min': { videos: [], range: [300, 600] },
    '10-15 min': { videos: [], range: [600, 900] },
    '15-20 min': { videos: [], range: [900, 1200] },
    '20+ min': { videos: [], range: [1200, Infinity] }
  };

  videos.forEach(v => {
    const duration = v.duration || 0;
    for (const [bucket, data] of Object.entries(durationBuckets)) {
      if (duration >= data.range[0] && duration < data.range[1]) {
        data.videos.push(v);
        break;
      }
    }
  });

  // Calculate average views per duration bucket
  Object.keys(durationBuckets).forEach(bucket => {
    const vids = durationBuckets[bucket].videos;
    if (vids.length > 0) {
      const totalViews = vids.reduce((sum, v) => sum + (v.view_count || 0), 0);
      durationBuckets[bucket].avgViews = Math.round(totalViews / vids.length);
      durationBuckets[bucket].count = vids.length;
    } else {
      durationBuckets[bucket].avgViews = 0;
      durationBuckets[bucket].count = 0;
    }
  });

  // Title pattern analysis
  const titlePatterns = {
    hasNumber: 0,
    hasHowTo: 0,
    hasQuestion: 0,
    hasBeginner: 0,
    startsWithNumber: 0,
    startsWithHowTo: 0
  };

  const titleAnalysis = [];
  top10.forEach(v => {
    const analysis = analyzeTitle(v.title);
    titleAnalysis.push({ title: v.title, patterns: analysis, views: v.view_count });

    if (analysis.hasNumber) titlePatterns.hasNumber++;
    if (analysis.hasHowTo) titlePatterns.hasHowTo++;
    if (analysis.hasQuestion) titlePatterns.hasQuestion++;
    if (analysis.hasBeginner) titlePatterns.hasBeginner++;
    if (analysis.startsWithNumber) titlePatterns.startsWithNumber++;
    if (analysis.startsWithHowTo) titlePatterns.startsWithHowTo++;
  });

  return {
    top10,
    all: sortedVideos,
    contentTypes,
    durationBuckets,
    titlePatterns,
    titleAnalysis
  };
}

function generateInsights(analysis) {
  const insights = [];

  // Top content type
  const sortedContentTypes = Object.entries(analysis.contentTypes)
    .sort((a, b) => b[1].avgViews - a[1].avgViews);

  if (sortedContentTypes.length > 1) {
    const top = sortedContentTypes[0];
    const second = sortedContentTypes[1];
    const multiplier = (top[1].avgViews / second[1].avgViews).toFixed(1);

    insights.push(`**Top performer:** ${top[0]} content averages ${multiplier}x more views than ${second[0]} content (${formatNumber(top[1].avgViews)} vs ${formatNumber(second[1].avgViews)} views)`);
  }

  // Optimal duration
  const durationsWithData = Object.entries(analysis.durationBuckets)
    .filter(([_, data]) => data.count > 0)
    .sort((a, b) => b[1].avgViews - a[1].avgViews);

  if (durationsWithData.length > 1) {
    const best = durationsWithData[0];
    const worst = durationsWithData[durationsWithData.length - 1];

    insights.push(`**Optimal duration:** ${best[0]} videos perform best (avg. ${formatNumber(best[1].avgViews)} views vs ${formatNumber(worst[1].avgViews)} for ${worst[0]} videos)`);
  }

  // Title patterns
  const patterns = [];
  if (analysis.titlePatterns.startsWithHowTo >= 2) {
    patterns.push('"How to" at the start');
  }
  if (analysis.titlePatterns.startsWithNumber >= 2) {
    patterns.push('Numbers at the start');
  }
  if (analysis.titlePatterns.hasBeginner >= 2) {
    patterns.push('Beginner-friendly language');
  }

  if (patterns.length > 0) {
    insights.push(`**Title patterns:** ${patterns.join(', ')} appear in ${Math.round((patterns.length / analysis.top10.length) * 100)}% of top performers`);
  }

  // Audience preferences
  const preferences = [];
  const tutorialContent = analysis.contentTypes['Tutorial'];
  if (tutorialContent && tutorialContent.count >= 3) {
    const pct = Math.round((tutorialContent.count / analysis.all.length) * 100);
    preferences.push(`Tutorial/educational content: ${pct}% of top videos`);
  }

  if (analysis.titlePatterns.hasBeginner >= 3) {
    preferences.push('Beginner-friendly topics significantly outperform advanced content');
  }

  return { performancePatterns: insights, audiencePreferences: preferences };
}

function generateSuggestions(analysis) {
  const suggestions = [];

  // Find best performing content type
  const topContentType = Object.entries(analysis.contentTypes)
    .sort((a, b) => b[1].avgViews - a[1].avgViews)[0];

  // Find best duration range
  const bestDuration = Object.entries(analysis.durationBuckets)
    .filter(([_, data]) => data.count > 0)
    .sort((a, b) => b[1].avgViews - a[1].avgViews)[0];

  // Suggestion 1: Based on title patterns
  if (analysis.titlePatterns.startsWithHowTo >= 2) {
    suggestions.push({
      title: 'How to [Specific Task] in [X] Minutes - Complete Beginner\'s Guide',
      reason: 'Combines proven title format (How to + time frame + beginner-friendly)',
      length: bestDuration ? bestDuration[0] : '10-15 min'
    });
  } else {
    suggestions.push({
      title: `${topContentType[0]} - [Popular Topic] for Beginners`,
      reason: `${topContentType[0]} content is your top performer with ${formatNumber(topContentType[1].avgViews)} avg views`,
      length: bestDuration ? bestDuration[0] : '10-15 min'
    });
  }

  // Suggestion 2: List format
  if (analysis.titlePatterns.startsWithNumber >= 1) {
    suggestions.push({
      title: '5 [Topic] Mistakes Everyone Makes (And How to Fix Them)',
      reason: 'List format + problem-solving angle resonates with your audience',
      length: bestDuration ? bestDuration[0] : '10-15 min'
    });
  } else {
    suggestions.push({
      title: 'Top 10 [Topic] Tips That Actually Work',
      reason: 'List-based content with practical value performs consistently well',
      length: '8-12 min'
    });
  }

  // Suggestion 3: Journey/tutorial
  suggestions.push({
    title: '[Popular Topic] Tutorial - From Zero to [Result]',
    reason: 'Journey-based content with clear outcomes drives engagement',
    length: bestDuration ? bestDuration[0] : '12-18 min'
  });

  return suggestions;
}

function generateMarkdown(channelUrl, analysis, insights, suggestions) {
  const now = new Date();
  const timestamp = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // Extract channel name from first video's channel field
  const channelName = analysis.top10[0]?.channel || analysis.top10[0]?.uploader || 'Unknown Channel';

  let md = `# YouTube Channel Research: ${channelName}\n\n`;
  md += `**Generated:** ${timestamp}\n`;
  md += `**Channel:** ${channelUrl}\n`;
  md += `**Analysis:** Top 10 of ${analysis.all.length} most recent videos\n\n`;
  md += `---\n\n`;

  // Key Insights
  md += `## 🔑 Key Insights\n\n`;

  md += `### Performance Patterns\n`;
  insights.performancePatterns.forEach(insight => {
    md += `- ${insight}\n`;
  });

  if (insights.audiencePreferences.length > 0) {
    md += `\n### Audience Preferences\n`;
    insights.audiencePreferences.forEach(pref => {
      md += `- ${pref}\n`;
    });
  }

  md += `\n---\n\n`;

  // Your Next Video
  md += `## 💡 Your Next Video\n\n`;
  md += `Based on what's working, consider these video ideas:\n\n`;

  suggestions.forEach((suggestion, i) => {
    md += `${i + 1}. **"${suggestion.title}"**\n`;
    md += `   - Why: ${suggestion.reason}\n`;
    md += `   - Suggested length: ${suggestion.length}\n\n`;
  });

  md += `---\n\n`;

  // Top 10 Videos
  md += `## 📊 Top 10 Videos by Views\n\n`;

  analysis.top10.forEach((video, i) => {
    md += `### ${i + 1}. ${video.title}\n`;
    md += `- **Views:** ${formatNumber(video.view_count || 0)}\n`;
    md += `- **Duration:** ${formatDuration(video.duration || 0)}\n`;
    md += `- **Link:** https://youtube.com/watch?v=${video.id}\n\n`;
  });

  md += `---\n\n`;

  // Quick Stats
  md += `## 📈 Quick Stats\n`;

  const totalViews = analysis.top10.reduce((sum, v) => sum + (v.view_count || 0), 0);
  const avgViews = Math.round(totalViews / analysis.top10.length);
  const avgDuration = Math.round(
    analysis.top10.reduce((sum, v) => sum + (v.duration || 0), 0) / analysis.top10.length
  );

  md += `- **Total views (top 10):** ${formatNumber(totalViews)}\n`;
  md += `- **Average views:** ${formatNumber(avgViews)}\n`;
  md += `- **Average duration:** ${formatDuration(avgDuration)}\n`;

  // Most common duration range
  const durationsInTop10 = {};
  analysis.top10.forEach(v => {
    const duration = v.duration || 0;
    for (const [bucket, data] of Object.entries(analysis.durationBuckets)) {
      if (duration >= data.range[0] && duration < data.range[1]) {
        durationsInTop10[bucket] = (durationsInTop10[bucket] || 0) + 1;
        break;
      }
    }
  });

  const mostCommonDuration = Object.entries(durationsInTop10)
    .sort((a, b) => b[1] - a[1])[0];

  if (mostCommonDuration) {
    const pct = Math.round((mostCommonDuration[1] / 10) * 100);
    md += `- **Most common duration range:** ${mostCommonDuration[0]} (${pct}% of top 10)\n`;
  }

  return md;
}

// Main execution
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error('\n❌ Error: Please provide a channel name or URL\n');
    console.error('Usage: node scripts/youtube-research.js @channelname');
    console.error('       node scripts/youtube-research.js "https://youtube.com/@channelname"\n');
    process.exit(1);
  }

  const channelInput = args[0];

  console.log('\n🎬 YouTube Channel Research Tool\n');
  console.log('================================\n');

  // Check yt-dlp installation
  checkYtDlp();

  // Parse channel input
  const channelUrl = parseChannelInput(channelInput);
  console.log(`📺 Channel: ${channelUrl}\n`);

  // Fetch channel data
  const videos = fetchChannelData(channelUrl);

  // Fetch detailed data for all videos
  const videoIds = videos.map(v => v.id);
  const detailedVideos = fetchDetailedVideoData(videoIds);

  if (detailedVideos.length === 0) {
    console.error('\n❌ Error: Could not fetch detailed video data\n');
    process.exit(1);
  }

  console.log(`✅ Fetched details for ${detailedVideos.length} videos\n`);

  // Analyze videos
  const analysis = analyzeVideos(detailedVideos);

  // Generate insights
  const insights = generateInsights(analysis);

  // Generate suggestions
  const suggestions = generateSuggestions(analysis);

  // Generate markdown
  const markdown = generateMarkdown(channelUrl, analysis, insights, suggestions);

  // Write to file
  const outputPath = join(process.cwd(), 'youtube-research.md');
  writeFileSync(outputPath, markdown, 'utf-8');

  console.log('✨ Analysis complete!\n');
  console.log(`📄 Report saved to: youtube-research.md\n`);
  console.log(`📊 Top video: "${analysis.top10[0].title}"`);
  console.log(`   ${formatNumber(analysis.top10[0].view_count)} views\n`);
}

main().catch(error => {
  console.error('\n❌ Unexpected error:', error.message);
  process.exit(1);
});
