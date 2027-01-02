import os
import re
from typing import Optional
from fastapi import FastAPI, HTTPException, UploadFile, File, BackgroundTasks, Depends
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import psycopg2
from passlib.context import CryptContext
import cloudinary
import cloudinary.uploader
import secrets
import time
import hmac
import hashlib
import threading
from collections import defaultdict, deque
from psycopg2 import pool as pg_pool, errors as pg_errors
from fastapi import Request
from fastapi.responses import JSONResponse
from email_service import get_rendered_template, send_verification_email, send_report_email, email_enabled
from ai_chef import ask_chef_agent, ask_plan_agent, PLAN_TRIP_TYPES, PLAN_ACTIVITIES, ChatBusy
import json as _plan_json
from pydantic import BaseModel
from datetime import datetime, timezone, timedelta
import jwt


# --- متغيرات البيئة الإلزامية: السيرفر ما يشتغل بدونها ---
def _require_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise RuntimeError(
            f"❌ المتغير {name} غير موجود. أضفه في Environment على Render ثم أعد تشغيل السيرفر."
        )
    return value

DATABASE_URL = _require_env("DATABASE_URL")
JWT_SECRET = _require_env("JWT_SECRET")
if len(JWT_SECRET) < 32:
    raise RuntimeError("❌ JWT_SECRET قصير. لازم يكون 32 حرف على الأقل (الأفضل 64 حرف عشوائي).")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = int(os.environ.get("JWT_EXPIRE_HOURS", "168"))  # الافتراضي 7 أيام


# /docs و /redoc و /openapi.json مقفلة: ما نكشف خريطة السيرفر للعامة
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

# إعدادات Cloudinary
cloudinary.config(
    cloud_name=os.environ.get('CLOUDINARY_CLOUD_NAME'),
    api_key=os.environ.get('CLOUDINARY_API_KEY'),
    api_secret=os.environ.get('CLOUDINARY_API_SECRET')
)

# --- حد الطلبات لكل IP (يحمي من السبام والبوتات) ---
# (المسار، الحد، المدة بالثواني) — أول تطابق يُطبّق
RATE_RULES = [
    ("/login",            10,  60),
    ("/auth/google",      10,  60),
    ("/signup",            5,  60),
    ("/api/send-otp",      5,  60),
    ("/api/verify-otp",   15,  60),
    ("/reset-password",    5,  60),
    ("/change-password",   5,  60),
    ("/delete-account",    3,  60),
    ("/upload-avatar",     5,  60),
    ("/api/chat",         10,  60),
    ("/api/plans",        30,  60),
    ("/api/plan",          5,  60),
    ("/admin",            60,  60),
    ("",                 180,  60),   # أي طلب ثاني
]
_rate_hits = defaultdict(deque)
_rate_lock = threading.Lock()
_rate_last_cleanup = [time.monotonic()]

def _client_ip(request: Request) -> str:
    # Render يمر عبر Cloudflare، و Cloudflare يكتب CF-Connecting-IP بنفسه (يمسح أي قيمة يرسلها الزائر)
    # True-Client-IP ما نعتمد عليه: Cloudflare ما يضيفه إلا في خطة Enterprise، فممكن يكون مزوّر
    real = request.headers.get("cf-connecting-ip")
    if real:
        return real.strip()
    # X-Forwarded-For: الزائر يقدر يكتب أوله، و Render يضيف الـ IP الحقيقي في آخره → ناخذ الأخير
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        parts = [x.strip() for x in fwd.split(",") if x.strip()]
        if parts:
            return parts[-1]
    return request.client.host if request.client else "?"

@app.middleware("http")
async def rate_limit(request: Request, call_next):
    if request.method == "OPTIONS" or request.url.path == "/health":
        return await call_next(request)
    path = request.url.path
    for prefix, limit, window in RATE_RULES:
        if path.startswith(prefix):
            break
    key = (_client_ip(request), prefix)
    now = time.monotonic()
    with _rate_lock:
        q = _rate_hits[key]
        while q and q[0] <= now - window:
            q.popleft()
        if len(q) >= limit:
            retry = int(q[0] + window - now) + 1
            return JSONResponse(
                status_code=429,
                content={"detail": f"طلبات كثيرة، حاول بعد {retry} ثانية"},
                headers={"Retry-After": str(retry)},   # CORS يضيف ترويساته تلقائياً
            )
        q.append(now)
        # تنظيف دوري عشان الذاكرة ما تكبر
        if now - _rate_last_cleanup[0] > 300:
            _rate_last_cleanup[0] = now
            for k in [k for k, v in _rate_hits.items() if not v or v[-1] < now - 600]:
                del _rate_hits[k]
    return await call_next(request)

# المواقع المسموح لها تكلم السيرفر من المتصفح (التطبيق ما يتأثر: ما يرسل Origin)
# تقدر تضيف غيرها من Render بمتغير CORS_ORIGINS (مفصولة بفاصلة)
CORS_ORIGINS = [
    "https://sofraah.com",
    "https://www.sofraah.com",
    "https://sofrh.vercel.app",
] + [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,   # ما نستخدم كوكيز، الهوية بالتوكن
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
    max_age=600,
)


# 8. أي خطأ غير متوقع: نسجله في اللوق ونرجع رسالة عامة (بدون تفاصيل داخلية)
@app.exception_handler(Exception)
async def _unhandled_error(request: Request, exc: Exception):
    print(f"[error] {request.method} {request.url.path}: {exc!r}")
    return JSONResponse(status_code=500, content={"detail": "حدث خطأ في السيرفر، حاول مرة ثانية"})

def _server_error(where: str, e: Exception) -> HTTPException:
    """يسجّل الخطأ الحقيقي في لوق Render ويرجع للمستخدم رسالة عامة"""
    print(f"[error] {where}: {e!r}")
    return HTTPException(status_code=500, detail="حدث خطأ في السيرفر، حاول مرة ثانية")



# 10 جولات: آمنة (الحد الأدنى الموصى به) وأسرع 4 مرات من 12 على سيرفر Render المجاني
# كلمات المرور القديمة (12) تشتغل عادي
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=10)

def _db_url():
    return DATABASE_URL

# مجموعة اتصالات جاهزة بدل ما نفتح اتصال جديد لكل طلب (أسرع + ما نتعدى حد قاعدة البيانات)
DB_POOL_MAX = int(os.environ.get("DB_POOL_MAX", "15"))
_db_pool = None
_db_pool_lock = threading.Lock()
_db_slots = threading.BoundedSemaphore(DB_POOL_MAX)

class _PooledConn:
    """يتصرف مثل اتصال psycopg2 عادي، بس close() يرجّعه للمجموعة"""
    def __init__(self, conn):
        self._conn = conn
        self._done = False
    def __getattr__(self, name):
        return getattr(self._conn, name)
    def close(self):
        if self._done:
            return
        self._done = True
        broken = bool(self._conn.closed)
        try:
            if not broken:
                self._conn.rollback()   # أي شي ما انحفظ يتلغى
        except Exception:
            broken = True
        try:
            _db_pool.putconn(self._conn, close=broken)
        finally:
            _db_slots.release()
    def __del__(self):
        try:
            self.close()
        except Exception:
            pass

def get_db_connection():
    global _db_pool
    if _db_pool is None:
        with _db_pool_lock:
            if _db_pool is None:
                _db_pool = pg_pool.ThreadedConnectionPool(1, DB_POOL_MAX, _db_url(),
                                                          keepalives=1, keepalives_idle=30)
    if not _db_slots.acquire(timeout=20):
        raise HTTPException(status_code=503, detail="السيرفر مشغول، حاول بعد شوي")
    try:
        conn = _db_pool.getconn()
        if conn.closed:
            _db_pool.putconn(conn, close=True)
            conn = _db_pool.getconn()
        # تأكد إن الاتصال حي (لو قاعدة البيانات قطعته)
        try:
            with conn.cursor() as c:
                c.execute("SELECT 1")
            conn.rollback()
        except Exception:
            _db_pool.putconn(conn, close=True)
            conn = _db_pool.getconn()
        return _PooledConn(conn)
    except Exception:
        _db_slots.release()
        raise

@app.get("/health")
def health():
    """للمراقبة: يرجع 200 إذا السيرفر وقاعدة البيانات شغالين"""
    t = time.perf_counter()
    try:
        conn = get_db_connection()
        try:
            cur = conn.cursor()
            cur.execute("SELECT 1")
            cur.close()
        finally:
            conn.close()
        return {"status": "ok", "db_ms": round((time.perf_counter() - t) * 1000)}
    except Exception:
        return JSONResponse(status_code=503, content={"status": "down", "detail": "قاعدة البيانات لا ترد"})

# --- التوكن (JWT) وهوية المستخدم ---
class CurrentUser(BaseModel):
    id: int
    email: str
    username: Optional[str] = None
    is_admin: bool = False

def _password_version(password_hash: str) -> str:
    """بصمة قصيرة من هاش كلمة المرور: إذا تغيّرت كلمة المرور تبطل كل التوكنات القديمة"""
    return hashlib.sha256((password_hash or "").encode()).hexdigest()[:16]

def create_access_token(user_id: int, email: str, password_hash: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "email": email,
        "pv": _password_version(password_hash),
        "iat": now,
        "exp": now + timedelta(hours=JWT_EXPIRE_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

_AUTH_401 = {"WWW-Authenticate": "Bearer"}

def _user_from_token(token: str) -> CurrentUser:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM],
                             options={"require": ["exp", "sub"]})
        user_id = int(payload["sub"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="انتهت الجلسة، سجّل دخولك من جديد", headers=_AUTH_401)
    except (jwt.InvalidTokenError, ValueError, KeyError):
        raise HTTPException(status_code=401, detail="توكن غير صالح، سجّل دخولك من جديد", headers=_AUTH_401)

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT id, email, username, is_admin, password FROM users WHERE id = %s", (user_id,))
        row = cur.fetchone()
    finally:
        cur.close()
        conn.close()
    if not row or payload.get("pv") != _password_version(row[4]):
        raise HTTPException(status_code=401, detail="الجلسة غير صالحة، سجّل دخولك من جديد", headers=_AUTH_401)
    return CurrentUser(id=row[0], email=row[1], username=row[2], is_admin=bool(row[3]))

def _bearer_token(request: Request) -> Optional[str]:
    auth = request.headers.get("authorization", "")
    if auth[:7].lower() == "bearer " and auth[7:].strip():
        return auth[7:].strip()
    return None

def current_user(request: Request) -> CurrentUser:
    """هوية المستخدم من التوكن فقط — أي إيميل يجي في الطلب ما يُعتمد عليه"""
    token = _bearer_token(request)
    if not token:
        raise HTTPException(status_code=401, detail="لازم تسجّل دخولك", headers=_AUTH_401)
    return _user_from_token(token)

def optional_user(request: Request) -> Optional[CurrentUser]:
    """مثل current_user بس يرجع None إذا ما فيه توكن صالح (للمسارات المفتوحة للزوار)"""
    token = _bearer_token(request)
    if not token:
        return None
    try:
        return _user_from_token(token)
    except HTTPException:
        return None

def admin_user(user: CurrentUser = Depends(current_user)) -> CurrentUser:
    """يتحقق إن صاحب التوكن أدمن فعلاً (من قاعدة البيانات)"""
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية")
    return user


# --- النماذج (Models) ---
class UserCreate(BaseModel):
    username: str
    password: str
    email: str
    phone: Optional[str] = None
    code: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UpdateProfile(BaseModel):
    name: str
    email: Optional[str] = None   # يُتجاهل: الهوية من التوكن
    phone: Optional[str] = None

class ChangePassword(BaseModel):
    currentPassword: str
    newPassword: str
    email: Optional[str] = None   # يُتجاهل: الهوية من التوكن

class FavoriteItem(BaseModel):
    email: Optional[str] = None   # يُتجاهل: الهوية من التوكن
    type: str
    id: str
    name: str
    img: str

class RemoveFavorite(BaseModel):
    email: Optional[str] = None   # يُتجاهل: الهوية من التوكن
    type: str
    id: str

class PingUser(BaseModel):
    email: Optional[str] = None   # يُتجاهل: الهوية من التوكن


# --- فحص قوة كلمة المرور ---
def check_password_strength(password: str):
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="كلمة المرور يجب أن تكون 8 خانات على الأقل")
    if not re.search(r'[A-Z]', password):
        raise HTTPException(status_code=400, detail="كلمة المرور يجب أن تحتوي على حرف كبير واحد على الأقل (A-Z)")
    if not re.search(r'[a-z]', password):
        raise HTTPException(status_code=400, detail="كلمة المرور يجب أن تحتوي على حرف صغير واحد على الأقل (a-z)")
    if not re.search(r'[0-9]', password):
        raise HTTPException(status_code=400, detail="كلمة المرور يجب أن تحتوي على رقم واحد على الأقل (0-9)")

# --- تهيئة الجداول عند الإقلاع ---
@app.on_event("startup")
def create_tables():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS favorites (
            id SERIAL PRIMARY KEY,
            email TEXT NOT NULL,
            type TEXT NOT NULL,
            item_id TEXT NOT NULL,
            name TEXT NOT NULL,
            img TEXT NOT NULL,
            UNIQUE(email, type, item_id)
        );
    """)
    # خطط الذكاء الاصطناعي المحفوظة (تظهر في البروفايل عن طريق favorites بنوع plan و item_id = ai-<id>)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS ai_plans (
            id           SERIAL PRIMARY KEY,
            email        TEXT NOT NULL,
            country_id   TEXT NOT NULL,
            country_name TEXT NOT NULL,
            img          TEXT NOT NULL DEFAULT '',
            params       JSONB NOT NULL,
            plan         JSONB NOT NULL,
            created_at   TIMESTAMP DEFAULT NOW()
        );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS ai_plans_email_idx ON ai_plans (email);")
    # عداد استخدام الذكاء الاصطناعي اليومي لكل مستخدم (ما يتصفر مع إعادة تشغيل السيرفر)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS ai_usage (
            email TEXT NOT NULL,
            day   DATE NOT NULL,
            kind  TEXT NOT NULL,
            used  INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (email, day, kind)
        );
    """)
    cur.execute("DELETE FROM ai_usage WHERE day < CURRENT_DATE - 30;")
    cur.execute("""
        ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
    """)
    cur.execute("""
        ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE;
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS country_ready_overrides (
            country_id  TEXT PRIMARY KEY,
            is_ready    BOOLEAN NOT NULL DEFAULT TRUE,
            updated_by  TEXT,
            updated_at  TIMESTAMP DEFAULT NOW()
        );
    """)
    # جدول الحالة الجديد — يدعم 3 حالات
    cur.execute("""
        CREATE TABLE IF NOT EXISTS country_status (
            country_id  TEXT PRIMARY KEY,
            status      TEXT NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active','coming_soon','in_development')),
            updated_by  TEXT,
            updated_at  TIMESTAMP DEFAULT NOW()
        );
    """)
    # migration آمن: image_url لصورة الدولة المخصصة من الأدمن
    cur.execute("""
        ALTER TABLE country_status ADD COLUMN IF NOT EXISTS image_url TEXT;
    """)
    # انقل البيانات القديمة تلقائياً
    cur.execute("""
        INSERT INTO country_status (country_id, status, updated_by, updated_at)
        SELECT country_id,
               CASE WHEN is_ready THEN 'active' ELSE 'coming_soon' END,
               updated_by, updated_at
        FROM country_ready_overrides
        ON CONFLICT (country_id) DO NOTHING;
    """)
    # جدول card_overrides لحفظ تعديلات المحتوى
    cur.execute("""
        CREATE TABLE IF NOT EXISTS card_overrides (
            id          SERIAL PRIMARY KEY,
            card_type   TEXT NOT NULL,
            card_id     TEXT NOT NULL,
            fields      JSONB NOT NULL DEFAULT '{}',
            updated_by  TEXT,
            updated_at  TIMESTAMP DEFAULT NOW(),
            UNIQUE(card_type, card_id)
        );
    """)
    # جدول صور الرئيسية — مفاتيح ثابتة يتحكم فيها الأدمن
    cur.execute("""
        CREATE TABLE IF NOT EXISTS site_images (
            key         TEXT PRIMARY KEY,
            image_url   TEXT,
            updated_by  TEXT,
            updated_at  TIMESTAMP DEFAULT NOW()
        );
    """)
    conn.commit()

    # إضافة حقل last_seen إذا لم يكن موجوداً
    cur.execute("""
        ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP;
    """)
    conn.commit()

    cur.close()
    conn.close()

# --- التحقق من الاسم والإيميل ---
# الاسم: حروف عربية أو إنجليزية وأرقام ومسافة و _ . - فقط (بدون رموز HTML)
USERNAME_RE = re.compile(r"^[A-Za-z0-9\u0600-\u06FF_.\- ]+$")
USERNAME_MIN, USERNAME_MAX = 4, 30

def clean_username(name: str) -> str:
    name = re.sub(r"\s+", " ", (name or "")).strip()
    if len(name) < USERNAME_MIN:
        raise HTTPException(status_code=400, detail=f"اسم المستخدم يجب أن يكون {USERNAME_MIN} خانات على الأقل")
    if len(name) > USERNAME_MAX:
        raise HTTPException(status_code=400, detail=f"اسم المستخدم طويل، الحد {USERNAME_MAX} خانة")
    if not USERNAME_RE.match(name):
        raise HTTPException(status_code=400, detail="اسم المستخدم يقبل حروف وأرقام ومسافة و _ . - فقط")
    return name

def clean_email(email: str) -> str:
    email = (email or "").strip()
    if len(email) > 254 or not EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="البريد الإلكتروني غير صحيح")
    return email

def clean_phone(phone: Optional[str]) -> Optional[str]:
    phone = (phone or "").strip()
    if not phone:
        return None
    if not re.fullmatch(r"\+?[0-9 ]{6,20}", phone):
        raise HTTPException(status_code=400, detail="رقم الجوال غير صحيح")
    return phone


# --- الحسابات وتسجيل الدخول ---
@app.post("/signup")
def signup(user: UserCreate):
    user.username = clean_username(user.username)
    user.email = clean_email(user.email)
    user.phone = clean_phone(user.phone)
    check_password_strength(user.password)

    # 3. التحقق من الإيميل إجباري: بدون خدمة الإرسال ما نسمح بالتسجيل
    if not email_enabled():
        raise HTTPException(status_code=503, detail="التسجيل متوقف مؤقتاً، حاول بعد شوي")

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT username FROM users WHERE username = %s", (user.username,))
        if cur.fetchone():
            raise HTTPException(status_code=400, detail="اسم المستخدم هذا مأخوذ، اختر اسماً آخر")

        cur.execute("SELECT email FROM users WHERE LOWER(email) = LOWER(%s)", (user.email.strip(),))
        if cur.fetchone():
            raise HTTPException(status_code=400, detail="هذا البريد الإلكتروني مسجل لدينا بالفعل")

        # لازم يكون الإيميل متحقق منه برمز (OTP) قبل إنشاء الحساب
        _consume_verified_code(cur, user.email, "signup", user.code)

        hashed_pwd = pwd_context.hash(user.password)
        cur.execute(
            "INSERT INTO users (username, password, email, phone) VALUES (%s, %s, %s, %s) RETURNING id",
            (user.username, hashed_pwd, user.email, user.phone)
        )
        new_id = cur.fetchone()[0]
        conn.commit()
        return {
            "status": "success",
            "message": "تم إنشاء الحساب بنجاح!",
            "token": create_access_token(new_id, user.email, hashed_pwd),
            "token_type": "bearer",
            "user_id": new_id,
            "username": user.username,
        }
    except HTTPException as he:
        raise he
    except pg_errors.UniqueViolation as e:
        # طلبين بنفس اللحظة بنفس الإيميل أو الاسم
        if "username" in str(e):
            raise HTTPException(status_code=400, detail="اسم المستخدم هذا مأخوذ، اختر اسماً آخر")
        raise HTTPException(status_code=400, detail="هذا البريد الإلكتروني مسجل لدينا بالفعل")
    except Exception as e:
        print("signup error:", repr(e))
        raise HTTPException(status_code=500, detail="حدث خطأ في السيرفر، حاول مرة ثانية")
    finally:
        cur.close()
        conn.close()

@app.post("/login")
def login(user: UserLogin):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT id, username, password, email FROM users WHERE LOWER(email) = LOWER(%s)",
                    ((user.email or "").strip(),))
        user_data = cur.fetchone()

        if not user_data or not pwd_context.verify(user.password, user_data[2]):
            raise HTTPException(status_code=401, detail="الإيميل أو كلمة المرور غير صحيحة")

        return {
            "status": "success",
            "message": f"أهلاً بك يا {user_data[1]}",
            "user_id": user_data[0],
            "username": user_data[1],
            "email": user_data[3],
            "token": create_access_token(user_data[0], user_data[3], user_data[2]),
            "token_type": "bearer",
            "expires_in": JWT_EXPIRE_HOURS * 3600,
        }
    finally:
        cur.close()
        conn.close()

# --- الدخول بحساب قوقل (Google Identity Services) ---
# GOOGLE_CLIENT_ID يتحط في إعدادات Render (Environment). بدونه الرابط يرجع 503.
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()


class GoogleLogin(BaseModel):
    credential: str


def _verify_google_token(credential: str) -> dict:
    """يتحقق من الـ ID token عند قوقل نفسها ويرجع بياناته"""
    import json as _json
    import urllib.parse
    import urllib.request
    url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + urllib.parse.quote(credential or "", safe="")
    try:
        with urllib.request.urlopen(url, timeout=10) as r:
            info = _json.loads(r.read().decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=401, detail="تعذر التحقق من حساب قوقل، حاول مرة ثانية")
    if info.get("aud") != GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=401, detail="تسجيل قوقل غير صالح")
    if info.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise HTTPException(status_code=401, detail="تسجيل قوقل غير صالح")
    if str(info.get("email_verified")).lower() != "true" or not info.get("email"):
        raise HTTPException(status_code=401, detail="بريد قوقل غير مؤكد")
    try:
        if int(info.get("exp", 0)) < time.time():
            raise HTTPException(status_code=401, detail="انتهت صلاحية تسجيل قوقل، حاول مرة ثانية")
    except ValueError:
        raise HTTPException(status_code=401, detail="تسجيل قوقل غير صالح")
    return info


def _google_username(name: str, email: str) -> str:
    """اسم مستخدم صالح من اسم قوقل (أو من الإيميل)"""
    base = re.sub(r"[^A-Za-z0-9\u0600-\u06FF_.\- ]", "", (name or "").strip())
    base = re.sub(r"\s+", " ", base).strip()
    if len(base) < USERNAME_MIN:
        base = re.sub(r"[^A-Za-z0-9_.\-]", "", email.split("@")[0])
    if len(base) < USERNAME_MIN:
        base = "مسافر"
    return base[:max(USERNAME_MIN, USERNAME_MAX - 5)]


@app.post("/auth/google")
def google_login(data: GoogleLogin):
    """دخول أو إنشاء حساب بقوقل: لو الإيميل مسجل يدخل عليه، وإلا ينشئ حساب جديد"""
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="الدخول بقوقل غير مفعّل حالياً")
    info = _verify_google_token(data.credential)
    email = info["email"].strip().lower()
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT id, username, password, email, avatar_url FROM users WHERE LOWER(email) = %s", (email,))
        row = cur.fetchone()
        created = False
        if row:
            user_id, username, pwd_hash, email_db, avatar = row
            if not avatar and info.get("picture"):
                cur.execute("UPDATE users SET avatar_url = %s WHERE id = %s", (info["picture"], user_id))
                conn.commit()
        else:
            # حساب جديد: كلمة مرور عشوائية (يقدر يعيّن وحدة من «نسيت كلمة المرور»)
            pwd_hash = pwd_context.hash(secrets.token_urlsafe(32))
            base = _google_username(info.get("name", ""), email)
            username = base
            for _ in range(6):
                try:
                    cur.execute(
                        "INSERT INTO users (username, password, email, avatar_url) VALUES (%s, %s, %s, %s) RETURNING id",
                        (username, pwd_hash, email, info.get("picture") or None),
                    )
                    user_id = cur.fetchone()[0]
                    conn.commit()
                    break
                except pg_errors.UniqueViolation as e:
                    conn.rollback()
                    if "email" in str(e):
                        raise HTTPException(status_code=409, detail="هذا البريد مسجل، حاول مرة ثانية")
                    username = f"{base}{secrets.randbelow(9000) + 1000}"
            else:
                raise HTTPException(status_code=500, detail="تعذر إنشاء الحساب، حاول مرة ثانية")
            email_db = email
            created = True
        return {
            "status": "success",
            "created": created,
            "message": f"أهلاً بك يا {username}",
            "user_id": user_id,
            "username": username,
            "email": email_db,
            "token": create_access_token(user_id, email_db, pwd_hash),
            "token_type": "bearer",
            "expires_in": JWT_EXPIRE_HOURS * 3600,
        }
    finally:
        cur.close()
        conn.close()

@app.post("/update-profile")
def update_profile(data: UpdateProfile, user: CurrentUser = Depends(current_user)):
    data.name = clean_username(data.name)
    data.phone = clean_phone(data.phone)
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "UPDATE users SET username = %s, phone = %s WHERE id = %s",
            (data.name, data.phone, user.id)
        )
        conn.commit()
        return {"message": "تم حفظ التغييرات!"}
    except pg_errors.UniqueViolation:
        raise HTTPException(status_code=400, detail="اسم المستخدم هذا مأخوذ، اختر اسماً آخر")
    except Exception as e:
        raise _server_error("update-profile", e)
    finally:
        cur.close()
        conn.close()

@app.post("/change-password")
def change_password(data: ChangePassword, user: CurrentUser = Depends(current_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT password FROM users WHERE id = %s", (user.id,))
        user_data = cur.fetchone()

        if not user_data:
            raise HTTPException(status_code=404, detail="المستخدم غير موجود")

        if not pwd_context.verify(data.currentPassword, user_data[0]):
            raise HTTPException(status_code=400, detail="كلمة المرور الحالية غلط")  # 400 مو 401: 401 معناها الجلسة انتهت

        check_password_strength(data.newPassword)

        hashed_new = pwd_context.hash(data.newPassword)
        cur.execute("UPDATE users SET password = %s WHERE id = %s", (hashed_new, user.id))
        conn.commit()
        # التوكنات القديمة بطلت (تغيّرت كلمة المرور) — نرجّع توكن جديد للجهاز الحالي
        return {"message": "تم تغيير كلمة المرور!",
                "token": create_access_token(user.id, user.email, hashed_new)}
    except HTTPException as he:
        raise he
    finally:
        cur.close()
        conn.close()

AVATAR_MAX_BYTES = 5 * 1024 * 1024

def _is_allowed_image(data: bytes) -> bool:
    return (data[:3] == b"\xff\xd8\xff"                       # JPG
            or data[:8] == b"\x89PNG\r\n\x1a\n"              # PNG
            or (data[:4] == b"RIFF" and data[8:12] == b"WEBP"))  # WEBP

@app.post("/upload-avatar")
async def upload_avatar(file: UploadFile = File(...), user: CurrentUser = Depends(current_user),
                        username: Optional[str] = None):  # username يُتجاهل: الهوية من التوكن
    conn = None
    cur = None
    # الحد: 5 ميجا، وصور JPG / PNG / WEBP فقط (نفحص بداية الملف نفسه، مو بس الاسم)
    data = await file.read(AVATAR_MAX_BYTES + 1)
    if len(data) > AVATAR_MAX_BYTES:
        raise HTTPException(status_code=413, detail="الصورة كبيرة، الحد 5 ميجا")
    if not _is_allowed_image(data):
        raise HTTPException(status_code=400, detail="نوع الملف غير مدعوم، ارفع صورة JPG أو PNG أو WEBP")
    try:
        upload_result = cloudinary.uploader.upload(
            data, folder="sofrah_avatars", resource_type="image",
            allowed_formats=["jpg", "jpeg", "png", "webp"],
            transformation=[{"width": 512, "height": 512, "crop": "limit"}],
        )
        image_url = upload_result.get("secure_url")

        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("UPDATE users SET avatar_url = %s WHERE id = %s", (image_url, user.id))
        conn.commit()
        return {"status": "success", "url": image_url}
    except Exception as e:
        print(f"[error] upload-avatar: {e!r}")
        return {"status": "error", "message": "ما قدرنا نرفع الصورة، حاول مرة ثانية"}
    finally:
        if cur: cur.close()
        if conn: conn.close()

# --- المفضلة ---
@app.post("/favorites/add")
def add_favorite(item: FavoriteItem, user: CurrentUser = Depends(current_user)):
    # المفضلة تنعرض في البروفايل: نقبل قيم نظيفة بس
    if item.type not in ("country", "recipe", "event", "city", "plan"):
        raise HTTPException(status_code=400, detail="نوع غير معروف")
    item.id = (item.id or "").strip()[:100]
    item.name = re.sub(r"[<>]", "", (item.name or "")).strip()[:150]
    img = (item.img or "").strip()
    if img and not (img.startswith("/img/") or img.startswith("https://res.cloudinary.com/")):
        img = ""
    item.img = img[:500]
    if not item.id:
        raise HTTPException(status_code=400, detail="بيانات ناقصة")
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO favorites (email, type, item_id, name, img) VALUES (%s, %s, %s, %s, %s) ON CONFLICT DO NOTHING",
            (user.email, item.type, item.id, item.name, item.img)
        )
        conn.commit()
        return {"status": "ok"}
    except Exception as e:
        raise _server_error("favorites/add", e)
    finally:
        cur.close()
        conn.close()

@app.get("/favorites")
@app.get("/favorites/{email}")   # المسار القديم: الإيميل اللي فيه يُتجاهل
def get_favorites(user: CurrentUser = Depends(current_user), email: Optional[str] = None):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT type, item_id, name, img FROM favorites WHERE email = %s", (user.email,))
        rows = cur.fetchall()
        result = {}
        for row in rows:
            t, item_id, name, img = row
            if t not in result:
                result[t] = []
            result[t].append({"id": item_id, "name": name, "img": img})
        return {"favorites": result}
    finally:
        cur.close()
        conn.close()

@app.delete("/favorites/remove")
def remove_favorite(item: RemoveFavorite, user: CurrentUser = Depends(current_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "DELETE FROM favorites WHERE email = %s AND type = %s AND item_id = %s",
            (user.email, item.type, item.id)
        )
        # خطة ذكاء اصطناعي: نحذف بياناتها كمان
        m = re.fullmatch(r"ai-(\d{1,10})", item.id or "")
        if item.type == "plan" and m:
            cur.execute("DELETE FROM ai_plans WHERE id = %s AND email = %s", (int(m.group(1)), user.email))
        conn.commit()
        return {"status": "ok"}
    finally:
        cur.close()
        conn.close()

@app.get("/avatar")
@app.get("/avatar/{email}")   # المسار القديم: الإيميل اللي فيه يُتجاهل
def get_avatar(user: CurrentUser = Depends(current_user), email: Optional[str] = None):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT avatar_url, username FROM users WHERE id = %s", (user.id,))
        row = cur.fetchone()
        # name: عشان الموقع والتطبيق يتزامنون لو تغيّر الاسم من واحد منهم
        return {
            "avatar": row[0] if row and row[0] else "",
            "name": row[1] if row and row[1] else "",
        }
    finally:
        cur.close()
        conn.close()

# --- الدول ---
@app.get("/countries")
def get_countries():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT c.id, c.name, c.description, c.image_url, c.slug,
                   cont.name AS continent
            FROM countries c
            LEFT JOIN continents cont ON c.continent_id = cont.id
            ORDER BY c.name
        """)
        rows = cur.fetchall()
        return [
            {
                "id":          row[0],
                "name":        row[1],
                "description": row[2],
                "image_url":   row[3],
                "slug":        row[4],
                "continent":   row[5],
            }
            for row in rows
        ]
    finally:
        cur.close()
        conn.close()

# --- مدن الدولة ---
@app.get("/countries/{slug}/cities")
def get_cities_by_country(slug: str):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        # جلب الدولة بالـ slug
        cur.execute("SELECT id FROM countries WHERE slug = %s", (slug,))
        country_row = cur.fetchone()
        if not country_row:
            raise HTTPException(status_code=404, detail=f"الدولة '{slug}' غير موجودة")
        country_id = country_row[0]

        cur.execute("""
            SELECT id, slug, name, image_url, description,
                   historic, restaurants, cafes, events_list
            FROM cities
            WHERE country_id = %s
            ORDER BY name
        """, (country_id,))
        rows = cur.fetchall()
        return [
            {
                "id":          row[0],
                "slug":        row[1],
                "name":        row[2],
                "image_url":   row[3],
                "description": row[4],
                "historic":    row[5] or "",
                "restaurants": row[6] or "",
                "cafes":       row[7] or "",
                "events_list": row[8] or "",
            }
            for row in rows
        ]
    finally:
        cur.close()
        conn.close()

# --- الفعاليات ---
@app.get("/events")
def get_events():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT e.id, e.title, e.category, e.description,
                   e.date_info, e.image_url,
                   c.name AS country
            FROM events e
            LEFT JOIN countries c ON e.country_id = c.id
            ORDER BY e.title
        """)
        rows = cur.fetchall()
        return [
            {
                "id":          row[0],
                "title":       row[1],
                "category":    row[2],
                "description": row[3],
                "date_info":   row[4],
                "image_url":   row[5],
                "country":     row[6],
            }
            for row in rows
        ]
    finally:
        cur.close()
        conn.close()

# --- الوصفات ---
@app.get("/recipes")
def get_recipes():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT r.id, r.title, r.category, r.image_url,
                   c.name AS country
            FROM recipes r
            LEFT JOIN countries c ON r.country_id = c.id
            ORDER BY r.title
        """)
        rows = cur.fetchall()
        return [
            {
                "id":       row[0],
                "title":    row[1],
                "category": row[2],
                "image_url": row[3],
                "country":  row[4],
            }
            for row in rows
        ]
    finally:
        cur.close()
        conn.close()

# --- تفاصيل وصفة / فعالية واحدة (للتطبيق) ---
@app.get("/recipes/{recipe_id}")
def get_recipe(recipe_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT r.id, r.title, r.category, r.image_url, c.name,
                   r.ingredients, r.spices, r.sauces, r.steps
            FROM recipes r
            LEFT JOIN countries c ON r.country_id = c.id
            WHERE r.id = %s
        """, (recipe_id,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="الوصفة غير موجودة")
        keys = ["id", "title", "category", "image_url", "country",
                "ingredients", "spices", "sauces", "steps"]
        return {k: (v if v is not None else "") for k, v in zip(keys, row)}
    finally:
        cur.close()
        conn.close()


@app.get("/events/{event_id}")
def get_event(event_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT e.id, e.title, e.category, e.description, e.date_info,
                   e.image_url, c.name, e.duration, e.weather, e.airport,
                   e.activities, e.hotel_price, e.total_cost
            FROM events e
            LEFT JOIN countries c ON e.country_id = c.id
            WHERE e.id = %s
        """, (event_id,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="الفعالية غير موجودة")
        keys = ["id", "title", "category", "description", "date_info",
                "image_url", "country", "duration", "weather", "airport",
                "activities", "hotel_price", "total_cost"]
        return {k: (v if v is not None else "") for k, v in zip(keys, row)}
    finally:
        cur.close()
        conn.close()

# --- رموز التحقق بالإيميل (تسجيل + نسيت كلمة المرور) ---
OTP_TTL_MIN = 10          # صلاحية الرمز بالدقائق
OTP_MAX_ATTEMPTS = 5      # عدد المحاولات المسموحة
OTP_RESEND_SEC = 60       # أقل مدة بين كل إرسال والثاني
OTP_DAILY_MAX = int(os.environ.get("OTP_DAILY_MAX", "10"))  # أقصى عدد رموز لكل إيميل في 24 ساعة
OTP_PURPOSES = ("signup", "reset")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

class SendOtp(BaseModel):
    email: str
    purpose: str = "signup"

class VerifyOtp(BaseModel):
    email: str
    code: str
    purpose: str = "signup"

class ResetPassword(BaseModel):
    email: str
    code: Optional[str] = None
    new_password: str

_OTP_KEY = (os.environ.get("OTP_SECRET") or os.environ.get("RESEND_API_KEY") or secrets.token_hex(32)).encode()

def _hash_code(email: str, code: str) -> str:
    return "h1$" + hmac.new(_OTP_KEY, f"{email}:{code}".encode(), hashlib.sha256).hexdigest()

def _code_ok(email: str, code: str, stored: str) -> bool:
    if stored.startswith("h1$"):
        return hmac.compare_digest(stored, _hash_code(email, code))
    return pwd_context.verify(code, stored)   # رموز قديمة قبل التحديث

def _norm_email(e: str) -> str:
    return (e or "").strip().lower()

def _check_purpose(p: str):
    if p not in OTP_PURPOSES:
        raise HTTPException(status_code=400, detail="نوع الطلب غير معروف")

def _ensure_otp_table(cur):
    cur.execute("""
        CREATE TABLE IF NOT EXISTS email_codes (
            email      TEXT NOT NULL,
            purpose    TEXT NOT NULL,
            code_hash  TEXT NOT NULL,
            expires_at TIMESTAMP NOT NULL,
            attempts   INT NOT NULL DEFAULT 0,
            verified   BOOLEAN NOT NULL DEFAULT FALSE,
            sent_at    TIMESTAMP NOT NULL DEFAULT NOW(),
            PRIMARY KEY (email, purpose)
        );
    """)
    # سجل الإرسال: نعدّ منه الرموز اللي انرسلت لكل إيميل آخر 24 ساعة
    cur.execute("""
        CREATE TABLE IF NOT EXISTS email_code_log (
            email   TEXT NOT NULL,
            sent_at TIMESTAMP NOT NULL DEFAULT NOW()
        );
    """)
    cur.execute("CREATE INDEX IF NOT EXISTS email_code_log_email_idx ON email_code_log (email, sent_at)")

@app.on_event("startup")
def create_otp_table():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        _ensure_otp_table(cur)
        conn.commit()
        try:
            # يمنع حسابين بنفس الاسم لو سجّلوا بنفس اللحظة
            cur.execute("CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique ON users (username)")
            conn.commit()
        except Exception as e:
            conn.rollback()
            print("username unique index skipped:", repr(e))
    finally:
        cur.close()
        conn.close()

def _consume_verified_code(cur, email: str, purpose: str, code: Optional[str] = None):
    """يتأكد إن الإيميل متحقق منه (أو الرمز صحيح) ثم يحذف الرمز عشان ما ينعاد استخدامه"""
    email = _norm_email(email)
    cur.execute("SELECT code_hash, expires_at < NOW(), attempts, verified FROM email_codes WHERE email=%s AND purpose=%s",
                (email, purpose))
    row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=400, detail="لازم تتحقق من بريدك الإلكتروني أولاً")
    code_hash, expired, attempts, verified = row
    if expired:
        raise HTTPException(status_code=400, detail="انتهت صلاحية الرمز، اطلب رمز جديد")
    if not verified:  # الرمز يتأكد منه فقط عبر /api/verify-otp (عشان عداد المحاولات)
        raise HTTPException(status_code=400, detail="لازم تتحقق من بريدك الإلكتروني أولاً")
    cur.execute("DELETE FROM email_codes WHERE email=%s AND purpose=%s", (email, purpose))

@app.post("/api/send-otp")
def send_otp(data: SendOtp):
    email = _norm_email(data.email)
    _check_purpose(data.purpose)
    if not EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="البريد الإلكتروني غير صحيح")
    # التحقق إجباري: لو خدمة الإرسال واقفة ما نكمل
    if not email_enabled():
        raise HTTPException(status_code=503, detail="خدمة رموز التحقق متوقفة مؤقتاً، حاول بعد شوي")

    conn = get_db_connection()
    cur = conn.cursor()
    try:
        _ensure_otp_table(cur)
        cur.execute("SELECT 1 FROM users WHERE LOWER(email)=%s", (email,))
        exists = cur.fetchone() is not None
        if data.purpose == "signup" and exists:
            raise HTTPException(status_code=400, detail="هذا البريد الإلكتروني مسجل لدينا بالفعل")

        cur.execute("SELECT EXTRACT(EPOCH FROM (NOW() - sent_at)) FROM email_codes WHERE email=%s AND purpose=%s",
                    (email, data.purpose))
        row = cur.fetchone()
        if row and row[0] is not None and row[0] < OTP_RESEND_SEC:
            wait = int(OTP_RESEND_SEC - row[0]) + 1
            raise HTTPException(status_code=429, detail=f"انتظر {wait} ثانية قبل ما تطلب رمز جديد")

        # حد يومي لكل إيميل (يحمي من إغراق إيميل شخص برسائل، ومن استهلاك حد Resend)
        cur.execute("DELETE FROM email_code_log WHERE sent_at < NOW() - INTERVAL '2 days'")
        cur.execute("SELECT COUNT(*) FROM email_code_log WHERE email=%s AND sent_at > NOW() - INTERVAL '24 hours'",
                    (email,))
        if cur.fetchone()[0] >= OTP_DAILY_MAX:
            raise HTTPException(status_code=429, detail="وصلت الحد اليومي لرموز التحقق، حاول بكرة")

        # نسيت كلمة المرور لإيميل غير مسجل: نرد بنفس الرد بدون إرسال (عشان محد يعرف الإيميلات المسجلة)
        if data.purpose == "reset" and not exists:
            return {"status": "success", "verification": True, "resend_after": OTP_RESEND_SEC}

        code = f"{secrets.randbelow(1_000_000):06d}"
        cur.execute("""
            INSERT INTO email_codes (email, purpose, code_hash, expires_at, attempts, verified, sent_at)
            VALUES (%s, %s, %s, NOW() + make_interval(mins => %s), 0, FALSE, NOW())
            ON CONFLICT (email, purpose) DO UPDATE SET
                code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
                attempts = 0, verified = FALSE, sent_at = NOW()
        """, (email, data.purpose, _hash_code(email, code), OTP_TTL_MIN))

        result = send_verification_email(email, code, data.purpose)
        if not result.get("success"):
            conn.rollback()
            raise HTTPException(status_code=502, detail="ما قدرنا نرسل الرمز، حاول بعد شوي")
        cur.execute("INSERT INTO email_code_log (email) VALUES (%s)", (email,))
        conn.commit()
        return {"status": "success", "verification": True, "resend_after": OTP_RESEND_SEC}
    finally:
        cur.close()
        conn.close()

@app.post("/api/verify-otp")
def verify_otp(data: VerifyOtp):
    email = _norm_email(data.email)
    _check_purpose(data.purpose)
    code = (data.code or "").strip()
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        _ensure_otp_table(cur)
        cur.execute("SELECT code_hash, expires_at < NOW(), attempts FROM email_codes WHERE email=%s AND purpose=%s",
                    (email, data.purpose))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=400, detail="الرمز غير صحيح")
        code_hash, expired, attempts = row
        if expired:
            raise HTTPException(status_code=400, detail="انتهت صلاحية الرمز، اطلب رمز جديد")
        if attempts >= OTP_MAX_ATTEMPTS:
            raise HTTPException(status_code=429, detail="خلصت المحاولات، اطلب رمز جديد")
        if not re.fullmatch(r"\d{6}", code) or not _code_ok(email, code, code_hash):
            cur.execute("UPDATE email_codes SET attempts = attempts + 1 WHERE email=%s AND purpose=%s",
                        (email, data.purpose))
            conn.commit()
            left = OTP_MAX_ATTEMPTS - attempts - 1
            msg = f"الرمز غير صحيح، باقي لك {left} محاولات" if left > 0 else "خلصت المحاولات، اطلب رمز جديد"
            raise HTTPException(status_code=400, detail=msg)
        cur.execute("UPDATE email_codes SET verified = TRUE WHERE email=%s AND purpose=%s", (email, data.purpose))
        conn.commit()
        return {"status": "success", "verified": True}
    finally:
        cur.close()
        conn.close()

@app.post("/reset-password")
def reset_password(data: ResetPassword):
    email = _norm_email(data.email)
    if not email_enabled():
        raise HTTPException(status_code=503, detail="خدمة استعادة كلمة المرور غير مفعلة حالياً")
    check_password_strength(data.new_password)
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        _ensure_otp_table(cur)
        _consume_verified_code(cur, email, "reset", data.code)
        cur.execute("UPDATE users SET password=%s WHERE LOWER(email)=%s",
                    (pwd_context.hash(data.new_password), email))
        if cur.rowcount == 0:
            raise HTTPException(status_code=400, detail="الحساب غير موجود")
        conn.commit()
        return {"status": "success", "message": "تم تغيير كلمة المرور"}
    except HTTPException:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()

@app.get("/preview-email", response_class=HTMLResponse)
async def preview_email(purpose: str = "signup"):
    rendered_html = get_rendered_template(code="482917", purpose=purpose if purpose in OTP_PURPOSES else "signup")
    return HTMLResponse(content=rendered_html, status_code=200)

# --- مسار المساعدين الذكيين (AI Agents) ---
CHAT_MAX_CHARS = 1000

class ChatMessage(BaseModel):
    message: str
    agent_type: str = "chef"  # chef | guide | traveler
    user_email: Optional[str] = None   # يُتجاهل: الهوية من التوكن
    catalog: list[dict] = []   # بطاقات الصفحة: {ref, name, meta} — المساعد يقترح منها بس
    history: list[dict] = []   # آخر الرسائل: {role, text, picks}

# --- الحد اليومي للذكاء الاصطناعي: محفوظ في جدول ai_usage (يحمي حصة Gemini) ---
CHAT_DAILY_LIMIT = 50          # رسائل المساعدين الثلاثة مع بعض
PLAN_DAILY_LIMIT = 10          # الخطط الجديدة
PLAN_EDIT_DAILY_LIMIT = 20     # التعديلات لحالها، ما تاكل من حد الخطط الجديدة

def _ai_usage_sql(sql: str, args: tuple):
    conn = get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(sql, args)
        row = cur.fetchone()
        conn.commit()
        cur.close()
        return row
    finally:
        conn.close()

def _ai_take(email: str, kind: str, limit: int, over: str):
    """يحسب استخدام واحد ويرجع مفتاحه (عشان _ai_refund)، أو يرفض إذا وصل المستخدم حده"""
    key = (email.strip().lower(), datetime.now(timezone.utc).date(), kind)
    try:
        row = _ai_usage_sql("""
            INSERT INTO ai_usage (email, day, kind, used) VALUES (%s, %s, %s, 1)
            ON CONFLICT (email, day, kind) DO UPDATE SET used = ai_usage.used + 1
            WHERE ai_usage.used < %s
            RETURNING used;
        """, key + (limit,))
    except Exception as e:   # خلل بالعداد ما يوقف الميزة
        print(f"[ai_usage] take {kind}: {e!r}")
        return None
    if row is None:
        raise HTTPException(status_code=429, detail=over)
    return key

def _ai_refund(key):
    """الفشل ما يُحسب من حد المستخدم"""
    if not key:
        return
    try:
        _ai_usage_sql("""
            UPDATE ai_usage SET used = GREATEST(used - 1, 0)
            WHERE email = %s AND day = %s AND kind = %s RETURNING used;
        """, key)
    except Exception as e:
        print(f"[ai_usage] refund {key[2]}: {e!r}")

@app.post("/api/chat")
def chat_with_chef(chat: ChatMessage, user: Optional[CurrentUser] = Depends(optional_user)):
    chat.message = (chat.message or "").strip()
    if not chat.message:
        raise HTTPException(status_code=400, detail="اكتب رسالتك أول")
    if len(chat.message) > CHAT_MAX_CHARS:
        raise HTTPException(status_code=400, detail=f"الرسالة طويلة، الحد {CHAT_MAX_CHARS} حرف")
    if chat.agent_type not in ("chef", "guide", "traveler"):
        chat.agent_type = "chef"
    used = _ai_take(user.email, "chat", CHAT_DAILY_LIMIT, "وصلت الحد اليومي لرسائل المساعد، نكمل بكرة") if user else None
    try:
        reply, is_auth, picks = ask_chef_agent(chat.message, chat.agent_type, user.email if user else None,
                                               chat.catalog, chat.history)
        if not is_auth:
            return {"status": "unauthorized", "reply": reply}
        return {"status": "success", "reply": reply, "picks": picks}
    except ChatBusy:
        _ai_refund(used)
        return {"status": "busy", "reply": "فيه ضغط على المساعد الحين، جرّب مرة ثانية"}
    except Exception as e:
        _ai_refund(used)
        raise _server_error("api/chat", e)


# --- بلاغ عن محتوى الذكاء الاصطناعي (من داخل التطبيق، شرط قوقل بلاي) ---
REPORT_DAILY_LIMIT = 20
REPORT_REASONS = {"offensive": "مسيء أو غير لائق", "wrong": "معلومة غلط", "not_halal": "فيه شي مو حلال", "other": "شي ثاني"}

class AiReport(BaseModel):
    source: str = ""     # المساعد أو الخطة اللي طلع منها
    reason: str = "other"
    note: str = ""
    content: str = ""    # النص المبلّغ عنه

@app.post("/api/report")
def report_ai(data: AiReport, user: CurrentUser = Depends(current_user)):
    content = (data.content or "").strip()[:8000]
    if not content:
        raise HTTPException(status_code=400, detail="ما فيه محتوى نبلّغ عنه")
    if not email_enabled():
        raise HTTPException(status_code=503, detail="البلاغات متوقفة مؤقتاً، حاول بعد شوي")
    used = _ai_take(user.email, "report", REPORT_DAILY_LIMIT, "وصلت الحد اليومي للبلاغات، حاول بكرة")
    source = re.sub(r"\s+", " ", data.source or "").strip()[:80] or "سفرة"
    text = (f"السبب: {REPORT_REASONS.get(data.reason, REPORT_REASONS['other'])}\n"
            f"المصدر: {source}\nالمستخدم: {user.email}\n"
            f"ملاحظته: {(data.note or '').strip()[:1000] or '-'}\n\n--- المحتوى ---\n{content}")
    if not send_report_email(f"بلاغ ذكاء اصطناعي: {source}", text, user.email):
        _ai_refund(used)
        raise HTTPException(status_code=502, detail="ما قدرنا نرسل البلاغ، حاول بعد شوي")
    return {"status": "success"}


# --- مخطط الرحلة بالذكاء الاصطناعي ---
class PlanRequest(BaseModel):
    country_id: str
    country_name: str
    budget: int
    people: int = 1
    duration: int = 5
    trip_type: Optional[str] = None
    hotel_stars: Optional[int] = None
    activities: list[str] = []
    estimated_cost: int = 0
    # من صفحة الدولة في الموقع: عناصر لها روابط حقيقية
    page_cities: list[dict] = []
    page_recipes: list[dict] = []
    page_events: list[dict] = []


_PLAN_REF_RE = re.compile(r"[A-Za-z0-9_\-]{1,80}")

def _plan_txt(v, n: int) -> str:
    return re.sub(r"[<>]", "", str(v) if isinstance(v, (str, int, float)) else "").replace("\n", " ").strip()[:n]

def _plan_ref(v) -> str:
    v = v.strip() if isinstance(v, str) else ""
    return v if _PLAN_REF_RE.fullmatch(v) else ""

def _plan_img(v) -> str:
    v = _plan_txt(v, 500)
    return v if v.startswith("https://res.cloudinary.com/") else ""

def _clean_page_cities(items) -> list:
    out = []
    for c in (items or [])[:40]:
        if not isinstance(c, dict):
            continue
        name = _plan_txt(c.get("name"), 80)
        if not name:
            continue
        out.append({
            "ref": _plan_ref(c.get("ref")), "name": name, "img": _plan_img(c.get("img")),
            "desc": _plan_txt(c.get("desc"), 400), "historic": _plan_txt(c.get("historic"), 1500),
            "restaurants": _plan_txt(c.get("restaurants"), 1500), "cafes": _plan_txt(c.get("cafes"), 1500),
            "events": _plan_txt(c.get("events"), 1500),
        })
    return out

def _clean_page_items(items) -> list:
    out = []
    for it in (items or [])[:25]:
        if not isinstance(it, dict):
            continue
        ref, name = _plan_ref(it.get("ref")), _plan_txt(it.get("name"), 80)
        if ref and name:
            out.append({"ref": ref, "name": name})
    return out

@app.post("/api/plan")
def ai_plan(req: PlanRequest, user: CurrentUser = Depends(current_user)):
    if not re.fullmatch(r"[a-z0-9_]{2,40}", req.country_id or ""):
        raise HTTPException(status_code=400, detail="دولة غير صالحة")
    name = re.sub(r"[^\w\s\-–]", "", req.country_name or "", flags=re.UNICODE).strip()[:40]
    if not name:
        raise HTTPException(status_code=400, detail="دولة غير صالحة")
    budget   = max(500, min(req.budget, 1_000_000))
    people   = max(1, min(req.people, 20))
    duration = max(1, min(req.duration, 30))
    trip_type   = req.trip_type if req.trip_type in PLAN_TRIP_TYPES else None
    hotel_stars = req.hotel_stars if req.hotel_stars in (3, 4, 5) else None
    activities  = [a for a in dict.fromkeys(req.activities) if a in PLAN_ACTIVITIES]
    estimated_cost = max(0, min(req.estimated_cost, 10_000_000))

    used = _ai_take(user.email, "plan", PLAN_DAILY_LIMIT, "وصلت الحد اليومي لخطط الذكاء الاصطناعي، جرّب بكرة")

    try:
        result = ask_plan_agent(req.country_id, name, budget, people, duration,
                                trip_type, hotel_stars, activities, estimated_cost,
                                _clean_page_cities(req.page_cities),
                                _clean_page_items(req.page_recipes),
                                _clean_page_items(req.page_events))
    except Exception as e:
        _ai_refund(used)
        raise _server_error("api/plan", e)

    if result["status"] == "locked":
        raise HTTPException(status_code=409, detail="هذي الدولة قريباً على سفرة")
    if result["status"] == "no_cities":
        raise HTTPException(status_code=404, detail="ما أضفنا مدن هذي الدولة بعد")
    if result["status"] != "success":
        _ai_refund(used)
        raise HTTPException(status_code=502, detail="حصل ضغط بسيط، حاول بعد لحظات")
    return result


# --- عدّل الخطة: المستخدم يكتب اللي يبيه وتتعدل نفس الخطة ---
class PlanEditRequest(BaseModel):
    country_id: str
    country_name: str
    budget: int = 0
    people: int = 1
    plan: dict
    instruction: str
    day: int = 0               # اليوم المفتوح قدام المستخدم
    page_cities: list[dict] = []
    page_recipes: list[dict] = []
    page_events: list[dict] = []

@app.post("/api/plan/edit")
def edit_ai_plan(req: PlanEditRequest, user: CurrentUser = Depends(current_user)):
    if not re.fullmatch(r"[a-z0-9_]{2,40}", req.country_id or ""):
        raise HTTPException(status_code=400, detail="دولة غير صالحة")
    name = re.sub(r"[^\w\s\-–]", "", req.country_name or "", flags=re.UNICODE).strip()[:40]
    plan = _clean_saved_plan(req.plan or {})
    instruction = _plan_txt(req.instruction, 200)
    if not name or not plan["days"]:
        raise HTTPException(status_code=400, detail="الخطة فاضية")
    if len(instruction) < 2:
        raise HTTPException(status_code=400, detail="اكتب وش تبي تغيّر في الخطة")
    budget = max(0, min(req.budget, 1_000_000))
    people = max(1, min(req.people, 20))
    days = len(plan["days"])

    used = _ai_take(user.email, "plan_edit", PLAN_EDIT_DAILY_LIMIT, "وصلت الحد اليومي لتعديل الخطط، جرّب بكرة")

    try:
        result = ask_plan_agent(req.country_id, name, budget, people, days, None, None, [], 0,
                                _clean_page_cities(req.page_cities),
                                _clean_page_items(req.page_recipes),
                                _clean_page_items(req.page_events),
                                current_plan=plan, instruction=instruction,
                                focus_day=req.day if 1 <= req.day <= days else 0)
    except Exception as e:
        _ai_refund(used)
        raise _server_error("api/plan/edit", e)

    if result["status"] == "rejected":
        raise HTTPException(status_code=422, detail=result["note"] or "ما قدرنا ننفذ هذا التعديل، جرّب تكتبه بطريقة ثانية")
    if result["status"] == "locked":
        raise HTTPException(status_code=409, detail="هذي الدولة قريباً على سفرة")
    if result["status"] == "no_cities":
        raise HTTPException(status_code=404, detail="ما أضفنا مدن هذي الدولة بعد")
    if result["status"] != "success":
        _ai_refund(used)
        raise HTTPException(status_code=502, detail="حصل ضغط بسيط، حاول بعد لحظات")
    result["budget"] = max(500, min(result["budget"], 1_000_000)) if result["budget"] > 0 else budget
    result["people"] = min(result["people"], 20) if result["people"] > 0 else people
    return result


# --- حفظ خطط الذكاء الاصطناعي ---
PLAN_SAVE_MAX = 50   # أقصى عدد خطط محفوظة لكل مستخدم

class SavePlan(BaseModel):
    country_id: str
    country_name: str
    img: str = ""
    budget: int = 0
    people: int = 1
    duration: int = 1
    plan: dict

def _clean_saved_plan(plan: dict) -> dict:
    """نعيد بناء الخطة من الحقول المعروفة فقط (ما نخزن أي شي ثاني يرسله المتصفح)"""
    days = []
    for d in (plan.get("days") or [])[:30]:
        if not isinstance(d, dict):
            continue
        def item(x):
            if not isinstance(x, dict):
                return None
            ref, nm = _plan_ref(x.get("ref")), _plan_txt(x.get("name"), 80)
            return {"ref": ref, "name": nm} if ref and nm else None
        try:
            day_no = int(d.get("day"))
        except (TypeError, ValueError):
            continue
        stops = []
        for st in (d.get("stops") or [])[:6]:
            if not isinstance(st, dict):
                continue
            t, nm = st.get("type"), _plan_txt(st.get("name"), 120)
            if not nm:
                continue
            if t == "place" and st.get("kind") in ("historic", "restaurant", "cafe", "activity"):
                stops.append({"type": "place", "kind": st["kind"], "name": nm})
            elif t in ("recipe", "event") and _plan_ref(st.get("ref")):
                stops.append({"type": t, "ref": _plan_ref(st.get("ref")), "name": nm[:80]})
        day = {
            "day": max(1, min(day_no, 30)),
            "city_name": _plan_txt(d.get("city_name"), 80),
            "city_ref": _plan_ref(d.get("city_ref")) or None,
            "image_url": _plan_img(d.get("image_url")) or None,
            "title": _plan_txt(d.get("title"), 120),
            "stops": stops,
        }
        # خطط قديمة (صباحاً/ظهراً/مساءً)
        for f in ("morning", "afternoon", "evening"):
            if d.get(f):
                day[f] = _plan_txt(d.get(f), 400)
        for f in ("recipe", "event"):
            if item(d.get(f)):
                day[f] = item(d.get(f))
        days.append(day)
    tips = [_plan_txt(t, 200) for t in (plan.get("tips") or [])[:4] if isinstance(t, str)]
    return {"summary": _plan_txt(plan.get("summary"), 500), "days": days, "tips": tips}

@app.post("/api/plans/save")
def save_ai_plan(req: SavePlan, user: CurrentUser = Depends(current_user)):
    if not re.fullmatch(r"[a-z0-9_]{2,40}", req.country_id or ""):
        raise HTTPException(status_code=400, detail="دولة غير صالحة")
    name = _plan_txt(req.country_name, 40)
    plan = _clean_saved_plan(req.plan or {})
    if not name or not plan["days"]:
        raise HTTPException(status_code=400, detail="الخطة فاضية")
    budget   = max(0, min(req.budget, 1_000_000))
    people   = max(1, min(req.people, 20))
    duration = max(1, min(req.duration, 30))
    img = _plan_img(req.img)
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT COUNT(*) FROM ai_plans WHERE email = %s", (user.email,))
        if cur.fetchone()[0] >= PLAN_SAVE_MAX:
            raise HTTPException(status_code=400, detail=f"وصلت الحد ({PLAN_SAVE_MAX} خطة)، احذف خطة قديمة من ملفك الشخصي")
        params = {"budget": budget, "people": people, "duration": duration}
        cur.execute(
            "INSERT INTO ai_plans (email, country_id, country_name, img, params, plan) "
            "VALUES (%s, %s, %s, %s, %s::jsonb, %s::jsonb) RETURNING id",
            (user.email, req.country_id, name, img, _plan_json.dumps(params, ensure_ascii=False),
             _plan_json.dumps(plan, ensure_ascii=False)))
        plan_id = cur.fetchone()[0]
        fav_name = f"✨ {name} – {budget:,} ريال – {duration} أيام"
        cur.execute(
            "INSERT INTO favorites (email, type, item_id, name, img) VALUES (%s, 'plan', %s, %s, %s) ON CONFLICT DO NOTHING",
            (user.email, f"ai-{plan_id}", fav_name, img))
        conn.commit()
        return {"status": "ok", "id": plan_id}
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise _server_error("api/plans/save", e)
    finally:
        cur.close()
        conn.close()

class UpdatePlan(BaseModel):
    budget: int = 0
    people: int = 1
    plan: dict

@app.patch("/api/plans/{plan_id}")
def update_ai_plan(plan_id: int, req: UpdatePlan, user: CurrentUser = Depends(current_user)):
    plan = _clean_saved_plan(req.plan or {})
    if not plan["days"]:
        raise HTTPException(status_code=400, detail="الخطة فاضية")
    budget   = max(0, min(req.budget, 1_000_000))
    people   = max(1, min(req.people, 20))
    duration = len(plan["days"])
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        params = {"budget": budget, "people": people, "duration": duration}
        cur.execute(
            "UPDATE ai_plans SET plan = %s::jsonb, params = %s::jsonb WHERE id = %s AND email = %s RETURNING country_name",
            (_plan_json.dumps(plan, ensure_ascii=False), _plan_json.dumps(params, ensure_ascii=False), plan_id, user.email))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="الخطة غير موجودة")
        cur.execute("UPDATE favorites SET name = %s WHERE email = %s AND type = 'plan' AND item_id = %s",
                    (f"✨ {row[0]} – {budget:,} ريال – {duration} أيام", user.email, f"ai-{plan_id}"))
        conn.commit()
        return {"status": "ok", "id": plan_id}
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise _server_error("api/plans/update", e)
    finally:
        cur.close()
        conn.close()

@app.get("/api/plans/{plan_id}")
def get_ai_plan(plan_id: int, user: CurrentUser = Depends(current_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "SELECT id, country_id, country_name, img, params, plan FROM ai_plans WHERE id = %s AND email = %s",
            (plan_id, user.email))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="الخطة غير موجودة")
        return {"id": row[0], "country_id": row[1], "country_name": row[2], "img": row[3],
                "params": row[4], "plan": row[5]}
    finally:
        cur.close()
        conn.close()


# ─────────────────────────────────────────────────────────────────────────────
# Admin endpoints
# ─────────────────────────────────────────────────────────────────────────────

class AdminCheck(BaseModel):
    email: Optional[str] = None   # يُتجاهل: الهوية من التوكن

class ToggleCountry(BaseModel):
    id: str           # مثل: "saudi"
    ready: bool
    email: Optional[str] = None   # يُتجاهل: الصلاحية من التوكن

class SetCountryStatus(BaseModel):
    id: str
    status: str       # active | coming_soon | in_development
    email: Optional[str] = None   # يُتجاهل: الصلاحية من التوكن

class SetCountryImage(BaseModel):
    id: str
    image_url: Optional[str] = None   # فاضي/null = استرجاع الأصلية
    email: Optional[str] = None   # يُتجاهل: الصلاحية من التوكن


class SetSiteImage(BaseModel):
    key:       str               # home_countries | home_events | home_recipes | home_plan
    image_url: Optional[str] = None
    email:     Optional[str] = None   # يُتجاهل: الصلاحية من التوكن


class SetAdmin(BaseModel):
    email: str        # إيميل المستخدم المراد منحه صلاحية الأدمن
    admin_email: Optional[str] = None  # يُتجاهل: الصلاحية من التوكن


@app.post("/admin/check")
def admin_check(data: Optional[AdminCheck] = None, admin: CurrentUser = Depends(admin_user)):
    """يتحقق هل صاحب التوكن أدمن — يرجع {"admin": true} أو 403"""
    return {"admin": True, "email": admin.email}


@app.post("/admin/toggle-country")
def toggle_country(data: ToggleCountry, admin: CurrentUser = Depends(admin_user)):
    """يحدّث حالة ready لدولة في قاعدة البيانات"""
    # تحقق من صلاحية الأدمن
    conn = get_db_connection()
    cur = conn.cursor()
    try:

        # حدّث أو أضف override
        cur.execute("""
            INSERT INTO country_ready_overrides (country_id, is_ready, updated_by)
            VALUES (%s, %s, %s)
            ON CONFLICT (country_id) DO UPDATE
                SET is_ready   = EXCLUDED.is_ready,
                    updated_by = EXCLUDED.updated_by,
                    updated_at = NOW()
        """, (data.id, data.ready, admin.email))
        conn.commit()
        return {"status": "success", "id": data.id, "ready": data.ready}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.post("/admin/set-country-status")
def set_country_status(data: SetCountryStatus, admin: CurrentUser = Depends(admin_user)):
    """يحدّث حالة الدولة — يدعم 3 حالات"""
    valid_statuses = ('active', 'coming_soon', 'in_development')
    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"حالة غير صحيحة — المسموح: {valid_statuses}")

    conn = get_db_connection()
    cur = conn.cursor()
    try:

        cur.execute("""
            INSERT INTO country_status (country_id, status, updated_by)
            VALUES (%s, %s, %s)
            ON CONFLICT (country_id) DO UPDATE
                SET status     = EXCLUDED.status,
                    updated_by = EXCLUDED.updated_by,
                    updated_at = NOW()
        """, (data.id, data.status, admin.email))
        conn.commit()
        return {"status": "success", "id": data.id, "new_status": data.status}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.post("/admin/set-admin")
def set_admin(data: SetAdmin, admin: CurrentUser = Depends(admin_user)):
    """يمنح صلاحية الأدمن لمستخدم — محمي: صاحب التوكن لازم يكون أدمن"""
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        # تحقق من وجود المستخدم المستهدف
        cur.execute("SELECT id FROM users WHERE email = %s", (data.email,))
        target = cur.fetchone()
        if not target:
            raise HTTPException(status_code=404, detail="المستخدم غير موجود")

        # امنحه صلاحية الأدمن
        cur.execute(
            "UPDATE users SET is_admin = TRUE WHERE email = %s",
            (data.email,)
        )
        conn.commit()
        return {"status": "success", "email": data.email}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.post("/admin/remove-admin")
def remove_admin(data: SetAdmin, admin: CurrentUser = Depends(admin_user)):
    """يسحب صلاحية الأدمن من مستخدم"""
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT id FROM users WHERE email = %s", (data.email,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="المستخدم غير موجود")
        cur.execute("UPDATE users SET is_admin = FALSE WHERE email = %s", (data.email,))
        conn.commit()
        return {"status": "success", "email": data.email}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.get("/admin/admins")
def list_admins(admin: CurrentUser = Depends(admin_user), admin_email: Optional[str] = None):
    """يرجع قائمة المستخدمين الأدمن"""
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT email, username FROM users WHERE is_admin = TRUE ORDER BY email")
        rows = cur.fetchall()
        return {"admins": [{"email": r[0], "username": r[1]} for r in rows]}
    finally:
        cur.close()
        conn.close()


@app.get("/country-states")
def get_country_states():
    """يرجع حالة كل الدول — يقرأ من country_status أولاً ثم country_ready_overrides"""
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        result = {}
        # القديم للتوافق
        cur.execute("SELECT country_id, is_ready FROM country_ready_overrides")
        for row in cur.fetchall():
            result[row[0]] = 'active' if row[1] else 'coming_soon'
        # الجديد يغلب القديم
        cur.execute("SELECT country_id, status FROM country_status")
        for row in cur.fetchall():
            result[row[0]] = row[1]
        return result
    finally:
        cur.close()
        conn.close()

@app.get("/countries/status")
def get_countries_status():
    """يرجع لكل دولة: id، status، image_url — المصدر الموحد للصور"""
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        # اقرأ القديم للتوافق
        result = {}
        cur.execute("SELECT country_id, is_ready FROM country_ready_overrides")
        for row in cur.fetchall():
            cid = row[0]
            result[cid] = {"id": cid, "status": "active" if row[1] else "coming_soon", "image_url": None}
        # الجديد يغلب القديم
        cur.execute("SELECT country_id, status, image_url FROM country_status")
        for row in cur.fetchall():
            cid = row[0]
            if cid in result:
                result[cid]["status"]    = row[1]
                result[cid]["image_url"] = row[2]
            else:
                result[cid] = {"id": cid, "status": row[1], "image_url": row[2]}
        return list(result.values())
    finally:
        cur.close()
        conn.close()


@app.post("/admin/set-country-image")
def set_country_image(data: SetCountryImage, admin: CurrentUser = Depends(admin_user)):
    """يحدّث image_url لدولة — محمي بـ is_admin"""
    # تحقق من الرابط إن كان موجوداً
    if data.image_url and not data.image_url.startswith("https://"):
        raise HTTPException(status_code=400, detail="image_url يجب أن يبدأ بـ https://")

    conn = get_db_connection()
    cur = conn.cursor()
    try:

        # image_url فاضي أو None = استرجاع الأصلية
        img_val = data.image_url if data.image_url else None

        cur.execute("""
            INSERT INTO country_status (country_id, image_url, updated_by)
            VALUES (%s, %s, %s)
            ON CONFLICT (country_id) DO UPDATE
                SET image_url  = EXCLUDED.image_url,
                    updated_by = EXCLUDED.updated_by,
                    updated_at = NOW()
        """, (data.id, img_val, admin.email))
        conn.commit()
        return {"status": "success", "id": data.id, "image_url": img_val}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.get("/site-images")
def get_site_images():
    """يرجع صور الكروت الأربعة على الرئيسية — {key: image_url}"""
    VALID_KEYS = ('home_countries', 'home_events', 'home_recipes', 'home_plan')
    conn = get_db_connection()
    cur  = conn.cursor()
    try:
        cur.execute("SELECT key, image_url FROM site_images WHERE key = ANY(%s)", (list(VALID_KEYS),))
        result = {k: None for k in VALID_KEYS}
        for row in cur.fetchall():
            result[row[0]] = row[1]
        return result
    finally:
        cur.close()
        conn.close()


@app.post("/admin/set-site-image")
def set_site_image(data: SetSiteImage, admin: CurrentUser = Depends(admin_user)):
    """يحدّث image_url لمفتاح صورة رئيسية — محمي بـ is_admin"""
    VALID_KEYS = ('home_countries', 'home_events', 'home_recipes', 'home_plan')
    if data.key not in VALID_KEYS:
        raise HTTPException(status_code=400, detail=f"مفتاح غير صحيح — المسموح: {VALID_KEYS}")
    if data.image_url and not data.image_url.startswith("https://"):
        raise HTTPException(status_code=400, detail="image_url يجب أن يبدأ بـ https://")

    conn = get_db_connection()
    cur  = conn.cursor()
    try:

        img_val = data.image_url if data.image_url else None
        cur.execute("""
            INSERT INTO site_images (key, image_url, updated_by)
            VALUES (%s, %s, %s)
            ON CONFLICT (key) DO UPDATE
                SET image_url  = EXCLUDED.image_url,
                    updated_by = EXCLUDED.updated_by,
                    updated_at = NOW()
        """, (data.key, img_val, admin.email))
        conn.commit()
        return {"status": "success", "key": data.key, "image_url": img_val}
    except HTTPException as he:
        raise he
    except Exception as e:
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


# ─────────────────────────────────────────────────────────────────────────────
# Content update endpoint
# ─────────────────────────────────────────────────────────────────────────────

import json as _json

class UpdateCard(BaseModel):
    type:        str          # country | event | recipe | city
    id:          str          # card id
    country_id:  Optional[str] = None
    continent:   Optional[str] = None
    fields:      dict         # الحقول المعدّلة
    admin_email: Optional[str] = None   # يُتجاهل: الصلاحية من التوكن


@app.patch("/admin/update-card")
def update_card(data: UpdateCard, admin: CurrentUser = Depends(admin_user)):
    """يحفظ تعديلات كرت في DB ويحاول تحديث الـ HTML file لو FRONTEND_PATH محدد"""
    valid_types = ('country', 'event', 'recipe', 'city')
    if data.type not in valid_types:
        raise HTTPException(status_code=400, detail=f"نوع غير صحيح — المسموح: {valid_types}")

    conn = get_db_connection()
    cur  = conn.cursor()
    try:
        # احفظ في DB
        cur.execute("""
            INSERT INTO card_overrides (card_type, card_id, fields, updated_by)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (card_type, card_id) DO UPDATE
                SET fields     = card_overrides.fields || EXCLUDED.fields,
                    updated_by = EXCLUDED.updated_by,
                    updated_at = NOW()
        """, (data.type, data.id, _json.dumps(data.fields, ensure_ascii=False), admin.email))
        conn.commit()

        # حاول تحديث الـ HTML file لو FRONTEND_PATH متاح
        html_updated = False
        frontend_path = os.environ.get('FRONTEND_PATH', '')
        if frontend_path:
            html_updated = _update_html_file(frontend_path, data)

        return {
            "status": "success",
            "db_saved": True,
            "html_updated": html_updated,
            "type": data.type,
            "id": data.id
        }
    except HTTPException as he:
        raise he
    except Exception as e:
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


def _update_html_file(frontend_path: str, data: UpdateCard) -> bool:
    """يحدث الـ data-* attributes في الملف HTML المناسب"""
    import re as _re

    try:
        # حدد الملف المستهدف
        if data.type == 'event':
            file_path = os.path.join(frontend_path, 'events', 'events.html')
        elif data.type == 'recipe':
            file_path = os.path.join(frontend_path, 'recipes', 'recipes.html')
        elif data.type == 'country':
            file_path = os.path.join(frontend_path, 'countries', 'countries.html')
        elif data.type == 'city':
            # المدن موجودة في صفحات الدول
            if not data.country_id or not data.continent:
                return False
            file_path = os.path.join(
                frontend_path, 'countries', 'country',
                data.continent, f'{data.country_id}.html'
            )
        else:
            return False

        if not os.path.exists(file_path):
            return False

        with open(file_path, encoding='utf-8') as f:
            html = f.read()

        fields = data.fields

        if data.type == 'event':
            # ابحث عن .event-item button بنفس id الـ card
            # id الكرت هو id على .event-card div
            card_id = data.id
            # استبدل data-title, data-img, data-desc, إلخ داخل الكرت
            def replace_event_attrs(m):
                block = m.group(0)
                attr_map = {
                    'name': 'data-title', 'img': 'data-img', 'desc': 'data-desc',
                    'date': 'data-date', 'location': 'data-location',
                    'duration': 'data-duration', 'weather': 'data-weather',
                    'airport': 'data-airport', 'activities': 'data-activities',
                    'hotelPrice': 'data-hotel-price', 'total': 'data-total'
                }
                for field_key, attr in attr_map.items():
                    if field_key in fields:
                        val = fields[field_key].replace('"', '&quot;')
                        block = _re.sub(
                            rf'{attr}="[^"]*"',
                            f'{attr}="{val}"',
                            block
                        )
                return block

            pattern = rf'<div class="event-card"[^>]*\bid="{_re.escape(card_id)}"[\s\S]*?</div>\s*</div>'
            html_new = _re.sub(pattern, replace_event_attrs, html)

        elif data.type == 'recipe':
            card_id = data.id

            def replace_recipe_attrs(m):
                block = m.group(0)
                attr_map = {
                    'name': 'data-title', 'img': 'data-img',
                    'ingredients': 'data-ingredients', 'spices': 'data-spices',
                    'sauces': 'data-sauces', 'steps': 'data-steps'
                }
                for field_key, attr in attr_map.items():
                    if field_key in fields:
                        val = fields[field_key].replace('"', '&quot;')
                        block = _re.sub(rf'{attr}="[^"]*"', f'{attr}="{val}"', block)
                if 'country' in fields:
                    val = fields['country'].replace('"', '&quot;')
                    block = _re.sub(r'data-country="[^"]*"', f'data-country="{val}"', block)
                return block

            pattern = rf'<div class="foods-card"[^>]*\bid="{_re.escape(card_id)}"[\s\S]*?</div>\s*</div>'
            html_new = _re.sub(pattern, replace_recipe_attrs, html)

        elif data.type == 'country':
            # countries.html — كرت الدولة
            def replace_country_card(m):
                block = m.group(0)
                if 'img' in fields:
                    block = _re.sub(r'<img src="[^"]+"', f'<img src="{fields["img"]}"', block, count=1)
                if 'name' in fields:
                    block = _re.sub(r'<h1>[^<]*</h1>', f'<h1>{fields["name"]}</h1>', block)
                return block

            pattern = rf'<div class="country-card[^"]*"[^>]*{_re.escape(data.id)}[^>]*>[\s\S]*?</div>\s*</div>'
            html_new = _re.sub(pattern, replace_country_card, html)

        elif data.type == 'city':
            city_name = data.fields.get('name') or data.id.split('__')[-1].replace('_', ' ')

            def replace_city_attrs(m):
                block = m.group(0)
                attr_map = {
                    'name': 'data-name', 'img': 'data-img', 'desc': 'data-desc',
                    'historic': 'data-historic', 'restaurants': 'data-restaurants',
                    'cafes': 'data-cafes', 'events': 'data-events'
                }
                for field_key, attr in attr_map.items():
                    if field_key in fields:
                        val = fields[field_key].replace('"', '&quot;')
                        block = _re.sub(rf'{attr}="[^"]*"', f'{attr}="{val}"', block)
                return block

            original_name = data.id.split('__')[-1].replace('_', ' ')
            pattern = rf'<div class="cite"[^>]*data-name="{_re.escape(original_name)}"[\s\S]*?</div>\s*</div>'
            html_new = _re.sub(pattern, replace_city_attrs, html)

        else:
            return False

        if html_new != html:
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(html_new)
            return True
        return False

    except Exception:
        return False


@app.get("/card-overrides")
def get_card_overrides():
    """يرجع كل تعديلات الكروت المحفوظة"""
    conn = get_db_connection()
    cur  = conn.cursor()
    try:
        cur.execute("SELECT card_type, card_id, fields FROM card_overrides")
        rows = cur.fetchall()
        result = {}
        for row in rows:
            card_type, card_id, fields = row
            if card_type not in result:
                result[card_type] = {}
            result[card_type][card_id] = fields
        return result
    finally:
        cur.close()
        conn.close()


# --- نشاط المستخدم ---
@app.post("/user/ping")
def user_ping(data: Optional[PingUser] = None, user: CurrentUser = Depends(current_user)):
    """يحدّث last_seen للمستخدم — يُستدعى كل دقيقتين"""
    conn = get_db_connection()
    cur  = conn.cursor()
    try:
        cur.execute(
            "UPDATE users SET last_seen = NOW() WHERE id = %s",
            (user.id,)
        )
        conn.commit()
        return {"ok": True}
    finally:
        cur.close()
        conn.close()


@app.get("/admin/users")
def list_users(admin: CurrentUser = Depends(admin_user), admin_email: Optional[str] = None):
    """يرجع كل المستخدمين مع last_seen وعدد المفضلة — للأدمن فقط"""
    conn = get_db_connection()
    cur  = conn.cursor()
    try:

        cur.execute("""
            SELECT
                u.username,
                u.email,
                u.created_at,
                u.last_seen,
                u.is_admin,
                COUNT(f.id) AS fav_count
            FROM users u
            LEFT JOIN favorites f ON f.email = u.email
            GROUP BY u.id, u.username, u.email, u.created_at, u.last_seen, u.is_admin
            ORDER BY u.created_at DESC
        """)
        rows = cur.fetchall()
        from datetime import datetime, timezone, timedelta
        ONLINE_THRESHOLD = timedelta(minutes=5)
        now = datetime.now(timezone.utc)

        users = []
        for r in rows:
            username, email, created_at, last_seen, is_admin, fav_count = r
            # نحسب is_online
            online = False
            if last_seen:
                ls = last_seen
                if ls.tzinfo is None:
                    ls = ls.replace(tzinfo=timezone.utc)
                online = (now - ls) < ONLINE_THRESHOLD
            users.append({
                "username": username,
                "email": email,
                "created_at": created_at.isoformat() if created_at else None,
                "last_seen": last_seen.isoformat() if last_seen else None,
                "is_admin": bool(is_admin),
                "is_online": online,
                "fav_count": fav_count or 0,
            })
        online_count = sum(1 for u in users if u["is_online"])
        return {"users": users, "total": len(users), "online": online_count}
    finally:
        cur.close()
        conn.close()


# --- إضافة وحذف المحتوى من لوحة التحكم ---
class AddCity(BaseModel):
    admin_email: Optional[str] = None   # يُتجاهل
    country_slug: str
    name: str
    slug: Optional[str] = None
    image_url: Optional[str] = ""
    description: Optional[str] = ""
    historic: Optional[str] = ""
    restaurants: Optional[str] = ""
    cafes: Optional[str] = ""
    events_list: Optional[str] = ""

class AddEvent(BaseModel):
    admin_email: Optional[str] = None   # يُتجاهل
    country_slug: str
    title: str
    category: Optional[str] = ""
    description: Optional[str] = ""
    date_info: Optional[str] = ""
    image_url: Optional[str] = ""
    duration: Optional[str] = ""
    weather: Optional[str] = ""
    airport: Optional[str] = ""
    activities: Optional[str] = ""
    hotel_price: Optional[str] = ""
    total_cost: Optional[str] = ""

class AddRecipe(BaseModel):
    admin_email: Optional[str] = None   # يُتجاهل
    country_slug: str
    title: str
    category: Optional[str] = ""
    image_url: Optional[str] = ""
    ingredients: Optional[str] = ""
    spices: Optional[str] = ""
    sauces: Optional[str] = ""
    steps: Optional[str] = ""


@app.on_event("startup")
def add_admin_content_columns():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        for table in ("cities", "events", "recipes"):
            cur.execute(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS added_by_admin BOOLEAN DEFAULT FALSE;")
        conn.commit()
    finally:
        cur.close()
        conn.close()


def _country_id_for_slug(cur, slug: str) -> int:
    cur.execute("SELECT id FROM countries WHERE slug = %s", (slug,))
    row = cur.fetchone()
    if row:
        return row[0]
    cur.execute("SELECT id FROM countries WHERE name = %s", (slug,))
    row = cur.fetchone()
    if row:
        cur.execute("UPDATE countries SET slug = %s WHERE id = %s", (slug, row[0]))
        return row[0]
    cur.execute("INSERT INTO countries (name, slug) VALUES (%s, %s) RETURNING id", (slug, slug))
    return cur.fetchone()[0]


@app.post("/admin/add-city")
def add_city(data: AddCity, admin: CurrentUser = Depends(admin_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        country_id = _country_id_for_slug(cur, data.country_slug)
        slug = data.slug or f"{data.country_slug}_{data.name}"
        cur.execute("SELECT id FROM cities WHERE slug = %s", (slug,))
        if cur.fetchone():
            raise HTTPException(status_code=409, detail="المدينة موجودة مسبقاً")
        cur.execute("""
            INSERT INTO cities (name, slug, image_url, description, historic,
                                restaurants, cafes, events_list, country_id, added_by_admin)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE) RETURNING id
        """, (data.name, slug, data.image_url, data.description, data.historic,
              data.restaurants, data.cafes, data.events_list, country_id))
        new_id = cur.fetchone()[0]
        conn.commit()
        return {"id": new_id, "slug": slug}
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.post("/admin/add-event")
def add_event(data: AddEvent, admin: CurrentUser = Depends(admin_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        country_id = _country_id_for_slug(cur, data.country_slug)
        cur.execute("""
            INSERT INTO events (title, category, description, date_info, image_url,
                                duration, weather, airport, activities, hotel_price,
                                total_cost, country_id, added_by_admin)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE) RETURNING id
        """, (data.title, data.category, data.description, data.date_info, data.image_url,
              data.duration, data.weather, data.airport, data.activities, data.hotel_price,
              data.total_cost, country_id))
        new_id = cur.fetchone()[0]
        conn.commit()
        return {"id": new_id}
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.post("/admin/add-recipe")
def add_recipe(data: AddRecipe, admin: CurrentUser = Depends(admin_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        country_id = _country_id_for_slug(cur, data.country_slug)
        cur.execute("""
            INSERT INTO recipes (title, category, image_url, ingredients, spices,
                                 sauces, steps, country_id, added_by_admin)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, TRUE) RETURNING id
        """, (data.title, data.category, data.image_url, data.ingredients, data.spices,
              data.sauces, data.steps, country_id))
        new_id = cur.fetchone()[0]
        conn.commit()
        return {"id": new_id}
    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        raise _server_error("request", e)
    finally:
        cur.close()
        conn.close()


@app.delete("/admin/delete-{item_type}")
def delete_content(item_type: str, id: int, admin: CurrentUser = Depends(admin_user),
                   admin_email: Optional[str] = None):
    tables = {"city": "cities", "event": "events", "recipe": "recipes"}
    table = tables.get(item_type)
    if not table:
        raise HTTPException(status_code=400, detail="نوع غير صحيح")
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(f"DELETE FROM {table} WHERE id = %s AND added_by_admin = TRUE RETURNING id", (id,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="العنصر غير موجود")
        conn.commit()
        return {"deleted": id}
    except HTTPException:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()


@app.get("/added-content")
def get_added_content():
    """كل المحتوى المضاف من لوحة التحكم مع slug الدولة"""
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            SELECT ci.id, ci.slug, ci.name, ci.image_url, ci.description, ci.historic,
                   ci.restaurants, ci.cafes, ci.events_list, co.slug
            FROM cities ci LEFT JOIN countries co ON ci.country_id = co.id
            WHERE ci.added_by_admin = TRUE
            ORDER BY ci.id
        """)
        cities = [{
            "id": r[0], "slug": r[1], "name": r[2], "image_url": r[3] or "",
            "description": r[4] or "", "historic": r[5] or "", "restaurants": r[6] or "",
            "cafes": r[7] or "", "events_list": r[8] or "", "country_slug": r[9] or ""
        } for r in cur.fetchall()]
        cur.execute("""
            SELECT e.id, e.title, e.category, e.description, e.date_info, e.image_url,
                   e.duration, e.weather, e.airport, e.activities, e.hotel_price,
                   e.total_cost, co.slug
            FROM events e LEFT JOIN countries co ON e.country_id = co.id
            WHERE e.added_by_admin = TRUE
            ORDER BY e.id
        """)
        events = [{
            "id": r[0], "title": r[1], "category": r[2] or "", "description": r[3] or "",
            "date_info": r[4] or "", "image_url": r[5] or "", "duration": r[6] or "",
            "weather": r[7] or "", "airport": r[8] or "", "activities": r[9] or "",
            "hotel_price": r[10] or "", "total_cost": r[11] or "", "country_slug": r[12] or ""
        } for r in cur.fetchall()]
        cur.execute("""
            SELECT r.id, r.title, r.category, r.image_url, r.ingredients, r.spices,
                   r.sauces, r.steps, co.slug
            FROM recipes r LEFT JOIN countries co ON r.country_id = co.id
            WHERE r.added_by_admin = TRUE
            ORDER BY r.id
        """)
        recipes = [{
            "id": r[0], "title": r[1], "category": r[2] or "", "image_url": r[3] or "",
            "ingredients": r[4] or "", "spices": r[5] or "", "sauces": r[6] or "",
            "steps": r[7] or "", "country_slug": r[8] or ""
        } for r in cur.fetchall()]
        return {"cities": cities, "events": events, "recipes": recipes}
    finally:
        cur.close()
        conn.close()


# --- إعدادات التطبيق (يتحكم فيها الأدمن) ---
APP_CONFIG_DEFAULT = {
    "banner": {"enabled": False, "title": "", "text": "", "image": "", "tab": -1},
    "featured": ["turkey", "japan", "maldives", "france"],
    "maintenance": {"enabled": False, "message": "نسوي تحديثات على سفرة، نرجع لكم قريب"},
    "update": {"min_version": "1.0.0", "ios_url": "", "android_url": ""},
    "sections": {"countries": True, "events": True, "recipes": True, "plan": True},
}


class SaveAppConfig(BaseModel):
    admin_email: Optional[str] = None   # يُتجاهل
    config: dict


@app.on_event("startup")
def create_app_config_table():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("CREATE TABLE IF NOT EXISTS app_config (key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMP DEFAULT NOW());")
        conn.commit()
    finally:
        cur.close()
        conn.close()


def _merge_app_config(saved):
    merged = {}
    for key, default in APP_CONFIG_DEFAULT.items():
        value = (saved or {}).get(key, default)
        if isinstance(default, dict) and isinstance(value, dict):
            merged[key] = {**default, **value}
        else:
            merged[key] = value
    return merged


@app.get("/app-config")
def get_app_config():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT value FROM app_config WHERE key = 'app'")
        row = cur.fetchone()
        return _merge_app_config(row[0] if row else None)
    finally:
        cur.close()
        conn.close()


@app.post("/admin/app-config")
def save_app_config(data: SaveAppConfig, admin: CurrentUser = Depends(admin_user)):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        merged = _merge_app_config(data.config)
        cur.execute(
            """INSERT INTO app_config (key, value, updated_at) VALUES ('app', %s, NOW())
               ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()""",
            (_json.dumps(merged, ensure_ascii=False),),
        )
        conn.commit()
        return merged
    finally:
        cur.close()
        conn.close()


# --- إشعارات التطبيق (Firebase Cloud Messaging) ---
# FIREBASE_SERVICE_ACCOUNT في Environment على Render = محتوى ملف JSON حق Firebase كامل. لا تكتبه في الكود.
# ما نحفظ أجهزة عندنا: اللي وافق على الإشعارات يشترك في PUSH_TOPIC من التطبيق نفسه.
PUSH_TOPIC = "news"
_push_lock = threading.Lock()
_push_last = {"key": None, "at": 0.0}


class AppNotification(BaseModel):
    admin_email: Optional[str] = None   # يُتجاهل
    title: str
    body: str
    tab: int = 0


def _push_account() -> dict:
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    if not raw:
        raise HTTPException(status_code=503, detail="الإشعارات ما تفعّلت: ناقص FIREBASE_SERVICE_ACCOUNT في Render")
    try:
        info = _json.loads(raw)
        if not all(info.get(k) for k in ("project_id", "client_email", "private_key", "token_uri")):
            raise ValueError
        return info
    except (ValueError, AttributeError):
        # ما نطبع الخطأ نفسه عشان ما يطلع جزء من المفتاح في اللوق
        raise HTTPException(status_code=503, detail="قيمة FIREBASE_SERVICE_ACCOUNT في Render مو صحيحة، انسخ ملف JSON كامل")


def _push_send(info: dict, message: dict) -> int:
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession
    creds = service_account.Credentials.from_service_account_info(
        info, scopes=["https://www.googleapis.com/auth/firebase.messaging"])
    with AuthorizedSession(creds) as session:
        res = session.post(
            f"https://fcm.googleapis.com/v1/projects/{info['project_id']}/messages:send",
            json={"message": message}, timeout=20)
    if res.status_code != 200:
        print(f"[error] push: {res.status_code} {res.text[:300]}")
    return res.status_code


@app.post("/admin/app-notification")
def send_app_notification(data: AppNotification, admin: CurrentUser = Depends(admin_user)):
    title = " ".join(data.title.split())
    body = data.body.strip()
    if not title or not body:
        raise HTTPException(status_code=400, detail="اكتب عنوان الإشعار ونصه")
    if len(title) > 50 or len(body) > 150:
        raise HTTPException(status_code=400, detail="العنوان لين 50 حرف والنص لين 150 حرف")
    if not 0 <= data.tab <= 4:
        raise HTTPException(status_code=400, detail="الصفحة المختارة غير صحيحة")
    info = _push_account()

    # ضغطتين ورا بعض ما ترسل نفس الإشعار مرتين
    key = (title, body)
    with _push_lock:
        previous = dict(_push_last)
        if previous["key"] == key and time.monotonic() - previous["at"] < 120:
            raise HTTPException(status_code=409, detail="نفس الإشعار انرسل قبل شوي")
        _push_last.update(key=key, at=time.monotonic())

    try:
        status = _push_send(info, {
            "topic": PUSH_TOPIC,
            "notification": {"title": title, "body": body},
            "data": {"tab": str(data.tab)},
            "apns": {"payload": {"aps": {"sound": "default"}}},
        })
    except Exception as e:
        # ما نمسح القفل: ممكن يكون وصل لـ Google قبل ما ينقطع الاتصال
        print(f"[error] push: {type(e).__name__}")
        raise HTTPException(status_code=502, detail="انقطع الاتصال بـ Firebase، تأكد من جوالك قبل ما ترسل مرة ثانية")
    if status != 200:
        with _push_lock:
            _push_last.update(previous)
        raise HTTPException(status_code=502, detail="Firebase رفض الإرسال، تأكد من المفتاح في Render")
    print(f"[push] أرسله المستخدم رقم {admin.id}")
    return {"success": True}


# --- حذف الحساب (الموقع والتطبيق) ---
def _delete_avatar_from_cloudinary(url: Optional[str]) -> None:
    """يحذف صورة الحساب من Cloudinary (مجلد sofrah_avatars فقط). أي خطأ ما يوقف حذف الحساب."""
    if not url:
        return
    m = re.search(r"/image/upload/(?:[^/]+/)*?(?:v\d+/)?(sofrah_avatars/[^.?#]+)", url)
    if not m:
        return
    try:
        cloudinary.uploader.destroy(m.group(1), resource_type="image", invalidate=True)
    except Exception as e:
        print(f"[warn] delete avatar: {e!r}")


class DeleteAccount(BaseModel):
    password: str                 # تأكيد: كلمة المرور الحالية
    email: Optional[str] = None   # يُتجاهل: الهوية من التوكن


@app.post("/delete-account")
def delete_account(data: DeleteAccount, user: CurrentUser = Depends(current_user)):
    """يحذف صاحب التوكن ومفضلته نهائياً — بعد التأكد من كلمة المرور"""
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT password, avatar_url FROM users WHERE id = %s", (user.id,))
        row = cur.fetchone()
        if not row or not pwd_context.verify(data.password or "", row[0]):
            # 400 مو 401: 401 معناها الجلسة انتهت
            raise HTTPException(status_code=400, detail="كلمة المرور غير صحيحة")
        if user.is_admin:
            cur.execute("SELECT COUNT(*) FROM users WHERE is_admin = TRUE")
            if cur.fetchone()[0] <= 1:
                raise HTTPException(status_code=400, detail="أنت آخر أدمن، أضف أدمن ثاني قبل ما تحذف حسابك")
        cur.execute("DELETE FROM favorites WHERE email = %s", (user.email,))
        cur.execute("DELETE FROM ai_plans WHERE email = %s", (user.email,))
        cur.execute("DELETE FROM ai_usage WHERE email = %s", (user.email.strip().lower(),))
        cur.execute("DELETE FROM users WHERE id = %s", (user.id,))
        conn.commit()
        _delete_avatar_from_cloudinary(row[1])
        return {"status": "success", "message": "تم حذف الحساب"}
    except HTTPException:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()
