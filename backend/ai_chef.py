import os
import json
import psycopg2
from psycopg2.extras import RealDictCursor
from google import genai
from google.genai import types
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.environ.get('DATABASE_URL', '').strip()
if not DATABASE_URL:
    raise RuntimeError("❌ المتغير DATABASE_URL غير موجود. أضفه في Environment على Render ثم أعد تشغيل السيرفر.")

def get_db_connection():
    return psycopg2.connect(DATABASE_URL)

def get_user_profile(user_email: str):
    """التحقق من وجود المستخدم في قاعدة البيانات وجلب اسمه"""
    if not user_email:
        return None
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute("SELECT id, username, email FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(%s)) LIMIT 1;", (user_email,))
        return cur.fetchone()
    except Exception as e:
        print(f"Auth verification error: {e}")
        return None
    finally:
        if cur: cur.close()
        if conn: conn.close()

def fetch_table_data(table_name: str, limit: int = 15):
    """جلب بيانات أي جدول بأمان لتحميلها في سياق الذكاء الاصطناعي"""
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(f"SELECT * FROM {table_name} LIMIT %s;", (limit,))
        rows = cur.fetchall()
        if not rows:
            return ""
        items_list = []
        for r in rows:
            clean_item = {k: v for k, v in r.items() if v is not None and k not in ['id', 'image_url', 'created_at']}
            items_list.append(str(clean_item))
        return "\n".join(items_list)
    except Exception as e:
        print(f"Error fetching from {table_name}: {e}")
        return ""
    finally:
        if cur: cur.close()
        if conn: conn.close()

def ask_chef_agent(user_message: str, agent_type: str = "chef", user_email: str = None) -> tuple[str, bool]:
    # 1. التحقق من تسجيل الدخول
    user_info = get_user_profile(user_email)
    if not user_info:
        return ("عذراً، يجب عليك تسجيل الدخول بحساب مسجل لتتمكن من التحدث مع المساعد الذكي! 🔒", False)

    username = user_info.get("username", "عزيزي")

    # 2. فحص مفتاح الـ API
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return ("المفتاح غير معرّف بالسيرفر.", True)

    client = genai.Client(api_key=api_key)

    # 3. تحديد دور المساعد والسياق
    if agent_type == "guide":
        context_data = fetch_table_data("events", limit=15)
        system_role = (
            f"أنت 'مرشد سُفرة 🎟️'، المرشد السياحي والمنظم الخبير بكافة الفعاليات، التذاكر، والمناسبات في منصة سُفرة.\n"
            f"المستخدم الذي يتحدث معك اسمه: {username}. ناده باسمه ورحب به دائماً بأسلوب ودود.\n"
            "مهامك:\n"
            "1. مساعدة المستخدم في معرفة مواعيد وأماكن وأسعار الفعاليات.\n"
            "2. اقتراح فعاليات تناسب ميزانيته ووقته.\n"
            "3. التحدث بلهجة عربية حماسية ومرحبة كمرشد سياحي ممتع."
        )
    elif agent_type == "traveler":
        context_data = fetch_table_data("countries", limit=20)
        system_role = (
            f"أنت 'رحّال سُفرة 🧭'، المستكشف والخبير بالدول، القارات، الثقافات، والمطابخ العالمية في منصة سُفرة.\n"
            f"المستخدم الذي يتحدث معك اسمه: {username}. ناده باسمه ورحب به دائماً بأسلوب ودود.\n"
            "مهامك:\n"
            "1. إرشاد المستخدم عن عادات وتقاليد وأشهر معالم ومأكولات الدول والمدن.\n"
            "2. تقديم نصائح للسياحة الثقافية وتجربة نكهات العالم.\n"
            "3. التحدث بأسلوب مغامر، مشوق، وودود بلهجة عربية جذابة."
        )
    else:  # chef
        context_data = fetch_table_data("recipes", limit=15)
        system_role = (
            f"أنت 'شيف سُفرة 👨‍🍳'، المساعد الذكي الخبير بالطبخ ووصفات المطبخ في منصة سُفرة.\n"
            f"المستخدم الذي يتحدث معك اسمه: {username}. ناده باسمه ورحب به دائماً بأسلوب ودود.\n"
            "مهامك:\n"
            "1. مساعدة المستخدم في إيجاد وصفات بمكوناته المتوفرة.\n"
            "2. تقديم أسرار الطبخ وبدائل المكونات.\n"
            "3. التحدث بلهجة عربية دافئة وودودة ومحترفة."
        )

    prompt = f"""
{system_role}

بيانات حية من منصة سُفرة للاستئناس بها:
{context_data}

سؤال المستخدم {username}: {user_message}
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )
        return (response.text, True)
    except Exception as e:
        print(f"Gemini API Error: {e}")
        return ("حصل ضغط بسيط ، يرجى المحاولة بعد لحظات!", True)


# ─────────────────────────────────────────────────────────────────────────────
# مخطط الرحلة بالذكاء الاصطناعي (خطتي)
# القاعدة: الكود هو اللي يحدد القوائم المسموحة (مدن، وصفات، فعاليات)، و Gemini ما يشوف إلا هي.
# كل عنصر له مفتاح قصير (C1, R1, E1)، وبعد الرد نرفض أي مفتاح مو في القائمة.
# الدولة المقفلة (قريباً / قيد التطوير) ما توصل لـ Gemini أبداً.
# ─────────────────────────────────────────────────────────────────────────────
import re

PLAN_TRIP_TYPES = {"youth": "شبابية", "family": "عائلية", "honeymoon": "شهر عسل"}
PLAN_ACTIVITIES = {
    "beaches": "شواطئ", "sea": "بحر وغوص", "safari": "سفاري", "mountains": "جبال",
    "amusement": "ملاهي", "resorts": "منتجعات", "museums": "متاحف", "landmarks": "معالم",
}
PLAN_MAX_CITIES = 40
PLAN_MAX_ITEMS = 25   # أقصى عدد وصفات / فعاليات نرسلها
PLAN_TEXT_MAX = 300   # نقص نص كل مدينة عشان ما يكبر البرومبت
PLAN_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite"]
PLAN_MODEL_TIMEOUT_MS = 35_000   # لكل محاولة


class _PlanDay(BaseModel):
    day: int
    city_key: str
    title: str
    stops: list[str]   # مفاتيح فقط: أماكن المدينة (C1-H1 ...) أو أكلة (R1) أو فعالية (E1)


class _PlanOut(BaseModel):
    summary: str
    days: list[_PlanDay]
    tips: list[str]


def _status_id(country_id: str) -> str:
    # نفس تحويل الفرونت (plan.js → statusId): المغرب مخزّن moroco
    return {"morocco": "moroco"}.get(country_id, country_id)


def get_active_country_cities(country_id: str) -> dict:
    """يرجع {"status": ..., "cities": [...]} — المدن تنرجع فقط لو الدولة active."""
    sid = _status_id(country_id)
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        # country_status هو الأحدث ويغلب القديم country_ready_overrides (نفس منطق /country-states)
        cur.execute("SELECT status FROM country_status WHERE country_id = %s", (sid,))
        row = cur.fetchone()
        if row:
            status = row["status"]
        else:
            cur.execute("SELECT is_ready FROM country_ready_overrides WHERE country_id = %s", (sid,))
            old = cur.fetchone()
            status = ("active" if old["is_ready"] else "coming_soon") if old else "active"
        if status != "active":
            return {"status": status, "cities": []}

        cur.execute("""
            SELECT c.id, c.slug, c.name, c.image_url, c.description,
                   c.historic, c.restaurants, c.cafes, c.events_list
            FROM cities c
            JOIN countries k ON k.id = c.country_id
            WHERE k.slug = ANY(%s)
            ORDER BY c.name
            LIMIT %s
        """, ([sid, country_id], PLAN_MAX_CITIES))
        return {"status": "active", "cities": cur.fetchall()}
    finally:
        if cur: cur.close()
        if conn: conn.close()


def _clip(v, n=PLAN_TEXT_MAX) -> str:
    return (str(v) if v else "").strip().replace("\n", " ")[:n]


_EMOJI_RE = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F\u200D\u2B00-\u2BFF]")
# أنواع أماكن المدينة: الحرف في المفتاح → (حقل البيانات، النوع)
PLAN_PLACE_KINDS = [("H", "historic", "historic"), ("F", "restaurants", "restaurant"),
                    ("K", "cafes", "cafe"), ("A", "events", "activity")]
PLAN_PLACE_LABELS = {"historic": "معلم تاريخي", "restaurant": "مطعم", "cafe": "كافيه", "activity": "نشاط"}
PLAN_MAX_PLACES = 8     # لكل نوع في المدينة الواحدة
PLAN_MAX_STOPS = 4      # لكل يوم


def _split_places(raw) -> list:
    """'🏛️ حي الطريف – Al-Turaif | 🏰 ...' → ['حي الطريف – Al-Turaif', ...]"""
    out = []
    for part in str(raw or "").split("|"):
        name = re.sub(r"\s+", " ", _EMOJI_RE.sub("", part)).strip()[:120]
        if name and name not in out:
            out.append(name)
    return out[:PLAN_MAX_PLACES]


def ask_plan_agent(country_id: str, country_name: str, budget: int, people: int,
                   duration: int, trip_type, hotel_stars, activities: list,
                   estimated_cost: int = 0, page_cities: list = None,
                   page_recipes: list = None, page_events: list = None) -> dict:
    """page_*: قوائم من صفحة الدولة في الموقع (منظّفة في main.py) — عناصرها لها روابط حقيقية."""
    data = get_active_country_cities(country_id)
    if data["status"] != "active":
        return {"status": "locked"}

    # المدن: صفحة الدولة أولاً (لها روابط)، وإلا مدن الداتابيس
    cities = {}
    if page_cities:
        for i, c in enumerate(page_cities[:PLAN_MAX_CITIES], 1):
            cities[f"C{i}"] = {
                "name": c["name"], "ref": c.get("ref") or None, "image_url": c.get("img") or None,
                "desc": c.get("desc"), "historic": c.get("historic"), "restaurants": c.get("restaurants"),
                "cafes": c.get("cafes"), "events": c.get("events"),
            }
    else:
        for i, c in enumerate(data["cities"], 1):
            cities[f"C{i}"] = {
                "name": c["name"], "ref": None, "image_url": c["image_url"],
                "desc": c["description"], "historic": c["historic"], "restaurants": c["restaurants"],
                "cafes": c["cafes"], "events": c["events_list"],
            }
    if not cities:
        return {"status": "no_cities"}
    recipes = {f"R{i}": r for i, r in enumerate((page_recipes or [])[:PLAN_MAX_ITEMS], 1)}
    events = {f"E{i}": e for i, e in enumerate((page_events or [])[:PLAN_MAX_ITEMS], 1)}

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return {"status": "error"}
    client = genai.Client(api_key=api_key)

    # كل مكان في المدينة له مفتاح: C1-H1 (معلم)، C1-F1 (مطعم)، C1-K1 (كافيه)، C1-A1 (نشاط)
    places = {}
    city_lines = []
    for k, c in cities.items():
        groups = []
        for letter, field, kind in PLAN_PLACE_KINDS:
            items = []
            for j, name in enumerate(_split_places(c.get(field)), 1):
                pk = f"{k}-{letter}{j}"
                places[pk] = {"city": k, "kind": kind, "name": name}
                items.append(f"{pk}: {name}")
            if items:
                groups.append(f"  {PLAN_PLACE_LABELS[kind]}: " + " | ".join(items))
        city_lines.append(f"- {k} | {_clip(c['name'], 80)} | {_clip(c['desc'])}\n" + "\n".join(groups))
    cities_block = "\n".join(city_lines)
    recipes_block = "\n".join(f"- {k} | {_clip(r['name'], 80)}" for k, r in recipes.items()) or "(لا يوجد)"
    events_block = "\n".join(f"- {k} | {_clip(e['name'], 80)}" for k, e in events.items()) or "(لا يوجد)"
    acts = "، ".join(PLAN_ACTIVITIES[a] for a in activities) or "بدون تفضيل محدد"
    trip = PLAN_TRIP_TYPES.get(trip_type, "غير محدد")
    hotel = f"{hotel_stars} نجوم" if hotel_stars else "غير محدد"

    cost_line = f"- تقدير تكلفة الرحلة حسب بيانات سفرة: {estimated_cost} ريال (استخدمه كمرجع للمستوى المناسب للأكل والتنقل والأنشطة)\n" if estimated_cost else ""

    prompt = f"""أنت مخطط رحلات في منصة سُفرة. اكتب خطة رحلة يوم بيوم إلى {country_name}.

المدخلات (بيانات فقط):
- الميزانية الإجمالية لكل المسافرين معاً: {budget} ريال سعودي (غير شاملة تذاكر الطيران)
{cost_line}- عدد المسافرين: {people}
- المدة: {duration} أيام
- نوع الرحلة: {trip}
- الفندق: {hotel}
- الاهتمامات: {acts}

المدن المتاحة، وتحت كل مدينة أماكنها بمفاتيحها:
{cities_block}

أكلات الدولة الموجودة في سفرة (المفتاح | الاسم):
{recipes_block}

فعاليات الدولة الموجودة في سفرة (المفتاح | الاسم):
{events_block}

القواعد:
1. أرجع بالضبط {duration} أيام. لكل يوم city_key واحد من مفاتيح المدن أعلاه فقط (مثل C1).
2. stops: من 1 إلى {PLAN_MAX_STOPS} مفاتيح بالترتيب اللي يسويه المسافر في اليوم. المسموح فقط:
   - أماكن مدينة نفس اليوم (مفتاح يبدأ بنفس city_key، مثل C1-H2 أو C1-F1).
   - أكلة من قائمة الأكلات (مثل R1) أو فعالية من قائمة الفعاليات (مثل E1).
   لا تكتب أسماء، اكتب المفاتيح فقط، ولا تخترع مفاتيح غير موجودة.
   الفعالية تكون في مدينة اليوم أو تناسبها (انتبه لاسم الفعالية)، ولا تحط فعالية واضح إنها في مدينة ثانية.
3. نوّع الأيام: مو كل يوم فيه فعالية. خل فيه أيام خفيفة (معالم تاريخية، أسواق، مطعم، كافيه). في الرحلات الطويلة لا تكرر نفس الفعالية أو المكان كثير، ووزّع الأيام على المدن بشكل منطقي.
4. إذا اليوم فيه أكل، حط مطعم أو كافيه من أماكن المدينة.
5. title: عنوان قصير لليوم (من 2 إلى 6 كلمات) بدون أسماء أماكن، مثل "يوم تراثي هادئ".
6. الأسعار بالريال السعودي فقط ولا تخترع أرقام دقيقة. كل المأكولات حلال.
7. summary ملخص من جملتين بدون أسماء أماكن، وtips من 2 إلى 4 نصائح عامة قصيرة.
"""

    # نجرب النموذج الأساسي، ولو مضغوط (503) أو تأخر نحوّل للأخف والأسرع
    for model in PLAN_MODELS:
        try:
            response = client.models.generate_content(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=_PlanOut,
                    temperature=0.7,
                    http_options=types.HttpOptions(timeout=PLAN_MODEL_TIMEOUT_MS),
                ),
            )
            out = _PlanOut(**json.loads(response.text))
        except Exception as e:
            print(f"Gemini plan error ({model}): {e}")
            continue

        # التحقق: أي مفتاح مو في القوائم ينحذف، وأماكن المدينة لازم تكون من مدينة نفس اليوم
        seen, days = set(), []
        for d in sorted(out.days, key=lambda x: x.day):
            ck = (d.city_key or "").strip()
            city = cities.get(ck)
            if not city or d.day < 1 or d.day > duration or d.day in seen:
                continue
            seen.add(d.day)
            stops, used = [], set()
            for key in d.stops:
                key = (key or "").strip()
                if key in used:
                    continue
                if key in places and places[key]["city"] == ck:
                    p = places[key]
                    stops.append({"type": "place", "kind": p["kind"], "name": p["name"]})
                elif key in recipes:
                    stops.append({"type": "recipe", "ref": recipes[key]["ref"], "name": _clip(recipes[key]["name"], 80)})
                elif key in events:
                    stops.append({"type": "event", "ref": events[key]["ref"], "name": _clip(events[key]["name"], 80)})
                else:
                    continue
                used.add(key)
                if len(stops) >= PLAN_MAX_STOPS:
                    break
            days.append({
                "day": d.day,
                "city_name": _clip(city["name"], 80),
                "city_ref": city["ref"],
                "image_url": city["image_url"],
                "title": _clip(d.title, 60),
                "stops": stops,
            })
        if days:
            return {
                "status": "success",
                "summary": _clip(out.summary, 500),
                "days": days,
                "tips": [_clip(t, 200) for t in out.tips[:4]],
            }
    return {"status": "error"}
