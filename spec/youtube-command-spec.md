# YouTube Research Command Specification

## Overview
A custom slash command that analyzes a YouTube channel's recent performance and provides actionable insights for content creators.

## Command Syntax
```
/youtube @channelname
/youtube https://youtube.com/@channelname
/youtube [channel_url]
```

## Functionality

### Data Collection
- Fetch **20 most recent videos** from the specified channel
- Extract metadata for each video:
  - Title
  - View count
  - Duration
  - Upload date
  - YouTube URL
  - Likes (if available)

### Analysis & Output
- Sort videos by view count (descending)
- Display **top 10 performing videos**
- Generate insights based on:
  - View count patterns
  - Duration trends
  - Title characteristics
  - Upload timing
- Suggest next video ideas based on successful patterns

### Output File
- Generate `youtube-research.md` in project root
- Overwrite existing file if present
- Include timestamp and channel information

## Implementation Approach

### Technology: yt-dlp
Use `yt-dlp` command-line tool to fetch data without API keys:

```bash
yt-dlp --dump-json --flat-playlist --playlist-end 20 "https://youtube.com/@channelname"
```

**Why yt-dlp:**
- No API key required
- Provides view counts, duration, and all needed metadata
- Handles @channel format natively
- Actively maintained

### Data Processing Flow
1. Parse user input to extract channel identifier
2. Execute yt-dlp command to fetch 20 recent videos
3. Parse JSON output for each video
4. Sort by view count (descending)
5. Select top 10 videos
6. Analyze patterns in top performers
7. Generate insights and suggestions
8. Write formatted markdown to file

## Output Format

### File: `youtube-research.md`

```markdown
# YouTube Channel Research: @ChannelName

**Generated:** January 19, 2025 at 2:30 PM
**Channel:** https://youtube.com/@channelname
**Analysis:** Top 10 of 20 most recent videos

---

## 🔑 Key Insights

### Performance Patterns
- **Top performer:** Videos about [topic] average 2.3x more views than other content
- **Optimal duration:** Videos between 8-12 minutes perform best (avg. 156K views vs 89K for longer videos)
- **Title patterns:** Titles starting with "How to" or including numbers get 40% more engagement
- **Upload timing:** Videos posted on [day] consistently outperform other days

### Audience Preferences
- Tutorial/educational content: 65% of top videos
- Beginner-friendly topics get 2x views compared to advanced topics
- Videos with specific outcomes in title perform better

---

## 💡 Your Next Video

Based on what's working, consider these video ideas:

1. **"How to [Specific Task] in 10 Minutes - Complete Beginner's Guide"**
   - Why: Combines proven title format (How to + time frame + beginner-friendly)
   - Suggested length: 8-12 minutes

2. **"5 [Topic] Mistakes Everyone Makes (And How to Fix Them)"**
   - Why: List format + problem-solving angle resonates with your audience
   - Suggested length: 10-15 minutes

3. **"[Popular Topic] Tutorial - From Zero to [Result]"**
   - Why: Journey-based titles with clear outcomes are your top performers
   - Suggested length: 12-18 minutes

---

## 📊 Top 10 Videos by Views

### 1. How to Build a REST API with Node.js - Complete Tutorial
- **Views:** 342,567
- **Duration:** 12:34
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 2. 10 JavaScript Tips Every Developer Should Know
- **Views:** 298,421
- **Duration:** 9:45
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 3. React Hooks Explained - useState and useEffect
- **Views:** 256,789
- **Duration:** 15:22
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 4. Building a Todo App with Next.js 14
- **Views:** 234,156
- **Duration:** 18:30
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 5. Git Tutorial for Beginners - Learn Git in 20 Minutes
- **Views:** 198,543
- **Duration:** 19:48
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 6. CSS Flexbox vs Grid - Which Should You Use?
- **Views:** 187,234
- **Duration:** 11:15
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 7. TypeScript Basics Every JavaScript Developer Needs
- **Views:** 176,890
- **Duration:** 14:02
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 8. Async/Await vs Promises - JavaScript Tutorial
- **Views:** 165,432
- **Duration:** 10:28
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 9. Docker Tutorial - Containerize Your Node.js App
- **Views:** 154,678
- **Duration:** 16:55
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

### 10. MongoDB Crash Course for Beginners
- **Views:** 143,210
- **Duration:** 13:40
- **Link:** https://youtube.com/watch?v=dQw4w9WgXcQ

---

## 📈 Quick Stats
- **Total views (top 10):** 2,157,920
- **Average views:** 215,792
- **Average duration:** 14:14
- **Most common duration range:** 10-15 minutes (60% of top 10)
```

## Insights Generation Logic

### Key Insights Section
Analyze and identify:

1. **Content Type Patterns**
   - Categorize videos (tutorial, review, comparison, etc.)
   - Calculate average views per category
   - Identify top-performing category

2. **Duration Analysis**
   - Group videos by duration ranges (0-5, 5-10, 10-15, 15-20, 20+ minutes)
   - Calculate average views per duration range
   - Identify optimal duration sweet spot

3. **Title Pattern Analysis**
   - Identify common words/phrases in top performers
   - Note title structure patterns (question, how-to, list, etc.)
   - Flag successful hooks (numbers, power words, specificity)

4. **Timing Patterns** (if upload dates show patterns)
   - Identify best-performing day of week
   - Note any timing correlations

### Your Next Video Section
Generate 3 specific, actionable video ideas by:
- Combining proven title formats
- Using topics adjacent to top performers
- Suggesting optimal duration based on data
- Explaining why each idea would work

## Error Handling

### Invalid Channel
```
Error: Could not find YouTube channel "@invalidname"
Please check the channel name and try again.
```

### yt-dlp Not Installed
```
Error: yt-dlp is required but not installed.

Install with:
  - macOS: brew install yt-dlp
  - Linux: pip install yt-dlp
  - Windows: pip install yt-dlp

Then try again.
```

### Network/Fetch Errors
```
Error: Failed to fetch channel data.
Please check your internet connection and try again.
```

### Insufficient Data
```
Warning: Channel has fewer than 20 videos.
Analyzing all X available videos...
```

## Technical Requirements

### Dependencies
- `yt-dlp` (system binary)
- Node.js child_process for command execution
- Markdown file writing capabilities

### Performance
- Target execution time: < 30 seconds for 20 videos
- Progress indication for user during fetch

### File Location
- Output: `youtube-research.md` in project root
- Overwrite without confirmation if file exists

## Future Enhancements
- Support for comparing multiple channels
- Historical tracking (save multiple reports)
- Export to JSON/CSV formats
- Integration with YouTube Data API as optional alternative
- Thumbnail analysis
- Comment sentiment analysis
