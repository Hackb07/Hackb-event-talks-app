# BigQuery Release Notes Dashboard

A modern, responsive, and aesthetically premium web application built with **Python Flask** and **Vanilla HTML/CSS/JS** to track, search, filter, and share Google Cloud BigQuery release updates.

The application fetches release notes directly from the official Google Cloud RSS/Atom feed, parses them, separates multi-update daily releases into granular cards, and lets you customize and tweet specific updates instantly.

---

## Features

- ⚡ **Real-time Syncing & Manual Refresh**: Pulls live updates from the official Google Cloud BigQuery release notes feed. Features a refresh button with visual spin states.
- 🧩 **Granular Update Splitting**: Automatically parses single-day releases containing multiple points (e.g. Features, Issues, Deprecations) using `BeautifulSoup` and lists them as separate, independent cards.
- 🔍 **Instant Client-side Search & Filtering**: Match updates by date, keywords, or release types (`Feature`, `Issue`, `Deprecated`, etc.) instantly.
- 🐦 **Customizable X/Twitter Sharing**: Click "Tweet" on any card to open a custom, character-limited modal where you can edit the preview snippet and post it to X (Twitter) using Web Intents.
- 🎨 **Premium Glassmorphic Design**: Clean UI with custom purple/indigo glow effects, smooth micro-interactions, responsive sizing, and skeletons for loading feedback.

---

## File Structure

```text
bq-release-notes/
├── app.py                # Python Flask server (feed fetcher, parser & api endpoints)
├── templates/
│   └── index.html        # HTML layout, filters, search toolbar & tweet modal
├── static/
│   ├── style.css         # Custom styling (glassmorphism theme, animations)
│   └── script.js         # Frontend states, interactive searches & modal composer
├── .gitignore            # Git ignore pattern rules
└── README.md             # Project documentation
```

---

## Installation & Setup

### 1. Prerequisites
Make sure you have **Python 3.7+** and **pip** installed on your system.

### 2. Clone and Install Dependencies
Navigate to the directory and install the required Python packages (`Flask`, `requests`, and `beautifulsoup4`):

```bash
pip install Flask requests beautifulsoup4
```

### 3. Launch the Application
Run the Flask server:

```bash
python app.py
```

The server will initialize locally. You can access the application in your web browser:
- **Local URL**: [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## How It Works

1. **Feed Fetching**: The Flask server requests the raw XML feed from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
2. **BeautifulSoup Parsing**: Since Google bundles multiple releases under a single day entry, the parser breaks them apart by searching for `<h3>` tags (e.g., `<h3>Feature</h3>`, `<h3>Issue</h3>`), grouping the sibling paragraphs (`<p>`, `<ul>`) together to build discrete, granular release cards.
3. **Sharing**: The JavaScript composer computes the remaining space within the 280-character limit, injects the Google Cloud release reference link, and formats it cleanly for X/Twitter intents.
