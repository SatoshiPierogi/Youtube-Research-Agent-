---
description: Analyze a YouTube channel's recent videos and generate insights
---

Execute the YouTube channel research script to fetch and analyze channel data.

**Channel:** {{placeholder="@channelname or URL"}}

**Instructions:**
1. Run the youtube-research.js script with the provided channel identifier
2. The script will fetch 20 recent videos using yt-dlp
3. Generate youtube-research.md with top 10 videos, insights, and suggestions
4. Display the output file location when complete

Execute: `node scripts/youtube-research.js "{{placeholder}}"`
