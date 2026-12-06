#!/usr/bin/env python3
import glob
import os
import re
import sys

import psycopg2
from bs4 import BeautifulSoup

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
FRONT = os.path.join(ROOT, "frontend")
CITY_SLUG_RE = re.compile(r"saveItem\s*\(\s*['\"]city['\"]\s*,\s*['\"]([^'\"]+)['\"]")


def soup_of(path):
    with open(path, encoding="utf-8") as f:
        return BeautifulSoup(f.read(), "html.parser")


def site_recipes():
    out = {}
    for card in soup_of(os.path.join(FRONT, "recipes", "recipes.html")).find_all("div", class_="foods-card"):
        btn = card.find("button", class_="recipes-item")
        if btn and btn.get("data-title") and btn.get("data-img"):
            out[btn["data-title"].strip()] = btn["data-img"].strip()
    return out


def site_events():
    out = {}
    for card in soup_of(os.path.join(FRONT, "events", "events.html")).find_all("div", class_="event-card"):
        btn = card.find("button", class_="event-item")
        if btn and btn.get("data-title") and btn.get("data-img"):
            out[btn["data-title"].strip()] = btn["data-img"].strip()
    return out


def site_cities():
    out = {}
    for path in glob.glob(os.path.join(FRONT, "countries", "country", "*", "*.html")):
        if ".claude" in path:
            continue
        for div in soup_of(path).find_all("div", class_="cite"):
            m = CITY_SLUG_RE.search(str(div))
            if m and div.get("data-img"):
                out[m.group(1)] = div["data-img"].strip()
    return out


def site_countries():
    out = {}
    for card in soup_of(os.path.join(FRONT, "countries", "countries.html")).find_all("div", class_="country-card"):
        name = card.find("h1")
        img = card.find("img")
        if name and img and img.get("src"):
            out[name.get_text(strip=True)] = img["src"].strip()
    return out


TABLES = [
    ("recipes", "title", site_recipes),
    ("events", "title", site_events),
    ("cities", "slug", site_cities),
    ("countries", "name", site_countries),
]


def main():
    apply = "--apply" in sys.argv
    url = os.getenv("DATABASE_URL")
    if not url:
        print("حط رابط قاعدة البيانات أول: DATABASE_URL='...' python3 scripts/sync_images.py")
        sys.exit(1)

    conn = psycopg2.connect(url)
    cur = conn.cursor()
    total = 0
    try:
        for table, key, reader in TABLES:
            site = reader()
            cur.execute(f"SELECT {key}, image_url FROM {table}")
            db = {str(k).strip(): (v or "") for k, v in cur.fetchall() if k}
            changed = [(k, site[k]) for k in db if k in site and db[k] != site[k]]
            missing = [k for k in site if k not in db]
            print(f"\n{table}: بالموقع {len(site)} · بالقاعدة {len(db)} · صور مختلفة {len(changed)} · موجودة بالموقع وناقصة بالقاعدة {len(missing)}")
            for k, img in changed[:5]:
                print(f"   {k}\n      قبل: {db[k]}\n      بعد: {img}")
            if len(changed) > 5:
                print(f"   … و{len(changed) - 5} غيرها")
            if apply:
                for k, img in changed:
                    cur.execute(f"UPDATE {table} SET image_url = %s WHERE {key} = %s", (img, k))
            total += len(changed)

        if apply:
            conn.commit()
            print(f"\n✅ تحدّثت {total} صورة في قاعدة البيانات.")
        else:
            print(f"\nهذي معاينة بس، ما تغيّر شي. عشان تحدّث الـ {total} صورة شغّله مع --apply")
    finally:
        cur.close()
        conn.close()


if __name__ == "__main__":
    main()
