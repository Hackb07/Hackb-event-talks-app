import os
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache to be polite to the feed server but still support manual refreshes
_cached_notes = None

def fetch_and_parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
    except Exception as e:
        return {"error": f"Failed to fetch release notes: {str(e)}"}
    
    try:
        root = ET.fromstring(response.content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        
        # Parse entry elements
        for entry in root.findall('atom:entry', ns):
            title_el = entry.find('atom:title', ns)
            updated_el = entry.find('atom:updated', ns)
            content_el = entry.find('atom:content', ns)
            
            date_str = title_el.text if title_el is not None else "Unknown Date"
            updated_val = updated_el.text if updated_el is not None else ""
            html_content = content_el.text if content_el is not None else ""
            
            soup = BeautifulSoup(html_content, 'html.parser')
            
            current_type = None
            current_html_parts = []
            current_text_parts = []
            
            # Helper to commit parsed release note block
            def add_block(t_type, h_parts, text_parts):
                if t_type and (h_parts or text_parts):
                    # Clean text representation for tweets
                    raw_text = " ".join(text_parts).strip()
                    # Clean multiple spaces/newlines
                    raw_text = " ".join(raw_text.split())
                    entries.append({
                        'date': date_str,
                        'updated': updated_val,
                        'type': t_type,
                        'htmlContent': "".join(h_parts).strip(),
                        'textContent': raw_text
                    })

            for child in soup.contents:
                if child.name == 'h3':
                    add_block(current_type, current_html_parts, current_text_parts)
                    current_type = child.get_text().strip()
                    current_html_parts = []
                    current_text_parts = []
                elif child.name is not None:
                    current_html_parts.append(str(child))
                    current_text_parts.append(child.get_text())
            
            # Flush final block
            add_block(current_type, current_html_parts, current_text_parts)
            
        return {"entries": entries}
    except Exception as e:
        return {"error": f"Failed to parse feed data: {str(e)}"}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes', methods=['GET'])
def get_notes():
    global _cached_notes
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if _cached_notes is None or force_refresh:
        res = fetch_and_parse_feed()
        if "error" in res:
            # If fetch failed but we have cache, return cache with a status code
            if _cached_notes is not None:
                return jsonify({**_cached_notes, "warning": res["error"]})
            return jsonify(res), 500
        _cached_notes = res
        
    return jsonify(_cached_notes)

if __name__ == '__main__':
    # Use environment port or default to 5000
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
