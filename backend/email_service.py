import os
import resend

# المفتاح يتحط في Render > Environment باسم RESEND_API_KEY (لا تكتبه هنا)
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
resend.api_key = RESEND_API_KEY

EMAIL_FROM = os.getenv("EMAIL_FROM", "سفرة <no-reply@sofraah.com>")
SUPPORT_EMAIL = os.getenv("SUPPORT_EMAIL", "support@sofraah.com")

TEXTS = {
    "signup": {
        "subject": "رمز تأكيد حسابك في سفرة",
        "title": "أكّد بريدك الإلكتروني",
        "message": "أهلاً فيك في سفرة ✈️<br>اكتب الرمز التالي عشان نكمل إنشاء حسابك:",
        "ignore": "إذا ما سوّيت حساب في سفرة، تجاهل هذي الرسالة.",
    },
    "reset": {
        "subject": "رمز استعادة كلمة المرور - سفرة",
        "title": "استعادة كلمة المرور",
        "message": "وصلنا طلب لتغيير كلمة المرور لحسابك.<br>اكتب الرمز التالي عشان تختار كلمة مرور جديدة:",
        "ignore": "إذا ما طلبت تغيير كلمة المرور، تجاهل الرسالة وحسابك بأمان.",
    },
}

CELL = ('<td class="digit" align="center" valign="middle" style="width:48px;height:60px;background:#F7F2FF;'
        'border:1.5px solid #D9CBF2;border-radius:12px;font-family:\'IBM Plex Mono\',Menlo,Consolas,monospace;'
        'font-size:30px;font-weight:700;color:#32127A;">{d}</td><td style="width:8px;font-size:0;">&nbsp;</td>')


def email_enabled() -> bool:
    """الإرسال يشتغل بس إذا فيه مفتاح Resend"""
    return bool(RESEND_API_KEY)


def get_rendered_template(code: str, purpose: str = "signup") -> str:
    t = TEXTS.get(purpose, TEXTS["signup"])
    base_dir = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(base_dir, "email_template.html"), "r", encoding="utf-8") as f:
        html = f.read()
    return (html
            .replace("{{ title }}", t["title"])
            .replace("{{ message }}", t["message"])
            .replace("{{ ignore_note }}", t["ignore"])
            .replace("{{ support_email }}", SUPPORT_EMAIL)
            .replace("{{ code_cells }}", "".join(CELL.format(d=c) for c in code))
            .replace("{{ verification_code }}", code))


def send_verification_email(email_to: str, code: str, purpose: str = "signup") -> dict:
    t = TEXTS.get(purpose, TEXTS["signup"])
    params = {
        "from": EMAIL_FROM,
        "to": [email_to],
        "reply_to": SUPPORT_EMAIL,
        "subject": t["subject"],
        "html": get_rendered_template(code, purpose),
        "text": f"{t['title']}\n\nرمزك: {code}\nصالح لمدة 10 دقائق.\n\n{t['ignore']}\n\nللمساعدة: {SUPPORT_EMAIL}",
    }
    try:
        resp = resend.Emails.send(params)
        return {"success": True, "data": resp}
    except Exception as e:
        print(f"Error sending email: {e}")
        return {"success": False, "error": str(e)}


def send_report_email(subject: str, text: str, reply_to: str) -> bool:
    """بلاغ عن محتوى الذكاء الاصطناعي: يوصل إيميل الدعم، والرد عليه يروح للمستخدم"""
    try:
        resend.Emails.send({
            "from": EMAIL_FROM,
            "to": [SUPPORT_EMAIL],
            "reply_to": reply_to,
            "subject": subject,
            "text": text,
        })
        return True
    except Exception as e:
        print(f"Error sending report: {e}")
        return False
