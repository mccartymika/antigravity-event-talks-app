from flask import Flask, jsonify, render_template, request
import requests
import feedparser
from bs4 import BeautifulSoup
import json
import os
import hashlib
from datetime import datetime

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_FILE = "cache.json"

def get_hash(text):
    return hashlib.md5(text.encode('utf-8')).hexdigest()

def fetch_and_parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
    except Exception as e:
        print(f"Error fetching feed: {e}")
        # If fetch fails, try to load from cache
        if os.path.exists(CACHE_FILE):
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                return json.load(f), True  # Return cached data and a flag indicating it is cached
        raise e

    feed = feedparser.parse(response.content)
    updates = []

    for entry in feed.entries:
        date_str = entry.get('title', 'Unknown Date')
        updated_str = entry.get('updated', '')
        link = entry.get('link', 'https://cloud.google.com/bigquery/docs/release-notes')
        
        # Get html content
        html_content = ""
        if entry.get('content'):
            html_content = entry.get('content')[0].value
        elif entry.get('summary'):
            html_content = entry.get('summary')
            
        if not html_content.strip():
            continue

        soup = BeautifulSoup(html_content, 'html.parser')
        h3_elements = soup.find_all('h3')

        if not h3_elements:
            # If no <h3> tags, treat the whole content as a single update
            text_content = soup.get_text().strip()
            unique_str = f"{date_str}-{text_content[:50]}"
            updates.append({
                "id": get_hash(unique_str),
                "date": date_str,
                "updated": updated_str,
                "link": link,
                "type": "Update",
                "html": str(soup),
                "text": text_content
            })
        else:
            # Process each h3 and its following siblings
            for h3 in h3_elements:
                update_type = h3.get_text().strip()
                
                # Collect all siblings until the next h3
                sibling_html = []
                sibling = h3.next_sibling
                while sibling and sibling.name != 'h3':
                    sibling_html.append(str(sibling))
                    sibling = sibling.next_sibling
                
                content_html = "".join(sibling_html).strip()
                content_soup = BeautifulSoup(content_html, 'html.parser')
                text_content = content_soup.get_text().strip()
                
                if not text_content:
                    continue

                unique_str = f"{date_str}-{update_type}-{text_content[:50]}"
                updates.append({
                    "id": get_hash(unique_str),
                    "date": date_str,
                    "updated": updated_str,
                    "link": link,
                    "type": update_type,
                    "html": content_html,
                    "text": text_content
                })

    # Save to cache file
    try:
        with open(CACHE_FILE, 'w', encoding='utf-8') as f:
            json.dump(updates, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"Error saving to cache: {e}")

    return updates, False

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/wealth')
def wealth():
    return render_template('wealth.html')

@app.route('/api/updates')
def api_updates():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if not force_refresh and os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                cached_data = json.load(f)
                return jsonify({
                    "success": True,
                    "source": "cache",
                    "updates": cached_data
                })
        except Exception as e:
            print(f"Error reading cache: {e}")
            # fall back to fetching if cache is corrupted

    try:
        updates, was_cached = fetch_and_parse_feed()
        return jsonify({
            "success": True,
            "source": "cache" if was_cached else "live",
            "updates": updates
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
