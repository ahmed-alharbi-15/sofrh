"""
يطابق جدول المدن في قاعدة البيانات مع صفحات الدول بالموقع (التطبيق يقرأ المدن من القاعدة).

    python scripts/db_agent.py             يعرض الفروقات بس، وما يغير شي
    python scripts/db_agent.py --apply     يضيف المدن الناقصة ويحدّث المختلفة
    python scripts/db_agent.py --delete    مثل apply، ويحذف كمان المدن اللي ما هي بالموقع

- ما يحذف أي جدول، وما يلمس المستخدمين ولا المفضلة ولا الخطط ولا الوصفات.
- المدن المضافة من لوحة التحكم ما يلمسها أبداً.
- قبل أي تعديل يحفظ نسخة من المدن في مجلد sofrah-backups ويطلب منك تأكيد.
- كل التعديل عملية وحدة: لو صار خطأ يتلغى كله.

يحتاج: pip install psycopg2-binary beautifulsoup4 python-dotenv
"""
import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path

import psycopg2
from bs4 import BeautifulSoup
from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parent.parent
PAGES = ROOT / "frontend" / "countries" / "country"
BACKUPS = Path.home() / "sofrah-backups"

# عمود القاعدة ← خاصية الكرت في صفحة الدولة
FIELDS = {
    "name": "data-name", "image_url": "data-img", "description": "data-desc", "historic": "data-historic",
    "restaurants": "data-restaurants", "cafes": "data-cafes", "events_list": "data-events",
}
COLS = ", ".join(FIELDS)
SLUG_RE = re.compile(r"saveItem\s*\(\s*['\"]city['\"]\s*,\s*['\"]([^'\"]+)['\"]")


def stop(msg):
    sys.exit(f"❌ {msg}\nما تغير شي في القاعدة.")


def plain(slug):
    """southafrica و south-africa نفس الدولة"""
    return re.sub(r"[^a-z0-9]", "", (slug or "").lower())


def read_site():
    cities = {}
    for page in sorted(PAGES.glob("*/*.html")):
        soup = BeautifulSoup(page.read_text(encoding="utf-8"), "html.parser")
        for card in soup.find_all("div", class_="cite"):
            name = (card.get("data-name") or "").strip()
            found = SLUG_RE.search(str(card))
            if not found or not name:
                stop(f"كرت مدينة ناقص الاسم أو المعرّف في {page.name}: {name or 'بدون اسم'}")
            slug = found.group(1)
            if slug in cities:
                stop(f"المعرّف {slug} مكرر في {page.name} و{cities[slug]['page']}")
            cities[slug] = {"page": page.name, "country": page.stem,
                            "values": [(card.get(attr) or "").strip() for attr in FIELDS.values()]}
    return cities


def connect():
    url = (dotenv_values(ROOT / "backend" / ".env", encoding="utf-8-sig").get("DATABASE_URL") or "").strip()
    if not url:
        stop("ما لقيت DATABASE_URL في backend/.env")
    try:
        return psycopg2.connect(url, connect_timeout=20)
    except psycopg2.OperationalError:
        stop("ما قدرت أتصل بقاعدة البيانات، تأكد من النت ومن DATABASE_URL")


def compare(cur, site):
    cur.execute("SELECT id, slug FROM countries WHERE slug IS NOT NULL")
    countries = {plain(slug): cid for cid, slug in cur.fetchall()}
    cur.execute(f"SELECT id, slug, country_id, COALESCE(added_by_admin, FALSE), {COLS} FROM cities")
    rows = cur.fetchall()
    known = {r[1]: r for r in rows if r[1]}

    add, update, no_country = [], [], set()
    for slug, city in site.items():
        country_id = countries.get(plain(city["country"]))
        row = known.get(slug)
        if country_id is None:
            no_country.add(city["country"])
        elif row is None:
            add.append((slug, country_id, city["values"]))
        elif not row[3] and (row[2] != country_id or [v or "" for v in row[4:]] != city["values"]):
            update.append((slug, country_id, city["values"]))

    cur.execute("SELECT DISTINCT item_id FROM favorites WHERE type = 'city'")
    saved = {r[0] for r in cur.fetchall()}
    extra = [r for r in rows if not r[3] and r[1] not in site]
    return {
        "add": add, "update": update, "no_country": sorted(no_country),
        "empty": [r for r in extra if not r[1] and not any(r[5:])],                 # صفوف وهمية: اسم بس
        "old": [r for r in extra if r[1] and r[1] not in saved],
        "keep": [r for r in extra if (not r[1] and any(r[5:])) or r[1] in saved],   # فيها محتوى أو أحد حافظها
        "db_real": len(known),
    }


def report(site, d):
    print(f"مدن الموقع: {len(site)}")
    print(f"  ناقصة من القاعدة:        {len(d['add'])}")
    print(f"  مختلفة عن الموقع:        {len(d['update'])}")
    print(f"  صفوف وهمية (اسم بس):     {len(d['empty'])}")
    print(f"  مدن ما عادت في الموقع:   {len(d['old'])}")
    for slug, _, values in d["add"][:30]:
        print(f"    + {values[0]}  [{slug}]")
    for r in d["old"][:30]:
        print(f"    - {r[4]}  [{r[1]}]")
    for r in d["keep"]:
        print(f"  ⚠️ أتركها وراجعها بنفسك: {r[4]}  [{r[1] or r[0]}]")
    if d["no_country"]:
        print(f"  ⚠️ دول ما لقيتها في القاعدة، تخطيت مدنها: {', '.join(d['no_country'])}")


def backup(cur):
    cur.execute(f"SELECT id, slug, country_id, added_by_admin, {COLS} FROM cities ORDER BY id")
    cities = cur.fetchall()
    cur.execute("SELECT id, city_id FROM events WHERE city_id IS NOT NULL ORDER BY id")
    BACKUPS.mkdir(exist_ok=True)
    path = BACKUPS / f"cities-{datetime.now():%Y-%m-%d-%H%M%S}.json"
    path.write_text(json.dumps({"columns": ["id", "slug", "country_id", "added_by_admin", *FIELDS],
                                "cities": cities, "events_city": cur.fetchall()}, ensure_ascii=False), encoding="utf-8")
    return path


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    args = argparse.ArgumentParser(description="مطابقة مدن القاعدة مع الموقع")
    args.add_argument("--apply", action="store_true", help="أضف الناقص وحدّث المختلف")
    args.add_argument("--delete", action="store_true", help="مثل apply، واحذف اللي ما هي بالموقع")
    args = args.parse_args()

    site = read_site()
    if not site:
        stop("ما لقيت ولا مدينة في صفحات الدول")
    conn = connect()
    try:
        cur = conn.cursor()
        if not (args.apply or args.delete):
            conn.set_session(readonly=True)
        else:
            cur.execute("LOCK TABLE cities IN SHARE ROW EXCLUSIVE MODE")   # القراءة تبقى شغالة للزوار
        d = compare(cur, site)
        report(site, d)
        if not (args.apply or args.delete):
            print("\nعرض بس، ما تغير شي. للتطبيق أضف --apply")
            return
        gone = d["empty"] + d["old"] if args.delete else []
        if not (d["add"] or d["update"] or gone):
            print("\nكل شي مطابق، ما فيه شي يتغير.")
            return
        if len(d["old"]) > d["db_real"] * 0.1 and args.delete:
            stop(f"{len(d['old'])} مدينة حقيقية بتنحذف، وهذا كثير. غالباً صفحات الدول ناقصة عندك، سوّ git pull أول")

        path = backup(cur)
        print(f"\nالنسخة الاحتياطية: {path}")
        print(f"بيصير: إضافة {len(d['add'])}، تحديث {len(d['update'])}، حذف {len(gone)}")
        if input("اكتب YES للتأكيد: ").strip() != "YES":
            stop("تم الإلغاء")

        if gone:
            ids = [r[0] for r in gone]
            cur.execute("UPDATE events SET city_id = NULL WHERE city_id = ANY(%s)", (ids,))   # الفعالية تبقى
            cur.execute("DELETE FROM cities WHERE id = ANY(%s)", (ids,))
        marks = ", ".join(["%s"] * (len(FIELDS) + 2))
        for slug, country_id, values in d["add"]:
            cur.execute(f"INSERT INTO cities (slug, country_id, {COLS}) VALUES ({marks})", (slug, country_id, *values))
        sets = ", ".join(f"{c} = %s" for c in FIELDS)
        for slug, country_id, values in d["update"]:
            cur.execute(f"UPDATE cities SET country_id = %s, {sets} WHERE slug = %s", (country_id, *values, slug))
        conn.commit()
        print("✅ تم الحفظ. شغّله بدون --apply لو تبي تشوف الباقي.")
    except BaseException:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()
