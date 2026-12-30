(function () {
    try {
        if (localStorage.getItem("safraSessionOnly") && !sessionStorage.getItem("safraSessionAlive")) {
            localStorage.removeItem("safraUser");
            localStorage.removeItem("safraAvatar");
            localStorage.removeItem("safraToken");
            localStorage.removeItem("safraSessionOnly");
        }
    } catch (e) {}
})();

// --- 0. توكن الدخول (JWT) ---
// السيرفر صار ياخذ هوية المستخدم من التوكن بس، فكل طلب للسيرفر لازم يحمل:
// Authorization: Bearer <token>
const SF_API_ORIGIN = 'https://sofrh-1.onrender.com';

function sfGetToken() {
    try { return localStorage.getItem('safraToken') || ''; } catch (e) { return ''; }
}

function sfSetToken(token) {
    try { if (token) localStorage.setItem('safraToken', token); } catch (e) {}
}

function sfClearSession() {
    ['safraUser', 'safraAvatar', 'safraToken', 'safraSessionOnly'].forEach(k => {
        try { localStorage.removeItem(k); } catch (e) {}
    });
}

function sfSessionExpired() {
    sfClearSession();
    document.documentElement.classList.remove('user-logged-in');
    document.documentElement.classList.add('user-logged-out');
    try { showToast('انتهت الجلسة، سجّل دخولك من جديد 🔐', 'error'); } catch (e) {}
    const p = location.pathname;
    if (p.startsWith('/profile') || p.startsWith('/admin')) {
        setTimeout(() => { location.href = '/login'; }, 1500);
    }
}

// يضيف التوكن تلقائياً لكل طلب يروح للسيرفر (من أي ملف في الموقع)
(function installAuthFetch() {
    if (window.__sfAuthFetch) return;
    window.__sfAuthFetch = true;
    const nativeFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || String(input || '');
        const token = sfGetToken();
        if (!token || !url.startsWith(SF_API_ORIGIN)) return nativeFetch(input, init);
        const opts = Object.assign({}, init);
        const headers = new Headers(opts.headers || (input instanceof Request ? input.headers : undefined));
        if (!headers.has('Authorization')) headers.set('Authorization', 'Bearer ' + token);
        opts.headers = headers;
        return nativeFetch(input, opts).then(res => {
            // 401 = التوكن انتهى أو صار غير صالح → نطلع المستخدم ونطلب دخول جديد
            if (res.status === 401 && sfGetToken() === token) sfSessionExpired();
            return res;
        });
    };
})();

// جلسة قديمة من قبل نظام التوكن: ما تقدر تكلم السيرفر، فلازم دخول من جديد
(function () {
    try {
        if (localStorage.getItem('safraUser') && !sfGetToken()) sfClearSession();
    } catch (e) {}
})();

(function() {
    const user = JSON.parse(localStorage.getItem('safraUser') || 'null');
    if (user) {
        document.documentElement.classList.add('user-logged-in');
        const userName = document.getElementById('userName');
        const userAvatar = document.getElementById('userAvatar');
        if (userName) userName.textContent = user.name || '';
        if (userAvatar) {
            const src = user.avatar || localStorage.getItem('safraAvatar') || '';
            if (src) userAvatar.src = src;
        }
    } else {
        document.documentElement.classList.add('user-logged-out');
    }
})();

// --- الصورة الافتراضية: لأي مستخدم ما عنده صورة، أو رابط صورته ما عاد يشتغل ---
const SF_DEFAULT_AVATAR = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#7A55D6"/><stop offset="1" stop-color="#41209A"/></linearGradient></defs>' +
    '<path fill="url(#g)" d="M0 0h96v96H0z"/>' +
    '<circle cx="48" cy="37" r="16.5" fill="#fff"/>' +
    '<path fill="#fff" d="M48 59c-18.5 0-30 11.5-31.5 37h63C78 70.5 66.5 59 48 59z"/>' +
    '<path fill="#F28500" d="m48 66 7.5 7.5L48 81l-7.5-7.5z"/></svg>');

(function defaultAvatar() {
    ['userAvatar', 'profileAvatar'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const useDefault = () => { if (el.src !== SF_DEFAULT_AVATAR) el.src = SF_DEFAULT_AVATAR; };
        el.addEventListener('error', useDefault);
        // بدون صورة أصلاً، أو صورة فشلت قبل ما يشتغل هذا الملف
        if (!el.getAttribute('src') || (el.complete && !el.naturalWidth)) useDefault();
    });
})();

// --- مزامنة الاسم وصورة البروفايل مع السيرفر (لو تغيّرت من التطبيق) ---
(async function syncAvatar() {
    try {
        const user = JSON.parse(localStorage.getItem('safraUser') || 'null');
        if (!user || !user.email) return;
        const res = await fetch(`https://sofrh-1.onrender.com/avatar`);
        if (!res.ok) return;
        const data = await res.json();
        const remote = (data.avatar || '').trim();
        const remoteName = (data.name || '').trim();
        let changed = false;
        if (remoteName && remoteName !== user.name) {
            user.name = remoteName;
            changed = true;
            const nameEl = document.getElementById('userName');
            if (nameEl) nameEl.textContent = remoteName;
            const profileName = document.getElementById('profileName');
            if (profileName) profileName.textContent = remoteName;
        }
        const local = user.avatar || localStorage.getItem('safraAvatar') || '';
        if (remote && remote !== local) {
            user.avatar = remote;
            changed = true;
            localStorage.setItem('safraAvatar', remote);
            ['userAvatar', 'profileAvatar'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.src = remote;
            });
        }
        if (changed) localStorage.setItem('safraUser', JSON.stringify(user));
    } catch (e) {}
})();

// --- 1. رمز التحقق (خانات الرمز) ---
const SF_API = 'https://sofrh-1.onrender.com';

async function sfPost(path, body) {
    const res = await fetch(SF_API + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    let data = {};
    try { data = await res.json(); } catch (_) {}
    return { ok: res.ok, status: res.status, data };
}

function setupOtp(root, onComplete) {
    const box = root.querySelector('[data-otp]');
    const ins = [...box.querySelectorAll('input')];
    const msg = root.querySelector('[data-otp-msg]');
    const wait = root.querySelector('[data-resend-wait]');
    const ready = root.querySelector('[data-resend-ready]');
    const timerEl = root.querySelector('[data-resend-timer]');
    let timer = null, onResend = null, lastTried = '';

    const value = () => ins.map(i => i.value).join('');
    const btn = root.querySelector('.auth-btn');
    const refresh = (submit) => {
        ins.forEach(i => i.classList.toggle('fill', !!i.value));
        box.classList.remove('err');
        if (msg && !msg.classList.contains('ok')) { msg.textContent = ''; msg.className = 'otp-msg'; }
        const v = value();
        if (btn) btn.disabled = v.length !== 6;
        // إرسال تلقائي بس لما تنكتب آخر خانة أو يُلصق الرمز، ومرة وحدة لكل رمز
        if (submit && v.length === 6 && v !== lastTried && onComplete) { lastTried = v; onComplete(v); }
    };
    const fill = (digits, from = 0) => {
        digits.forEach((d, j) => { if (ins[from + j]) ins[from + j].value = d; });
        (ins[Math.min(from + digits.length, 5)]).focus();
        refresh(true);
    };
    ins.forEach((inp, k) => {
        inp.addEventListener('input', () => {
            const d = inp.value.replace(/\D/g, '');
            if (d.length > 1) { inp.value = ''; fill(d.slice(0, 6 - k).split(''), k); return; }
            inp.value = d;
            if (d && ins[k + 1]) ins[k + 1].focus();
            refresh(k === 5 && !!d);
        });
        inp.addEventListener('keydown', e => {
            if (e.key === 'Backspace' && !inp.value && ins[k - 1]) { ins[k - 1].value = ''; ins[k - 1].focus(); refresh(); e.preventDefault(); }
            if (e.key === 'ArrowLeft' && ins[k - 1]) ins[k - 1].focus();
            if (e.key === 'ArrowRight' && ins[k + 1]) ins[k + 1].focus();
        });
        inp.addEventListener('paste', e => {
            e.preventDefault();
            const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6).split('');
            if (d.length) { ins.forEach(i => i.value = ''); fill(d, 0); }
        });
        inp.addEventListener('focus', () => inp.select());
    });
    root.querySelector('[data-resend]')?.addEventListener('click', () => onResend && onResend());

    return {
        value,
        focus: () => ins[0].focus(),
        clear() { lastTried = ''; ins.forEach(i => { i.value = ''; i.classList.remove('fill'); }); box.className = 'otp-boxes'; if (msg) { msg.textContent = ''; msg.className = 'otp-msg'; } },
        busy(on) { box.classList.toggle('busy', on); },
        error(text) { box.classList.remove('err'); void box.offsetWidth; box.classList.add('err'); if (msg) { msg.textContent = text; msg.className = 'otp-msg err'; } },
        success(text) { box.classList.add('ok'); if (msg) { msg.textContent = text; msg.className = 'otp-msg ok'; } },
        onResend(fn) { onResend = fn; },
        startTimer(sec = 60) {
            clearInterval(timer);
            let left = sec;
            if (wait) wait.hidden = false;
            if (ready) ready.hidden = true;
            const tick = () => {
                if (timerEl) timerEl.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
                if (left-- <= 0) { clearInterval(timer); if (wait) wait.hidden = true; if (ready) ready.hidden = false; }
            };
            tick(); timer = setInterval(tick, 1000);
        }
    };
}

function passRulesOk(pw) {
    return { len: pw.length >= 8, upper: /[A-Z]/.test(pw), lower: /[a-z]/.test(pw), num: /[0-9]/.test(pw) };
}

// --- 1b. إنشاء الحساب (مع رمز التحقق) ---
const signupBtn = document.getElementById('signupBtn');
if (signupBtn) {
    const form = document.getElementById('signupForm');
    const otpStep = document.getElementById('signupOtp');
    const title = document.getElementById('signupTitle');
    const sub = document.getElementById('signupSub');
    const steps = document.getElementById('signupSteps');
    const switchEl = document.getElementById('signupSwitch');
    const confirmBtn = document.getElementById('otpConfirmBtn');
    const loadingScreen = document.getElementById('loadingScreen');
    let pending = null;

    const otp = otpStep ? setupOtp(otpStep, () => { confirmBtn.disabled = false; confirmBtn.click(); }) : null;

    const showForm = () => {
        form.hidden = false; otpStep.hidden = true; steps.hidden = true; switchEl.hidden = false;
        title.textContent = 'إنشاء حساب';
        sub.textContent = 'انضم إلى سفرة واستكشف العالم';
    };
    const showOtp = (email, resendAfter) => {
        form.hidden = true; otpStep.hidden = false; steps.hidden = false; switchEl.hidden = true;
        steps.querySelectorAll('i').forEach(i => i.classList.add('on'));
        title.textContent = 'تحقق من بريدك';
        sub.innerHTML = 'أرسلنا رمز من 6 أرقام إلى<br><b></b>';
        sub.querySelector('b').textContent = email;
        otp.clear(); confirmBtn.disabled = true;
        otp.startTimer(resendAfter || 60);
        setTimeout(() => otp.focus(), 50);
    };

    const createAccount = async () => {
        setPassName(pending.username);
        if (loadingScreen) loadingScreen.style.display = "flex";
        try {
            const r = await sfPost('/signup', pending);
            if (r.ok) {
                sfSetToken(r.data.token);
                localStorage.setItem("safraUser", JSON.stringify({ name: pending.username, email: pending.email, avatar: "" }));
                localStorage.removeItem("safraSessionOnly");
                showToast("تم إنشاء الحساب بنجاح ✨", "success");
                setTimeout(() => window.location.href = "/", 1500);
            } else {
                if (loadingScreen) loadingScreen.style.display = "none";
                showToast("⚠️ " + (r.data.detail || "حدث خطأ في البيانات"), "error");
            }
        } catch (err) {
            if (loadingScreen) loadingScreen.style.display = "none";
            showToast("فشل الاتصال بالسيرفر، تأكد من اتصالك!", "error");
        }
    };

    const sendCode = async () => {
        const r = await sfPost('/api/send-otp', { email: pending.email, purpose: 'signup' });
        if (!r.ok) throw new Error(r.data.detail || 'ما قدرنا نرسل الرمز');
        return r.data;
    };

    signupBtn.onclick = async function (e) {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        const email = document.getElementById('email').value.trim();
        const phone = document.getElementById('phone').value.trim();
        const password = document.getElementById('password').value;
        const confirm = document.getElementById('confirmPassword')?.value;

        if (username.length < 4) return showToast("اسم المستخدم لازم يكون 4 خانات على الأقل", "error");
        if (username.length > 30) return showToast("اسم المستخدم طويل، الحد 30 خانة", "error");
        if (!/^[A-Za-z0-9\u0600-\u06FF_.\- ]+$/.test(username)) return showToast("اسم المستخدم يقبل حروف وأرقام ومسافة و _ . - فقط", "error");
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showToast("اكتب بريد إلكتروني صحيح", "error");
        const rules = passRulesOk(password);
        if (!Object.values(rules).every(Boolean)) return showToast("كلمة المرور لازم 8 خانات وفيها حرف كبير وصغير ورقم", "error");
        if (confirm !== undefined && confirm !== password) return showToast("كلمتا المرور غير متطابقتين", "error");

        pending = { username, email, phone, password };
        signupBtn.disabled = true;
        const old = signupBtn.textContent;
        signupBtn.textContent = 'جاري الإرسال…';
        try {
            const d = await sendCode();
            // التحقق من الإيميل إجباري: ما ننشئ الحساب قبل الرمز
            showOtp(email, d.resend_after);
            showToast("أرسلنا رمز التحقق لبريدك ✉️", "success");
        } catch (err) {
            showToast("⚠️ " + (err.message || "فشل الاتصال بالسيرفر"), "error");
        } finally {
            signupBtn.disabled = false; signupBtn.textContent = old;
        }
    };

    if (otp) {
        confirmBtn.onclick = async () => {
            const code = otp.value();
            if (code.length !== 6) return;
            confirmBtn.disabled = true; otp.busy(true);
            try {
                const r = await sfPost('/api/verify-otp', { email: pending.email, code, purpose: 'signup' });
                otp.busy(false);
                if (!r.ok) { otp.error(r.data.detail || 'الرمز غير صحيح'); return; }
                otp.success('تم تأكيد بريدك الإلكتروني');
                title.textContent = 'تم التحقق ✨';
                await createAccount();
            } catch (err) {
                otp.busy(false); confirmBtn.disabled = false;
                showToast("فشل الاتصال بالسيرفر، تأكد من اتصالك!", "error");
            }
        };
        otp.onResend(async () => {
            try { const d = await sendCode(); otp.clear(); otp.startTimer(d.resend_after || 60); showToast("أرسلنا رمز جديد ✉️", "success"); otp.focus(); }
            catch (err) { showToast("⚠️ " + err.message, "error"); }
        });
        document.getElementById('otpBackBtn').onclick = showForm;
    }
}

// --- 1c. نسيت كلمة المرور (داخل صفحة الدخول) ---
(function forgotFlow() {
    const link = document.getElementById('forgotLink');
    if (!link) return;
    const $ = id => document.getElementById(id);
    const loginForm = $('loginForm'), title = $('loginTitle'), sub = $('loginSub'), steps = $('forgotSteps');
    const sEmail = $('forgotEmailStep'), sOtp = $('forgotOtpStep'), sPass = $('forgotPassStep'), sDone = $('forgotDoneStep');
    const back = $('forgotBackBtn'), switchEl = $('loginSwitch');
    const verifyBtn = $('forgotVerifyBtn');
    let email = '';

    const otp = setupOtp(sOtp, () => { verifyBtn.disabled = false; verifyBtn.click(); });

    const show = (step) => {
        const login = step === 'login';
        loginForm.hidden = !login; switchEl.hidden = !login; steps.hidden = login || step === 'done';
        sEmail.hidden = step !== 'email'; sOtp.hidden = step !== 'otp'; sPass.hidden = step !== 'pass'; sDone.hidden = step !== 'done';
        back.hidden = login || step === 'done';
        const n = { email: 1, otp: 2, pass: 3 }[step] || 0;
        steps.querySelectorAll('i').forEach((i, k) => i.classList.toggle('on', k < n));
        if (login) { title.textContent = 'تسجيل الدخول'; sub.textContent = 'أهلاً بك مجدداً في سفرة'; }
        if (step === 'email') { title.textContent = 'نسيت كلمة المرور؟'; sub.textContent = 'اكتب بريدك المسجّل وبنرسل لك رمز تحقق'; setTimeout(() => $('forgotEmail').focus(), 50); }
        if (step === 'otp') { title.textContent = 'اكتب الرمز'; sub.innerHTML = 'إذا كان البريد مسجّل عندنا، بيوصلك رمز من 6 أرقام على<br><b></b>'; sub.querySelector('b').textContent = email; }
        if (step === 'pass') { title.textContent = 'كلمة مرور جديدة'; sub.textContent = 'اختر كلمة مرور قوية ما استخدمتها قبل'; setTimeout(() => $('newPassword').focus(), 50); }
        if (step === 'done') { title.textContent = 'تم تغيير كلمة المرور'; sub.textContent = 'تقدر الحين تسجل دخولك بكلمة المرور الجديدة'; }
    };

    const sendCode = async () => {
        const r = await sfPost('/api/send-otp', { email, purpose: 'reset' });
        if (!r.ok) throw new Error(r.data.detail || 'ما قدرنا نرسل الرمز');
        if (r.data.verification === false) throw new Error('خدمة استعادة كلمة المرور غير مفعلة حالياً');
        return r.data;
    };

    link.addEventListener('click', e => {
        e.preventDefault();
        $('forgotEmail').value = $('loginEmail').value.trim();
        show('email');
    });
    back.onclick = () => { history.replaceState(null, '', location.pathname); show('login'); };

    $('forgotSendBtn').onclick = async () => {
        email = $('forgotEmail').value.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showToast("اكتب بريد إلكتروني صحيح", "error");
        const btn = $('forgotSendBtn'); const old = btn.textContent;
        btn.disabled = true; btn.textContent = 'جاري الإرسال…';
        try {
            const d = await sendCode();
            otp.clear(); verifyBtn.disabled = true; otp.startTimer(d.resend_after || 60);
            show('otp'); setTimeout(() => otp.focus(), 50);
        } catch (err) { showToast("⚠️ " + err.message, "error"); }
        finally { btn.disabled = false; btn.textContent = old; }
    };
    sEmail.addEventListener('submit', e => { e.preventDefault(); $('forgotSendBtn').click(); });

    verifyBtn.onclick = async () => {
        const code = otp.value();
        if (code.length !== 6) return;
        verifyBtn.disabled = true; otp.busy(true);
        try {
            const r = await sfPost('/api/verify-otp', { email, code, purpose: 'reset' });
            otp.busy(false);
            if (!r.ok) { otp.error(r.data.detail || 'الرمز غير صحيح'); return; }
            otp.success('تم التحقق ✓');
            setTimeout(() => show('pass'), 500);
        } catch (err) { otp.busy(false); verifyBtn.disabled = false; showToast("فشل الاتصال بالسيرفر", "error"); }
    };
    otp.onResend(async () => {
        try { const d = await sendCode(); otp.clear(); otp.startTimer(d.resend_after || 60); showToast("أرسلنا رمز جديد ✉️", "success"); otp.focus(); }
        catch (err) { showToast("⚠️ " + err.message, "error"); }
    });

    const np = $('newPassword');
    np.addEventListener('input', () => {
        const r = passRulesOk(np.value);
        document.querySelectorAll('#passRules li').forEach(li => li.classList.toggle('ok', r[li.dataset.rule]));
    });
    $('forgotSaveBtn').onclick = async () => {
        const pw = np.value, pw2 = $('newPasswordConfirm').value;
        if (!Object.values(passRulesOk(pw)).every(Boolean)) return showToast("كلمة المرور ما تطابق الشروط", "error");
        if (pw !== pw2) return showToast("كلمتا المرور غير متطابقتين", "error");
        const btn = $('forgotSaveBtn'); btn.disabled = true;
        try {
            const r = await sfPost('/reset-password', { email, new_password: pw });
            if (!r.ok) { showToast("⚠️ " + (r.data.detail || 'صار خطأ'), "error"); if (/تحقق|صلاحية/.test(r.data.detail || '')) show('email'); return; }
            show('done');
        } catch (err) { showToast("فشل الاتصال بالسيرفر", "error"); }
        finally { btn.disabled = false; }
    };
    sPass.addEventListener('submit', e => { e.preventDefault(); $('forgotSaveBtn').click(); });
    $('forgotDoneBtn').onclick = () => {
        $('loginEmail').value = email; $('loginPassword').value = '';
        history.replaceState(null, '', location.pathname);
        show('login'); $('loginPassword').focus();
    };

    if (location.hash === '#forgot') link.click();
})();

// --- 2. وظيفة تسجيل الدخول ---
const loginBtn = document.getElementById('loginBtn');
if (loginBtn) {
    const savedEmail = localStorage.getItem("safraRememberEmail");
    const emailInput = document.getElementById('loginEmail');
    if (savedEmail && emailInput && !emailInput.value) emailInput.value = savedEmail;
    loginBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        const loadingScreen = document.getElementById('loadingScreen');
        setPassName(email.split("@")[0]);
        if (loadingScreen) loadingScreen.style.display = "flex";

        try {
            const response = await fetch('https://sofrh-1.onrender.com/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();
            if (response.ok) {
                if (data.username) setPassName(data.username);
                sfSetToken(data.token);
                let avatar = "";
                try {
                    const avatarRes = await fetch(`https://sofrh-1.onrender.com/avatar`);
                    const avatarData = await avatarRes.json();
                    avatar = avatarData.avatar || "";
                } catch(e) {}

                localStorage.setItem("safraUser", JSON.stringify({
                    name: data.username || email.split("@")[0],
                    email,
                    avatar
                }));
                if (avatar) localStorage.setItem("safraAvatar", avatar);
                const remember = document.getElementById('rememberMe');
                if (!remember || remember.checked) {
                    localStorage.removeItem("safraSessionOnly");
                    localStorage.setItem("safraRememberEmail", email);
                } else {
                    localStorage.setItem("safraSessionOnly", "1");
                    sessionStorage.setItem("safraSessionAlive", "1");
                    localStorage.removeItem("safraRememberEmail");
                }
                showToast(`أهلاً بك يا ${data.username || email.split("@")[0]} ✨`, "success");
                setTimeout(() => window.location.href = "/", 1500);
            } else {
                if (loadingScreen) loadingScreen.style.display = "none";
                showToast("خطأ: " + data.detail, "error");
            }
        } catch (err) {
            if (loadingScreen) loadingScreen.style.display = "none";
            showToast("السيرفر طافي! حاول لاحقاً", "error");
        }
    });
}

// --- صور الوجهات المتغيرة جنب نموذج الدخول ---
(function authVisual() {
    const root = document.getElementById('authVisual');
    if (!root) return;
    const C = 'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_1200/';
    const ALL = [
        ['اليابان', 'JAPAN', 'japan-logo.jpg'],
        ['تركيا', 'TURKEY', 'Turkey.jpg'],
        ['المالديف', 'MALDIVES', 'Maldives.jpg'],
        ['الإمارات', 'UAE', 'UAE.jpg'],
        ['السعودية', 'SAUDI ARABIA', 'Riyadh_Skyline.jpg'],
        ['تايلاند', 'THAILAND', 'Thailand.jpg'],
        ['إندونيسيا', 'INDONESIA', 'Indonesia_logo.png'],
        ['ماليزيا', 'MALAYSIA', 'Malaysia.jpg'],
        ['كوريا الجنوبية', 'SOUTH KOREA', 'v1788074378/South_Korea.jpg'],
        ['جورجيا', 'GEORGIA', 'v1795041018/georgia.webp'],
        ['أذربيجان', 'AZERBAIJAN', 'v1792602450/baku.jpg'],
        ['المغرب', 'MOROCCO', 'moroco-logo.jpg'],
        ['مصر', 'EGYPT', 'egypt-logo.jpeg'],
        ['إيطاليا', 'ITALY', 'v1788072054/italy_logo.webp'],
        ['إسبانيا', 'SPAIN', 'v1794006911/spain.jpg'],
        ['النمسا', 'AUSTRIA', 'v1795129995/austria.jpg'],
        ['النرويج', 'NORWAY', 'v1795085323/norway.jpg'],
        ['بريطانيا', 'UNITED KINGDOM', 'v1794956781/uk.jpg'],
        ['أمريكا', 'USA', 'USA.png'],
        ['المكسيك', 'MEXICO', 'mexico_logo.jpg'],
        ['الباهاما', 'BAHAMAS', 'bahamas-logo.jpg'],
        ['أستراليا', 'AUSTRALIA', 'Sydny.png'],
        ['نيوزيلندا', 'NEW ZEALAND', 'New-Zealand.png'],
        ['فيجي', 'FIJI', 'fiji.png'],
    ];
    // ٥ وجهات عشوائية كل مرة تنفتح الصفحة
    const list = ALL.slice().sort(() => Math.random() - 0.5).slice(0, 5);
    const DUR = 5000;
    const slides = root.querySelector('.av-slides');
    const tabs = root.querySelector('.av-tabs');
    const cap = root.querySelector('.av-caption');
    const title = root.querySelector('.av-title');
    const sub = root.querySelector('.av-sub');
    root.style.setProperty('--av-dur', DUR + 'ms');

    const imgs = list.map(([ar], i) => {
        const im = document.createElement('img');
        im.alt = '';
        im.decoding = 'async';
        if (i === 0) im.src = C + list[0][2];
        slides.appendChild(im);
        return im;
    });
    const btns = list.map(([ar], i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'av-tab';
        b.innerHTML = '<i><b></b></i><span></span>';
        b.querySelector('span').textContent = ar;
        b.addEventListener('click', () => go(i));
        tabs.appendChild(b);
        return b;
    });

    let cur = -1, timer = null;
    function go(i) {
        clearTimeout(timer);
        const n = list.length;
        i = ((i % n) + n) % n;
        if (!imgs[i].src) imgs[i].src = C + list[i][2];
        // جهّز الصورة اللي بعدها
        const nx = (i + 1) % n;
        if (!imgs[nx].src) imgs[nx].src = C + list[nx][2];
        imgs.forEach((im, k) => im.classList.toggle('on', k === i));
        btns.forEach((b, k) => {
            b.classList.remove('on');
            b.classList.toggle('done', k < i);
        });
        void btns[i].offsetWidth; // يعيد تشغيل شريط التقدم
        btns[i].classList.add('on');
        cap.classList.add('swap');
        setTimeout(() => {
            title.textContent = list[i][0];
            sub.textContent = list[i][1];
            cap.classList.remove('swap');
        }, cur === -1 ? 0 : 250);
        cur = i;
        timer = setTimeout(() => go(cur + 1), DUR);
    }
    go(0);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearTimeout(timer);
        else go(cur);
    });
})();

// --- الدخول بحساب قوقل ---
// حط هنا الـ Client ID من Google Cloud (نفس اللي في GOOGLE_CLIENT_ID على Render)
const SF_GOOGLE_CLIENT_ID = '399185640097-su72l6aoktnq1ckmr26phvtdilipovf2.apps.googleusercontent.com';

(function googleSignIn() {
    const block = document.getElementById('googleBlock');
    const slot = document.getElementById('googleBtn');
    if (!block || !slot || !SF_GOOGLE_CLIENT_ID) return;
    const isSignup = !!document.getElementById('signupForm');

    async function onCredential(resp) {
        const loading = document.getElementById('loadingScreen');
        if (loading) loading.style.display = 'flex';
        try {
            const r = await fetch('https://sofrh-1.onrender.com/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: resp.credential })
            });
            const data = await r.json().catch(() => ({}));
            if (!r.ok) throw new Error(data.detail || 'تعذر الدخول بقوقل');
            if (typeof setPassName === 'function' && data.username) setPassName(data.username);
            sfSetToken(data.token);
            let avatar = '';
            try {
                const a = await fetch('https://sofrh-1.onrender.com/avatar');
                avatar = (await a.json()).avatar || '';
            } catch (_) {}
            localStorage.setItem('safraUser', JSON.stringify({ name: data.username, email: data.email, avatar }));
            if (avatar) localStorage.setItem('safraAvatar', avatar);
            localStorage.removeItem('safraSessionOnly');
            localStorage.setItem('safraRememberEmail', data.email);
            showToast(data.created ? `حياك في سفرة يا ${data.username} ✨` : `أهلاً بك يا ${data.username} ✨`, 'success');
            setTimeout(() => { window.location.href = '/'; }, 1500);
        } catch (err) {
            if (loading) loading.style.display = 'none';
            showToast(err.message || 'تعذر الدخول بقوقل، حاول مرة ثانية', 'error');
        }
    }

    // زر أبيض بعرض الحقول (نفس شكل «Continue with Google» المعروف) في الوضعين
    function drawButton() {
        slot.innerHTML = '';
        google.accounts.id.renderButton(slot, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            shape: 'pill',
            text: isSignup ? 'signup_with' : 'continue_with',
            logo_alignment: 'center',
            locale: 'ar',
            width: Math.min(400, Math.max(240, slot.clientWidth || 360)),
        });
    }

    function render() {
        if (!window.google || !google.accounts || !google.accounts.id) return false;
        google.accounts.id.initialize({
            client_id: SF_GOOGLE_CLIENT_ID,
            callback: onCredential,
            ux_mode: 'popup',
            context: isSignup ? 'signup' : 'signin',
        });
        drawButton();
        // يعيد رسم الزر لو تغيّر عرض الصفحة عشان يبقى بعرض الحقول
        let rt;
        window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawButton, 200); });
        return true;
    }

    block.hidden = false;
    if (!render()) {
        // سكربت قوقل يتحمّل async — ننتظره شوي
        let tries = 0;
        const t = setInterval(() => {
            if (render() || ++tries > 40) {
                clearInterval(t);
                if (tries > 40) block.hidden = true;
            }
        }, 150);
    }
})();

// --- 3. التحقق من الجلسة ---
function checkAuth() {
    const user = JSON.parse(localStorage.getItem("safraUser"));
    const userName = document.getElementById("userName");
    const userAvatar = document.getElementById("userAvatar");

    if (user) {
        document.documentElement.classList.remove('user-logged-out');
        document.documentElement.classList.add('user-logged-in');
        if (userName) userName.textContent = user.name || '';
        if (userAvatar) {
            const savedAvatar = localStorage.getItem("safraAvatar");
            const src = user.avatar || savedAvatar || null;
            if (src) userAvatar.src = src;
        }
    } else {
        document.documentElement.classList.remove('user-logged-in');
        document.documentElement.classList.add('user-logged-out');
    }
}

// --- 4. تسجيل الخروج ---
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        showConfirm("هل تريد تسجيل الخروج؟", () => {
            sfClearSession();
            window.location.href = "/";
        });
    });
}

checkAuth();

// --- 3b. فحص صلاحية الأدمن وإظهار رابط الإدارة ---
(async function checkAdminLink() {
    const user = JSON.parse(localStorage.getItem('safraUser') || 'null');
    if (!user?.email) return;

    try {
        const res = await fetch('https://sofrh-1.onrender.com/admin/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: user.email })
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.admin === true) {
            const link = document.getElementById('adminLink');
            if (link) link.style.display = 'inline-flex';
        }
    } catch (_) { /* silent fail — لا تأثير على بقية الصفحة */ }
})();

// --- 5. حفظ في المفضلة ---
async function saveItem(type, id, name, img) {
    const user = JSON.parse(localStorage.getItem("safraUser"));
    if (!user) {
        showToast("سجل دخولك أولاً! 🔐", "error");
        setTimeout(() => window.location.href = "/login", 1500);
        return;
    }

    try {
        const response = await fetch('https://sofrh-1.onrender.com/favorites/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: user.email, type, id, name, img })
        });
        const data = await response.json();
        if (response.ok) {
            showToast("تمت الإضافة للمفضلة ✨", "success");
        } else {
            showToast(data.detail || "موجود بالفعل في المفضلة!", "info");
        }
    } catch (err) {
        showToast("فشل الاتصال بالسيرفر", "error");
    }
}

// --- 6. جلب المفضلة ---
async function loadFavorites() {
    const user = JSON.parse(localStorage.getItem("safraUser"));
    if (!user) return {};
    try {
        const response = await fetch(`https://sofrh-1.onrender.com/favorites`);
        const data = await response.json();
        return data.favorites || {};
    } catch (err) {
        return {};
    }
}

// --- 7. حذف من المفضلة ---
async function removeItem(type, id) {
    const user = JSON.parse(localStorage.getItem("safraUser"));
    if (!user) return;
    try {
        await fetch('https://sofrh-1.onrender.com/favorites/remove', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: user.email, type, id })
        });
    } catch (err) {
        showToast("فشل الحذف", "error");
    }
}

// --- 8. رسائل التنبيه ---
// إشعار سفرة: شريط تعبره طيارة وتكشف الكلام وراها (بدون إيموجي)
function showToast(message, type = "success") {
    const old = document.getElementById("safra-toast");
    if (old) old.remove();
    const kind = ["success", "error", "info"].includes(type) ? type : "info";
    const text = String(message ?? "")
        .replace(/[\p{Extended_Pictographic}\u2190-\u21FF\u2300-\u23FF\u2700-\u27BF\uFE0F\u200D]/gu, "")
        .replace(/\s+/g, " ").trim();
    const toast = document.createElement("div");
    toast.id = "safra-toast";
    toast.className = "sf-toast sf-toast-" + kind;
    toast.dir = "rtl";
    toast.setAttribute("role", kind === "error" ? "alert" : "status");
    toast.innerHTML = '<span class="sf-toast-msg"></span>'
        + '<span class="sf-toast-plane" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg></span>'
        + '<span class="sf-toast-trail" aria-hidden="true"></span>';
    toast.firstElementChild.textContent = text;
    const life = kind === "error" ? 4200 : 3200;
    toast.style.setProperty("--sf-life", life + "ms");
    document.body.appendChild(toast);
    toast.style.setProperty("--sf-fly", Math.max(toast.clientWidth - 44, 60) + "px");
    requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add("show")));
    setTimeout(() => {
        toast.classList.add("hide");
        setTimeout(() => toast.remove(), 450);
    }, life);
}

function showConfirm(message, onConfirm, onCancel) {
    const old = document.getElementById("safra-confirm");
    if (old) old.remove();
    const overlay = document.createElement("div");
    overlay.id = "safra-confirm";
    overlay.dir = "rtl";
    overlay.innerHTML = `<div class="box" role="dialog" aria-modal="true"><p></p><div class="row"><button type="button" id="sc-confirm" class="sf-btn sf-btn-o">تأكيد</button><button type="button" id="sc-cancel" class="sf-btn sf-btn-line">إلغاء</button></div></div>`;
    overlay.querySelector("p").textContent = message; // نص فقط
    document.body.appendChild(overlay);
    const close = (cb) => { overlay.remove(); if (cb) cb(); };
    document.getElementById("sc-confirm").addEventListener("click", () => close(onConfirm));
    document.getElementById("sc-cancel").addEventListener("click", () => close(onCancel));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(onCancel); });
}

// --- زر حفظ الأكلة / الفعالية (علامة تتعبّى برتقالي لما تنحفظ) — يستخدمه كرت الخطة وكروت صفحات الوصفات والفعاليات ---
window.sfBookmark = (function () {
    const API = "https://sofrh-1.onrender.com";
    const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 3.5h11a1 1 0 0 1 1 1V20l-6.5-4.6L5.5 20V4.5a1 1 0 0 1 1-1z"/></svg>';
    let favs = null;
    const load = () => (favs = favs || loadFavorites().catch(() => ({})));
    const isSaved = (f, type, id) => (f[type] || []).some((x) => String(x.id) === String(id));
    function set(btn, on) {
        btn.classList.toggle("is-saved", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.setAttribute("aria-label", on ? "محفوظ — اضغط عشان تشيله" : "احفظ");
        btn.title = on ? "محفوظ" : "احفظ";
    }
    function button(type, id, name, img) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sf-bookmark";
        btn.innerHTML = ICON;
        set(btn, false);
        if (localStorage.getItem("safraUser")) load().then((f) => { if (!btn.dataset.busy) set(btn, isSaved(f, type, id)); });
        btn.addEventListener("click", async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const user = JSON.parse(localStorage.getItem("safraUser") || "null");
            if (!user) { showToast("سجّل دخولك عشان تقدر تحفظ", "error"); return; }
            if (btn.dataset.busy) return;
            btn.dataset.busy = "1";
            const wasSaved = btn.classList.contains("is-saved");
            set(btn, !wasSaved);   // نغيّر الشكل على طول ونرجعه لو فشل
            try {
                const res = await fetch(`${API}/favorites/${wasSaved ? "remove" : "add"}`, {
                    method: wasSaved ? "DELETE" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(wasSaved ? { email: user.email, type, id } : { email: user.email, type, id, name, img }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.detail || "");
                favs = null;
                if (!wasSaved) btn.classList.add("pop");
                setTimeout(() => btn.classList.remove("pop"), 400);
                const savedMsg = { recipe: "انحفظت الأكلة في ملفك الشخصي", event: "انحفظت الفعالية في ملفك الشخصي", city: "انحفظت المدينة في ملفك الشخصي" };
                showToast(wasSaved ? "انشالت من المحفوظات" : (savedMsg[type] || "انحفظت في ملفك الشخصي"), wasSaved ? "info" : "success");
            } catch (_) {
                set(btn, wasSaved);
                showToast("ما قدرنا نحفظ، حاول مرة ثانية", "error");
            } finally {
                delete btn.dataset.busy;
            }
        });
        return btn;
    }
    // يحط الزر داخل container (ويشيل أي زر قديم فيه)
    function mount(container, type, id, name, img) {
        if (!container || !id) return null;
        container.querySelectorAll(":scope > .sf-bookmark").forEach((b) => b.remove());
        const btn = button(type, id, name, img);
        container.appendChild(btn);
        return btn;
    }
    // اسم مختصر للحفظ: الجزء العربي من "كبسة – Kabsa"
    const shortName = (title) => String(title || "").split(/\s+[–-]\s+/)[0].trim() || String(title || "");
    return { button, mount, shortName };
})();

// --- زر «حاول مرة ثانية» لما يعلق الذكاء الاصطناعي (خطتي والمساعدين الثلاثة) ---
const sfRetry = {
    TRIES: 3,   // كم مرة يحاول لحاله مع كل ضغطة
    // كم ثانية ننتظر قبل ما نعيد نفس الطلب، أو null لو الإعادة ما تفيد (حد يومي، دولة مقفلة، ...)
    after(status, detail) {
        if (!status || status >= 500) return 0;   // 0 = انقطع الاتصال أو طوّل
        const m = status === 429 && String(detail || "").match(/(\d+)\s*ثانية/);
        return m ? Number(m[1]) : null;
    },
    // انتظار بسيط بين المحاولات التلقائية: 2.5 ثانية ثم 5
    pause: (n) => new Promise((ok) => setTimeout(ok, 2500 * n)),
    button(onClick, secs) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "sf-retry";
        b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7"/></svg><span></span>';
        const label = b.lastElementChild;
        let left = secs || 0;
        (function tick() {
            b.disabled = left > 0;
            label.textContent = left > 0 ? `حاول بعد ${left} ثانية` : "حاول مرة ثانية";
            if (left-- > 0) setTimeout(tick, 1000);
        })();
        b.addEventListener("click", (e) => { e.stopPropagation(); b.disabled = true; onClick(); });
        return b;
    },
};

// --- خطط الذكاء الاصطناعي: عرض الخطة + كروت الأكلات والفعاليات (مشترك بين خطتي والملف الشخصي) ---
window.sfAiPlan = (function () {
    const API = "https://sofrh-1.onrender.com";
    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const stripEmoji = (t) => String(t || "").replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "").replace(/\s+/g, " ").trim();
    const arDigits = (n) => String(n ?? "").replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
    const extLink = (href, cls, html) => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${html}</a>`;
    const openBtn = (type, ref, cls, html) =>
        `<button type="button" class="${cls}" data-sf-open="${type}" data-ref="${esc(ref)}">${html}</button>`;

    // روابط الخرائط: نفس طريقة نافذة المدينة في countries.js بالضبط (اسم المكان + المدينة + الدولة بالإنجليزي)
    let mapNames = null;
    async function loadMapNames() {
        if (mapNames) return mapNames;
        mapNames = {};
        try {
            const txt = await (await fetch("/countries/countries.js")).text();
            const block = (txt.match(/const\s+MAP_LINK_COUNTRIES\s*=\s*\{([\s\S]*?)\};/) || [])[1] || "";
            for (const m of block.matchAll(/([a-z]+)\s*:\s*"([^"]+)"/g)) mapNames[m[1]] = m[2];
        } catch (_) {}
        return mapNames;
    }
    function mapUrl(placeName, cityName, countryEn) {
        const place = stripEmoji(placeName).split(/\s+[–-]\s+/).map((x) => x.trim()).filter(Boolean).join(" ");
        const cityParts = stripEmoji(cityName).split(/\s+[–-]\s+/);
        const city = cityParts[1] || cityParts[0] || "";
        const query = [place, city, countryEn].filter(Boolean).join(", ");
        return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
    }
    // ===== عرض الخطة: بطاقة سفر + تبويبات للأيام + "عدّل الخطة" =====
    // plan = { countryId, countryName, countryPath, img, budget, people, duration, savedId, data: { summary, days, tips } }
    const svg = (d, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
    const PATHS = {
        historic: "M4 20h16M5 10h14l-7-6-7 6zM7 10v7M12 10v7M17 10v7",
        restaurant: "M7 3v6.5a2 2 0 0 0 4 0V3M9 11.5V21M17 21V3c-2 1-3 3.6-3 6.5V13h3",
        cafe: "M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v2.5M12 3v2.5",
        activity: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5 5-2z",
        recipe: "M4 10h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-5zM2.5 10h19M8 6.5h8M12 4v2.5",
        event: "M4 7h16v3.5a1.5 1.5 0 0 0 0 3V17H4v-3.5a1.5 1.5 0 0 0 0-3V7zM14 7v2M14 11v2M14 15v2",
        pin: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z",
        edit: "M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19 4 20zM13.5 7l3.5 3.5",
        undo: "M9 6L4.5 10.5 9 15M5 10.5h9a5 5 0 0 1 0 10h-3",
        file: "M12 3.5v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15",
        tap: "M9 11.5V5.2a1.7 1.7 0 0 1 3.4 0v5l4.9 1.1a2.2 2.2 0 0 1 1.7 2.5l-.7 4a3.5 3.5 0 0 1-3.5 2.9h-2.6a3.5 3.5 0 0 1-2.8-1.4L5.6 14.5a1.5 1.5 0 0 1 2.3-1.9L9 13.7M5.5 6.5a5.3 5.3 0 0 1 1.2-3.7M15.9 6.5a5.3 5.3 0 0 0-1.2-3.7",
        left: "M14.5 5.5L8 12l6.5 6.5",
        right: "M9.5 5.5L16 12l-6.5 6.5",
    };
    const PLANE = "M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z";
    const LABELS = { historic: "معلم", restaurant: "مطعم", cafe: "كافيه", activity: "نشاط", recipe: "جرّب أكلة", event: "فعالية" };
    const countWord = (n, one, two, few, many) =>
        n === 1 ? one : n === 2 ? two : `${arDigits(n)} ${n >= 3 && n <= 10 ? few : many}`;
    const daysWord = (n) => countWord(n, "يوم واحد", "يومين", "أيام", "يوم");

    let V = null;   // { plan, day, undo: [], savedJson, changed: Set, note, composing, busy, saving, ctrl, opts }
    const planJson = (p) => JSON.stringify([p.data.days, p.data.summary, p.data.tips, p.budget, p.people]);
    const isDirty = () => !!V && !!V.plan.savedId && planJson(V.plan) !== V.savedJson;
    const planDays = () => V.plan.data.days || [];
    const $ = (sel) => document.querySelector("#aiPlanModal " + sel);

    function dayHtml(d) {
        const base = V.plan.countryPath || "/countries";
        const countryEn = (mapNames || {})[base.split("/").pop()] || "";
        const cityHref = d.city_ref ? `${base}?city=${encodeURIComponent(d.city_ref)}` : base;
        const stops = (d.stops || []).map((st) => {
            const kind = st.type === "place" ? st.kind : st.type;
            const card = st.type === "recipe" || st.type === "event";
            const inner = `<span class="aip-ic">${svg(PATHS[kind] || PATHS.pin)}</span>
                <span class="aip-tx"><small>${LABELS[kind] || ""}</small><b>${esc(stripEmoji(st.name))}</b></span>
                ${svg(card ? PATHS.left : PATHS.pin, "aip-go")}`;
            return `<li>${card ? openBtn(st.type, st.ref, "aip-stop", inner)
                : extLink(countryEn ? mapUrl(st.name, d.city_name, countryEn) : cityHref, "aip-stop", inner)}</li>`;
        }).join("");
        // خطط قديمة انحفظت قبل التحديث (صباحاً/ظهراً/مساءً)
        const old = ["morning", "afternoon", "evening"].filter((f) => d[f]).map((f) =>
            `<p class="aip-old"><b>${{ morning: "صباحاً", afternoon: "ظهراً", evening: "مساءً" }[f]}:</b> ${esc(d[f])}</p>`).join("");
        const oldCards = ["recipe", "event"].filter((f) => d[f] && d[f].ref).map((f) =>
            `<li>${openBtn(f, d[f].ref, "aip-stop", `<span class="aip-ic">${svg(PATHS[f])}</span><span class="aip-tx"><small>${LABELS[f]}</small><b>${esc(stripEmoji(d[f].name))}</b></span>${svg(PATHS.left, "aip-go")}`)}</li>`).join("");
        const route = stops + oldCards;
        return `<div class="aip-day-head">
                <h4>${esc(d.title) || `اليوم ${arDigits(d.day)}`}</h4>
                ${extLink(cityHref, "aip-city", `${svg(PATHS.pin)}${esc(stripEmoji(d.city_name))}`)}
            </div>
            ${old}
            ${route ? `<ol class="aip-route">${route}</ol>` : (old ? "" : '<p class="aip-rest">يوم راحة حر في المدينة، بدون برنامج.</p>')}`;
    }

    function viewHtml() {
        const p = V.plan, days = planDays();
        const cities = [...new Set(days.map((d) => stripEmoji(d.city_name).split(/\s+[–-]\s+/)[0]).filter(Boolean))];
        const field = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
        const tips = (p.data.tips || []).map((t) => `<li>${esc(t)}</li>`).join("");
        return `<dl class="aip-ticket">
                ${field("DAYS", daysWord(days.length))}
                ${p.people ? field("PAX", countWord(p.people, "مسافر واحد", "مسافرين", "مسافرين", "مسافر")) : ""}
                ${p.budget > 1 ? field("BUDGET", `${Number(p.budget).toLocaleString("en-US")} ﷼`) : ""}
                ${field("CITIES", esc(cities.length > 2 ? `${cities.slice(0, 2).join("، ")} +${arDigits(cities.length - 2)}` : cities.join("، ")))}
            </dl>
            <p class="aip-summary">${esc(p.data.summary)}</p>
            <div class="aip-tabs" role="tablist" aria-label="أيام الخطة">
                ${days.map((d, i) => `<button type="button" role="tab" id="aipTab${i}" data-day="${i}" aria-controls="aipDay"><small>يوم</small><b>${arDigits(d.day)}</b>${V.changed.has(d.day) ? '<i title="تعدّل"></i>' : ""}</button>`).join("")}
            </div>
            <section class="aip-day" id="aipDay" role="tabpanel" tabindex="0"></section>
            ${days.length > 1 ? `<div class="aip-step">
                <button type="button" data-step="-1">${svg(PATHS.right)}<span></span></button>
                <button type="button" data-step="1"><span></span>${svg(PATHS.left)}</button>
            </div>` : ""}
            ${tips ? `<div class="aip-tips"><h4>نصائح لرحلتك</h4><ul>${tips}</ul></div>` : ""}
            <p class="aip-legal">الخطة مقترحة بالذكاء الاصطناعي من أماكن سفرة، تأكد من الأسعار والمواعيد قبل الحجز.</p>`;
    }

    function footHtml() {
        const saved = V.plan.savedId && !isDirty();
        const saveText = V.saving ? "جاري الحفظ…" : saved ? "محفوظة في خطتي Ai" : V.plan.savedId ? "احفظ التعديل" : "احفظ الخطة";
        const n = planDays()[V.day]?.day || 1;
        const chips = ["خلها أرخص", `غيّر اليوم ${arDigits(n)}`, "زوّد كافيهات ومطاعم", ...(planDays().length > 1 ? ["قلل الأيام"] : ["زوّد يوم"])];
        const note = V.note && !V.busy ? `<div class="aip-note" role="status"><span>${esc(V.note)}</span>
                ${V.undo.length ? `<button type="button" class="aip-undo">${svg(PATHS.undo)}تراجع</button>` : ""}</div>` : "";
        if (V.busy) return `<div class="aip-busy" role="status"><span>نعدّل خطتك…</span><span class="aip-fly">${svg(PLANE)}</span></div>`;
        if (V.composing) return `${note}<form class="aip-form" autocomplete="off">
                <div class="aip-chips">${chips.map((c) => `<button type="button" data-ask="${esc(c)}">${esc(c)}</button>`).join("")}</div>
                <div class="aip-field">
                    <input type="text" maxlength="200" enterkeyhint="send" aria-label="وش تبي تغيّر في الخطة؟" placeholder="اكتب التغيير، مثل: خل اليوم الثاني أهدى">
                    <button type="submit">عدّل</button>
                    <button type="button" class="aip-cancel" aria-label="إلغاء التعديل">✕</button>
                </div>
            </form>`;
        return `${note}<div class="aip-actions">
                <button type="button" class="ai-plan-save"${saved || V.saving ? " disabled" : ""}>${saveText}</button>
                <button type="button" class="aip-edit">${svg(PATHS.edit)}عدّل الخطة</button>
                <button type="button" class="aip-pdf${V.pdf ? " is-making" : ""}" aria-label="${V.pdf ? "نجهز ملف PDF" : "حمّل الخطة PDF"}" title="حمّل الخطة PDF"${V.pdf ? " disabled" : ""}>${svg(PATHS.file)}PDF</button>
            </div>`;
    }
    function renderFoot() {
        const f = $(".ai-plan-foot");
        if (!f || !V) return;
        f.hidden = false;
        f.innerHTML = footHtml();
        $(".ai-plan-body").classList.toggle("is-busy", !!V.busy);
        if (V.composing && !V.busy) f.querySelector("input").focus({ preventScroll: true });
    }
    function setDay(i, focusTab) {
        const days = planDays();
        V.day = Math.max(0, Math.min(i, days.length - 1));
        document.querySelectorAll("#aiPlanModal .aip-tabs [role=tab]").forEach((t, k) => {
            const on = k === V.day;
            t.setAttribute("aria-selected", on ? "true" : "false");
            t.tabIndex = on ? 0 : -1;
            if (on) {
                const rail = t.parentElement;   // نوسّط التبويب بدون ما ننزّل النافذة
                rail.scrollTo({ left: t.offsetLeft - (rail.clientWidth - t.offsetWidth) / 2, behavior: "smooth" });
                if (focusTab) t.focus({ preventScroll: true });
            }
        });
        const box = $("#aipDay");
        box.setAttribute("aria-labelledby", "aipTab" + V.day);
        box.innerHTML = dayHtml(days[V.day]);
        box.classList.remove("in"); void box.offsetWidth; box.classList.add("in");
        document.querySelectorAll("#aiPlanModal .aip-step button").forEach((b) => {
            const to = days[V.day + Number(b.dataset.step)];
            b.style.visibility = to ? "visible" : "hidden";
            if (to) b.querySelector("span").textContent = `اليوم ${arDigits(to.day)}`;
        });
        if (V.composing) {   // اقتراح "غيّر اليوم" يتبع اليوم المفتوح بدون ما نمسح اللي كتبه
            const chip = document.querySelectorAll("#aiPlanModal .aip-chips button")[1];
            if (chip) chip.textContent = chip.dataset.ask = `غيّر اليوم ${arDigits(days[V.day].day)}`;
        }
    }
    function render(day) {
        modal(viewHtml(), null, `خطتك في ${esc(V.plan.countryName)}`);
        setDay(day);
        renderFoot();
    }

    async function show(plan, opts) {
        await loadMapNames();
        V = { plan, day: 0, undo: [], savedJson: "", changed: new Set(), note: "", composing: false, busy: false, saving: false, opts: opts || {} };
        if (plan.savedId) V.savedJson = planJson(plan);
        render(0);
        $(".ai-plan-body").scrollTop = 0;
    }

    async function savePlan() {
        const view = V, plan = V.plan;
        if (view.saving || view.busy || (plan.savedId && !isDirty())) return;
        view.saving = true;
        renderFoot();
        let msg = "", ok = false;
        try {
            const body = plan.savedId
                ? { budget: plan.budget, people: plan.people, plan: plan.data }
                : { country_id: plan.countryId, country_name: plan.countryName, img: plan.img || "", budget: plan.budget, people: plan.people, duration: plan.data.days.length, plan: plan.data };
            const res = await fetch(`${API}/api/plans/${plan.savedId || "save"}`, {
                method: plan.savedId ? "PATCH" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = await res.json().catch(() => ({}));
            ok = res.ok;
            if (ok) {
                msg = plan.savedId ? "انحفظ التعديل" : "انحفظت الخطة في خطتي Ai بملفك الشخصي";
                plan.savedId = data.id;
                view.savedJson = planJson(plan);
                view.note = "";
                view.undo = [];
                view.changed.clear();
            } else msg = data.detail || "ما قدرنا نحفظ الخطة، حاول مرة ثانية";
        } catch (_) { msg = "تعذر الاتصال بالسيرفر"; }
        view.saving = false;
        showToast(msg, ok ? "success" : "error");
        if (ok && view.opts.onSaved) view.opts.onSaved(plan);
        if (V === view) {
            if (ok) document.querySelectorAll("#aiPlanModal .aip-tabs i").forEach((x) => x.remove());
            renderFoot();
        }
    }

    async function askEdit(text) {
        const view = V, plan = V.plan;
        const ask = String(text || "").trim();
        if (view.busy || view.saving) return;
        if (ask.length < 2) { $(".aip-form input")?.focus(); return; }
        view.busy = true;
        view.ctrl = new AbortController();
        const timer = setTimeout(() => view.ctrl.abort(), 90000);
        renderFoot();
        let error = "", wait = 0;   // wait: متى يقدر يعيد نفس التعديل (null = ما تفيد الإعادة)
        try {
            const page = await readCountry(plan.countryPath);
            const res = await fetch(API + "/api/plan/edit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: view.ctrl.signal,
                body: JSON.stringify({
                    country_id: plan.countryId, country_name: plan.countryName,
                    budget: plan.budget || 0, people: plan.people || 1,
                    plan: { summary: plan.data.summary, days: plan.data.days, tips: plan.data.tips },
                    instruction: ask, day: planDays()[view.day].day,
                    page_cities: page.cities, page_recipes: page.recipes, page_events: page.events,
                }),
            });
            const data = await res.json().catch(() => ({}));
            if (V !== view) return;
            if (!res.ok || !Array.isArray(data.days) || !data.days.length) {
                error = data.detail || "صار خطأ، حاول مرة ثانية";
                wait = sfRetry.after(res.ok ? 500 : res.status, data.detail);
            }
            else {
                view.undo.push({ data: plan.data, budget: plan.budget, people: plan.people, changed: view.changed, note: view.note });
                plan.data = { summary: data.summary, days: data.days, tips: data.tips };
                plan.budget = data.budget;
                plan.people = data.people;
                plan.duration = data.days.length;
                view.changed = new Set(data.changed_days || []);
                view.note = data.note || "تعدلت الخطة";
            }
        } catch (_) {
            if (V !== view) return;
            error = "تعذر الاتصال بالسيرفر، حاول بعد لحظات";
        } finally {
            clearTimeout(timer);
            view.busy = false;
        }
        if (error) {
            renderFoot();
            const input = $(".aip-form input");
            if (input) input.value = ask;   // ما يضيع اللي كتبه
            if (wait !== null) {
                const row = document.createElement("div");
                row.className = "sf-retry-row";
                row.append(Object.assign(document.createElement("span"), { textContent: error }), sfRetry.button(() => askEdit(ask), wait));
                $(".ai-plan-foot").prepend(row);
            } else showToast(error, "error");
            return;
        }
        view.composing = false;
        const first = planDays().findIndex((d) => view.changed.has(d.day));
        render(view.changed.has(planDays()[view.day]?.day) || first < 0 ? view.day : first);
        if (view.opts.onChange) view.opts.onChange(plan);
    }

    function undoEdit() {
        const last = V.undo.pop();
        if (!last) return;
        Object.assign(V.plan, { data: last.data, budget: last.budget, people: last.people, duration: last.data.days.length });
        V.changed = last.changed;
        V.note = last.note;
        render(V.day);
        if (V.opts.onChange) V.opts.onChange(V.plan);
    }

    function onPlanClick(ev) {
        const t = ev.target;
        const tab = t.closest("[data-day]"), step = t.closest("[data-step]"), ask = t.closest("[data-ask]");
        if (tab) setDay(Number(tab.dataset.day));
        else if (step) {
            setDay(V.day + Number(step.dataset.step));
            const body = $(".ai-plan-body"), rail = $(".aip-tabs");
            if (rail.offsetTop < body.scrollTop) body.scrollTo({ top: rail.offsetTop, behavior: "smooth" });
        }
        else if (ask) askEdit(ask.dataset.ask);
        else if (t.closest(".aip-edit")) { V.composing = true; renderFoot(); }
        else if (t.closest(".aip-cancel")) { V.composing = false; renderFoot(); }
        else if (t.closest(".aip-undo")) undoEdit();
        else if (t.closest(".ai-plan-save")) savePlan();
        else if (t.closest(".aip-pdf")) downloadPdf();
    }

    // ===== الخطة كملف PDF: نرسم الصفحات على canvas (العربي يطلع مضبوط) ونجمعها PDF بدون أي مكتبة =====
    const PDF_W = 595, PDF_H = 842, PDF_M = 40, PDF_ZOOM = 2.6;   // A4 بالنقاط، والتكبير للوضوح وقت الطباعة
    const INK = "#24143F", SOFT = "#6A5F80", HAIR = "#E2DAEF", TINT = "#F6F2FC", DEEP = "#2C1656", SUN = "#F28500";
    const shortName = (t) => stripEmoji(t).split(/\s+[–-]\s+/)[0];

    function pdfImage(url, w) {
        return new Promise((done) => {
            if (!url) return done(null);
            const img = new Image(), stop = setTimeout(() => done(null), 9000);
            img.crossOrigin = "anonymous";
            img.onload = () => { clearTimeout(stop); done(img); };
            img.onerror = () => { clearTimeout(stop); done(null); };   // بدون صورة أحسن من بدون ملف
            img.src = w ? sfThumb(resolveImg(url), w) : url;
        });
    }

    async function drawPlan(plan) {
        const days = plan.data.days || [], base = plan.countryPath || "/countries";
        const countryEn = (await loadMapNames())[base.split("/").pop()] || "";
        const { cities } = await readCountry(base);
        const cityOf = (d) => cities.find((c) => c.ref && c.ref === d.city_ref) || cities.find((c) => shortName(c.name) === shortName(d.city_name));
        const names = [...new Set(days.map((d) => shortName(d.city_name)).filter(Boolean))];
        const photos = {};
        const [cover, logo, burj] = await Promise.all([
            pdfImage(plan.img, 1200),
            pdfImage("https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_600/logo-img.PNG"),
            pdfImage("/img/burj-logo.png"),
            ...names.map(async (n) => { photos[n] = await pdfImage(cityOf(days.find((d) => shortName(d.city_name) === n))?.img, 1000); }),
            ...[400, 500, 700].map((w) => document.fonts.load(`${w} 20px "IBM Plex Sans Arabic"`, "سفرة Aa").catch(() => {})),
            document.fonts.load("700 20px SfRiyal", "﷼").catch(() => {}),
        ]);

        const pages = [];
        let c, y, links;
        const font = (size, weight = 400) => { c.font = `${weight} ${size}px SfRiyal, "IBM Plex Sans Arabic", sans-serif`; };
        const text = (t, x, top, size, weight, color, align = "right") => {
            font(size, weight); c.fillStyle = color; c.textAlign = align; c.fillText(t, x, top);
        };
        const wrap = (t, width, size, weight, max = 99) => {
            font(size, weight);
            const out = [""];
            for (const word of String(t || "").split(/\s+/).filter(Boolean)) {
                const next = out[out.length - 1] ? out[out.length - 1] + " " + word : word;
                if (c.measureText(next).width <= width || !out[out.length - 1]) out[out.length - 1] = next;
                else out.push(word);
            }
            if (out.length > max) {
                out.length = max;
                let last = out[max - 1];
                while (last && c.measureText(last + "…").width > width) last = last.slice(0, -1);
                out[max - 1] = last.trim() + "…";
            }
            return out;
        };
        const lines = (arr, x, top, size, weight, color, step) => arr.forEach((l, i) => text(l, x, top + i * step, size, weight, color));
        const box = (x, top, w, h, r, fill, stroke) => {
            c.beginPath(); c.roundRect(x, top, w, h, r);
            if (fill) { c.fillStyle = fill; c.fill(); }
            if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
        };
        const dash = (x1, y1, x2, y2, color, gap = [3, 4]) => {
            c.save(); c.strokeStyle = color; c.lineWidth = 1.2; c.lineCap = "round"; c.setLineDash(gap);
            c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.restore();
        };
        const icon = (d, x, top, size, color, solid, turn = 0) => {
            c.save(); c.translate(x + size / 2, top + size / 2); c.rotate(turn); c.scale(size / 24, size / 24); c.translate(-12, -12);
            const p = new Path2D(d);
            if (solid) { c.fillStyle = color; c.fill(p); }
            else { c.strokeStyle = color; c.lineWidth = 1.7; c.lineCap = c.lineJoin = "round"; c.stroke(p); }
            c.restore();
        };
        // صورة تغطي المكان كامل + تظليل بنفسجي عشان النص فوقها ينقرأ
        const photo = (img, x, top, w, h, r, shade) => {
            c.save(); c.beginPath(); c.roundRect(x, top, w, h, r); c.clip();
            c.fillStyle = DEEP; c.fillRect(x, top, w, h);
            if (img) {
                const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
                c.drawImage(img, x + (w - iw) / 2, top + (h - ih) / 2, iw, ih);
            }
            shade(); c.restore();
        };
        const link = (x, top, w, h, url) => links.push([x, top, w, h, url]);
        function newPage() {
            const cv = document.createElement("canvas");
            cv.width = PDF_W * PDF_ZOOM; cv.height = PDF_H * PDF_ZOOM;
            c = cv.getContext("2d");
            c.scale(PDF_ZOOM, PDF_ZOOM);
            c.direction = "rtl"; c.textBaseline = "alphabetic"; c.imageSmoothingQuality = "high";
            c.fillStyle = "#fff"; c.fillRect(0, 0, PDF_W, PDF_H);
            links = [];
            pages.push({ cv, c, links });
            y = PDF_M + 4;
        }
        const BOTTOM = PDF_H - 44, RIGHT = PDF_W - PDF_M, WIDE = PDF_W - PDF_M * 2;
        const need = (h) => { if (y + h > BOTTOM) { newPage(); return true; } return false; };

        // ---------- الغلاف ----------
        newPage();
        photo(cover || photos[names[0]], 0, 0, PDF_W, 238, 0, () => {
            const g = c.createLinearGradient(0, 0, 0, 238);
            g.addColorStop(0, "rgba(31,18,56,.62)"); g.addColorStop(.45, "rgba(31,18,56,.30)"); g.addColorStop(1, "rgba(31,18,56,.94)");
            c.fillStyle = g; c.fillRect(0, 0, PDF_W, 238);
        });
        if (logo) { const h = 62, w = h * logo.naturalWidth / logo.naturalHeight; c.drawImage(logo, RIGHT - w, 28, w, h); }
        text("sofraah.com", PDF_M, 50, 11, 500, "#fff", "left");
        link(PDF_M - 4, 36, 80, 20, location.origin);
        text("خطتك في", RIGHT, 126, 17, 500, "#FFD9A6");
        let big = 46;
        for (font(big, 700); big > 24 && c.measureText(plan.countryName).width > WIDE; font(big, 700)) big -= 2;
        text(plan.countryName, RIGHT, 171, big, 700, "#fff");

        // ---------- التذكرة ----------
        const TY = 198, TH = 84, STUB = 78;
        c.save(); c.shadowColor = "rgba(36,20,63,.22)"; c.shadowBlur = 22 * PDF_ZOOM; c.shadowOffsetY = 6 * PDF_ZOOM;
        box(PDF_M, TY, WIDE, TH, 14, "#fff"); c.restore();
        c.save(); c.beginPath(); c.roundRect(PDF_M, TY, WIDE, TH, 14); c.clip();
        c.fillStyle = SUN; c.fillRect(PDF_M, TY, STUB, TH); c.restore();
        icon(PLANE, PDF_M + STUB / 2 - 17, TY + TH / 2 - 17, 34, "#1F1238", true, -Math.PI / 2);
        dash(PDF_M + STUB, TY + 10, PDF_M + STUB, TY + TH - 10, "#fff");
        const people = Number(plan.people) || 0;
        const fields = [["المدة", daysWord(days.length)],
            people && ["المسافرين", countWord(people, "مسافر واحد", "مسافرين", "مسافرين", "مسافر")],
            plan.budget > 1 && ["الميزانية", `${Number(plan.budget).toLocaleString("en-US")} ﷼`],
            names.length && ["المدن", countWord(names.length, "مدينة وحدة", "مدينتين", "مدن", "مدينة")]].filter(Boolean);
        const cell = (WIDE - STUB - 24) / fields.length;
        fields.forEach(([k, v], i) => {
            const x = RIGHT - 18 - i * cell;
            text(k, x, TY + 34, 10.5, 500, SOFT);
            let s = 16;
            for (font(s, 700); s > 10 && c.measureText(v).width > cell - 10; font(s, 700)) s -= .5;
            text(v, x, TY + 58, s, 700, INK);
        });
        y = TY + TH + 30;

        // ---------- مسار المدن ----------
        if (names.length > 1) {
            const show = names.slice(0, 5), gap = (WIDE - 90) / (show.length - 1);
            const at = (i) => RIGHT - 45 - i * gap;
            dash(at(0) - 12, y, at(show.length - 1) + 12, y, SUN);
            for (let i = 0; i + 1 < show.length; i++) {
                c.fillStyle = "#fff"; c.fillRect((at(i) + at(i + 1)) / 2 - 11, y - 8, 22, 16);
                icon(PLANE, (at(i) + at(i + 1)) / 2 - 7, y - 7, 14, SUN, true, -Math.PI / 2);
            }
            show.forEach((n, i) => {
                c.beginPath(); c.arc(at(i), y, 6, 0, 7); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = SUN; c.lineWidth = 2.6; c.stroke();
                const more = i === 4 && names.length > 5 ? ` +${arDigits(names.length - 5)}` : "";
                text(wrap(n, Math.min(gap - 6, 110), 11.5, 700, 1)[0] + more, at(i), y + 24, 11.5, 700, INK, "center");
            });
            y += 50;
        }
        const sum = wrap(plan.data.summary, WIDE, 12.5, 400);
        if (sum[0]) { lines(sum, RIGHT, y + 8, 12.5, 400, INK, 21); y += sum.length * 21 + 16; }

        // ---------- شريكنا برج: الشريحة + كود الخصم (الكرت كله ينضغط) ----------
        const LIME = "#A9FF02", BH = 78;
        box(PDF_M, y, WIDE, BH, 14, "#060606");
        const bx = burj ? RIGHT - 76 : RIGHT - 20;
        if (burj) c.drawImage(burj, RIGHT - 62, y + 17, 46, 44);
        text("جهّز شريحتك الدولية قبل سفرتك", bx, y + 34, 15, 700, "#fff");
        text("إنترنت في أكثر من ١٩٠ دولة مع شريكنا برج", bx, y + 56, 10.5, 400, "#D0D0D0");
        const cx = PDF_M + 14, cw = 146;
        c.save(); c.setLineDash([4, 3]); box(cx, y + 12, cw, 30, 8, "#141414", "#7A7A7A"); c.restore();
        text("SOFRAH10", cx + 12, y + 32, 14, 700, "#fff", "left");
        box(cx + cw - 53, y + 18, 47, 18, 5, LIME);
        text("خصم ١٠٪", cx + cw - 29.5, y + 31, 9.5, 700, "#060606", "center");
        text("اضغط هنا وافتح موقع برج", cx + cw / 2, y + 61, 10.5, 700, LIME, "center");
        link(PDF_M, y, WIDE, BH, "https://useburj.com/ar");
        y += BH + 16;

        // ---------- توضيح إن الأماكن تنضغط ----------
        icon(PATHS.tap, RIGHT - 18, y - 1, 18, SUN);
        text("اضغط على أي مكان أو فعالية أو أكلة في الخطة، وننقلك لموقعه على الخريطة أو كرته في سفرة.", RIGHT - 25, y + 12, 11, 500, INK);
        y += 34;

        // ---------- الأيام ----------
        const BADGE = 46, COLX = RIGHT - BADGE - 16, COLW = (COLX - PDF_M - 14) / 2, ROW = 42;
        const seen = new Set();
        let prev = "";
        const stopsOf = (d) => [...(d.stops || []), ...["recipe", "event"].filter((f) => d[f] && d[f].ref).map((f) => ({ type: f, ...d[f] }))];
        days.forEach((d) => {
            const city = shortName(d.city_name), stops = stopsOf(d), rows = Math.ceil(stops.length / 2);
            // خطط قديمة انحفظت بنص (صباحاً/ظهراً/مساءً)
            const old = [["morning", "صباحاً"], ["afternoon", "ظهراً"], ["evening", "مساءً"]].filter(([f]) => d[f])
                .flatMap(([f, l]) => wrap(`${l}: ${stripEmoji(d[f])}`, COLX - PDF_M, 11, 400));
            const title = wrap(stripEmoji(d.title) || `اليوم ${arDigits(d.day)}`, COLX - PDF_M, 15, 700, 2);
            const again = city && seen.has(city) && city !== prev;
            const free = !stops.length && !old.length;
            const body = title.length * 21 + (again ? 17 : 0) + old.length * 18 + (free ? 20 : rows * ROW) + 6;
            const h = Math.max(body, BADGE + 6);
            const fresh = city && !seen.has(city);
            need(h + (fresh ? 104 : 0));

            if (fresh) {   // أول مرة نوصل المدينة: شريط بصورتها
                seen.add(city);
                photo(photos[city], PDF_M, y, WIDE, 82, 14, () => {
                    const g = c.createLinearGradient(RIGHT, 0, PDF_M, 0);
                    g.addColorStop(0, "rgba(31,18,56,.90)"); g.addColorStop(.55, "rgba(31,18,56,.45)"); g.addColorStop(1, "rgba(31,18,56,.08)");
                    c.fillStyle = g; c.fillRect(PDF_M, y, WIDE, 82);
                });
                const en = stripEmoji(d.city_name).split(/\s+[–-]\s+/)[1] || "";
                text(city, RIGHT - 20, y + (en ? 42 : 49), 22, 700, "#fff");
                if (en) text(en, RIGHT - 20, y + 61, 11.5, 500, "#FFD9A6");
                link(PDF_M, y, WIDE, 82, location.origin + base + (d.city_ref ? `?city=${encodeURIComponent(d.city_ref)}` : ""));
                y += 102;
            }
            prev = city;

            box(RIGHT - BADGE, y, BADGE, BADGE, 12, DEEP);
            text("يوم", RIGHT - BADGE / 2, y + 17, 9.5, 500, "#FFD9A6", "center");
            text(arDigits(d.day), RIGHT - BADGE / 2, y + 37, 19, 700, "#fff", "center");
            if (h > BADGE + 16) dash(RIGHT - BADGE / 2, y + BADGE + 7, RIGHT - BADGE / 2, y + h - 4, "#CDBFE4");

            let ty = y + 17;
            lines(title, COLX, ty, 15, 700, INK, 21);
            ty += title.length * 21;
            if (again) { text(city, COLX, ty - 3, 11, 500, "#B35F00"); ty += 17; }
            lines(old, COLX, ty, 11, 400, INK, 18);
            ty += old.length * 18 - 8;
            if (free) text("يوم راحة حر في المدينة، بدون برنامج.", COLX, ty + 9, 11.5, 400, SOFT);
            stops.forEach((st, i) => {
                const kind = st.type === "place" ? st.kind : st.type;
                const x = COLX - (i % 2) * (COLW + 14), top = ty + Math.floor(i / 2) * ROW;
                box(x - COLW, top, COLW, ROW - 6, 10, TINT);
                icon(PATHS[kind] || PATHS.pin, x - 27, top + 9, 18, "#5A2FA8");
                box(x - COLW + 9, top + 12, 12, 12, 3, "#fff", "#B9A8D6");   // مربع تأشّر عليه لو طبعتها
                icon(PATHS.left, x - COLW + 25, top + 11, 14, SUN);   // سهم يبيّن إنه ينضغط
                // السطر الأول الاسم بالعربي، والثاني نوعه + الاسم الإنجليزي (يفيد مع التاكسي والخرائط)
                const [ar, ...en] = stripEmoji(st.name).split(/\s+[–-]\s+/), tag = LABELS[kind] || "";
                text(wrap(ar, COLW - 80, 11, 700, 1)[0], x - 36, top + 16, 11, 700, INK);
                text(tag, x - 36, top + 29, 8.5, 500, "#B35F00");
                const used = c.measureText(tag).width + 6;
                if (en.length) text(wrap(en.join(" "), COLW - 80 - used, 8.5, 400, 1)[0], x - 36 - used, top + 29, 8.5, 400, SOFT);
                const url = st.type === "recipe" ? `${location.origin}/recipes?recipe=${encodeURIComponent(st.ref)}`
                    : st.type === "event" ? `${location.origin}/events?event=${encodeURIComponent(st.ref)}`
                    : countryEn ? mapUrl(st.name, d.city_name, countryEn) : location.origin + base;
                link(x - COLW, top, COLW, ROW - 6, url);
            });
            y += h + 14;
        });

        // ---------- النصائح ----------
        const tips = (plan.data.tips || []).map((t) => wrap(stripEmoji(t), WIDE - 58, 11.5, 400));
        const tipsH = 48 + tips.reduce((n, t) => n + t.length * 18 + 6, 0);
        const LEGAL = "الخطة مقترحة بالذكاء الاصطناعي من أماكن سفرة، تأكد من الأسعار والمواعيد قبل الحجز.";
        if (tips.length) {
            need(tipsH + 34);
            box(PDF_M, y, WIDE, tipsH, 14, "#FFF6EA");
            text("نصائح لرحلتك", RIGHT - 20, y + 28, 14, 700, INK);
            let ty = y + 50;
            tips.forEach((t) => {
                c.beginPath(); c.arc(RIGHT - 23, ty - 4, 2.6, 0, 7); c.fillStyle = SUN; c.fill();
                lines(t, RIGHT - 36, ty, 11.5, 400, INK, 18);
                ty += t.length * 18 + 6;
            });
            y += tipsH + 22;
        } else need(24);
        text(LEGAL, RIGHT, y + 6, 9.5, 400, SOFT);

        pages.forEach((p, i) => {   // التذييل
            c = p.c; links = p.links;
            c.fillStyle = HAIR; c.fillRect(PDF_M, PDF_H - 38, WIDE, 1);
            text(`سفرة، خطتك في ${plan.countryName}`, RIGHT, PDF_H - 20, 9.5, 500, SOFT);
            text(`${arDigits(i + 1)} من ${arDigits(pages.length)}`, PDF_M, PDF_H - 20, 9.5, 500, SOFT, "left");
        });
        return pages;
    }

    // ملف PDF بأبسط صورة: كل صفحة صورة JPEG + روابط قابلة للضغط
    async function pdfBlob(pages, title) {
        const enc = new TextEncoder(), parts = [], at = [];
        let size = 0;
        const put = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); size += b.length; };
        const obj = (n, body, bytes) => {
            at[n] = size;
            put(`${n} 0 obj\n${body}\n`);
            if (bytes) { put("stream\n"); put(bytes); put("\nendstream\n"); }
            put("endobj\n");
        };
        const hex = "FEFF" + [...title].map((ch) => ch.charCodeAt(0).toString(16).padStart(4, "0")).join("");
        put("%PDF-1.4\n");
        obj(1, "<< /Type /Catalog /Pages 2 0 R /Lang (ar) /ViewerPreferences << /Direction /R2L /DisplayDocTitle true >> >>");
        obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ")}] >>`);
        obj(3, `<< /Title <${hex}> /Creator (sofraah.com) >>`);
        for (const [i, p] of pages.entries()) {
            const n = 4 + i * 3;
            const jpg = await new Promise((ok, no) => p.cv.toBlob((b) => b ? ok(b) : no(new Error("canvas")), "image/jpeg", .88));
            const bytes = new Uint8Array(await jpg.arrayBuffer());
            const annots = p.links.map(([x, t, w, h, url]) =>
                `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${[x, PDF_H - t - h, x + w, PDF_H - t].map((v) => v.toFixed(1)).join(" ")}] /A << /S /URI /URI (${new URL(url, location.origin).href.replace(/[\\()]/g, "\\$&")}) >> >>`).join("\n");
            const draw = enc.encode(`q ${PDF_W} 0 0 ${PDF_H} 0 0 cm /P Do Q`);
            obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_W} ${PDF_H}] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R /Annots [${annots}] >>`);
            obj(n + 1, `<< /Length ${draw.length} >>`, draw);
            obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.cv.width} /Height ${p.cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`, bytes);
            p.cv.width = p.cv.height = 0;   // نفرّغ الذاكرة أول بأول (مهم بالآيفون)
        }
        const start = size, total = 4 + pages.length * 3;
        put(`xref\n0 ${total}\n0000000000 65535 f \n` + at.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join(""));
        put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF`);
        return new Blob(parts, { type: "application/pdf" });
    }

    async function downloadPdf() {
        const view = V;
        if (view.pdf || view.busy) return;
        view.pdf = true;
        renderFoot();
        try {
            const plan = structuredClone(view.plan);
            const title = `سفرة - خطة ${plan.countryName}`;
            const blob = await pdfBlob(await drawPlan(plan), title);
            const file = new File([blob], title + ".pdf", { type: "application/pdf" });
            let shared = false;
            // بالجوال: قائمة المشاركة (واتساب، حفظ بالملفات، طباعة)، ولو ما اشتغلت ننزله عادي
            if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) {
                try { await navigator.share({ files: [file], title }); shared = true; }
                catch (e) { shared = e.name === "AbortError"; }
            }
            if (!shared) {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(file);
                a.download = file.name;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(a.href), 60000);
                showToast("نزّلنا خطتك PDF", "success");
            }
        } catch (e) {
            console.error("pdf", e);
            showToast("ما قدرنا نجهز الملف، حاول مرة ثانية", "error");
        }
        view.pdf = false;
        if (V === view) renderFoot();
    }

    // نافذة الخطة (والتحميل والأخطاء قبلها) — opts: { onClose() }
    function modal(bodyHtml, opts, title) {
        let m = document.getElementById("aiPlanModal");
        if (!m) {
            m = document.createElement("div");
            m.id = "aiPlanModal";
            m.className = "ai-plan-modal";
            m.setAttribute("role", "dialog");
            m.setAttribute("aria-modal", "true");
            m.setAttribute("aria-label", "خطة الرحلة");
            m.innerHTML = `<div class="ai-plan-box">
                    <header class="ai-plan-head"><div><span class="aip-eyebrow">TRAVEL PASS</span><h3></h3></div><button type="button" class="ai-plan-close" aria-label="إغلاق">✕</button></header>
                    <div class="ai-plan-body"></div>
                    <footer class="ai-plan-foot" hidden></footer>
                </div>`;
            m.addEventListener("click", (ev) => {
                if (ev.target === m || ev.target.closest(".ai-plan-close")) { close(); return; }
                const open = ev.target.closest("[data-sf-open]");
                if (open) { openDetail(open.dataset.sfOpen, open.dataset.ref); return; }
                if (V) onPlanClick(ev);
            });
            m.addEventListener("submit", (ev) => {
                ev.preventDefault();
                if (V) askEdit(m.querySelector(".aip-form input").value);
            });
            m.addEventListener("keydown", (ev) => {
                if (!V || ev.target.getAttribute("role") !== "tab") return;
                const to = { ArrowLeft: V.day + 1, ArrowRight: V.day - 1, Home: 0, End: planDays().length - 1 }[ev.key];
                if (to === undefined) return;
                ev.preventDefault();
                setDay(to, true);
            });
            document.body.appendChild(m);
        }
        if (opts) m._sfOpts = opts;
        if (!title) { V = null; m.querySelector(".ai-plan-foot").hidden = true; }   // تحميل أو خطأ
        m.querySelector("h3").innerHTML = title || "خطتك بالذكاء الاصطناعي";
        m.querySelector(".ai-plan-body").innerHTML = bodyHtml;
        return m;
    }
    function close(force) {
        const m = document.getElementById("aiPlanModal");
        if (!m || document.getElementById("safra-confirm")) return;
        if (force !== true && isDirty()) {
            showConfirm("عندك تعديل ما حفظته على الخطة، تطلع بدون ما تحفظه؟", () => close(true));
            return;
        }
        if (V && V.ctrl) V.ctrl.abort();
        const o = { ...(m._sfOpts || {}), ...((V && V.opts) || {}) };
        V = null;
        m.remove();
        if (o.onClose) o.onClose();
    }

    // يفتح خطة محفوظة (ai_plans) بنفس الصفحة — countryPathOf(country_id) يرجع مسار صفحة الدولة
    async function openSaved(id, countryPathOf, opts) {
        modal('<p class="ai-plan-loading">جاري فتح خطتك…</p>', opts);
        try {
            const res = await fetch(`${API}/api/plans/${encodeURIComponent(id)}`);
            const saved = await res.json().catch(() => ({}));
            if (!document.getElementById("aiPlanModal")) return null;
            if (!res.ok) {
                modal(`<p class="ai-plan-error">${esc(saved.detail || "ما قدرنا نفتح الخطة")}</p>`);
                return null;
            }
            const plan = {
                countryId: saved.country_id,
                countryName: saved.country_name,
                countryPath: (countryPathOf && countryPathOf(saved.country_id)) || "/countries",
                img: saved.img,
                budget: saved.params?.budget,
                people: saved.params?.people,
                duration: saved.params?.duration,
                data: saved.plan,
                savedId: saved.id,
                ts: Date.now(),
            };
            return plan;
        } catch (_) {
            if (document.getElementById("aiPlanModal")) modal('<p class="ai-plan-error">تعذر الاتصال بالسيرفر، حاول بعد لحظات</p>');
            return null;
        }
    }

    // ===== كرت الأكلة / الفعالية فوق الخطة (من بيانات صفحة الوصفات/الفعاليات نفسها) =====
    const pages = {};
    function loadPage(path) {
        if (!pages[path]) {
            pages[path] = fetch(path)
                .then((r) => { if (!r.ok) throw new Error(); return r.text(); })
                .then((t) => new DOMParser().parseFromString(t, "text/html"))
                .catch((e) => { delete pages[path]; throw e; });
        }
        return pages[path];
    }
    // صفحة الدولة: المدن (مع أماكنها) والأكلات والفعاليات ومعرّفاتها — منها بس تنبني الخطة وتتعدل
    async function readCountry(path) {
        const empty = { cities: [], recipes: [], events: [] };
        try {
            const doc = await loadPage(path);
            const refFrom = (el, key) => {
                try { return new URL(el?.getAttribute("href") || "", location.origin).searchParams.get(key) || ""; } catch (_) { return ""; }
            };
            const items = (cls, btn, key) => [...doc.querySelectorAll("." + cls)].map((el) => ({
                ref: refFrom(el.querySelector(btn), key),
                name: el.querySelector(".name-" + cls)?.textContent.trim() || "",
            })).filter((x) => x.ref && x.name);
            const cities = [...doc.querySelectorAll(".cite")].map((el) => {
                const m = (el.querySelector(".save-btn")?.getAttribute("onclick") || "").match(/saveItem\('city',\s*'([^']+)'/);
                const d = el.dataset;
                return {
                    ref: m ? m[1] : "", name: d.name || el.querySelector(".name")?.textContent.trim() || "", img: d.img || "", desc: d.desc || "",
                    historic: d.historic || "", restaurants: d.restaurants || "", cafes: d.cafes || "", events: d.events || "",
                };
            }).filter((c) => c.name);
            return { cities, recipes: items("foods", "a.for-more-btn", "recipe"), events: items("event", "a.event-btn", "event") };
        } catch (_) { return empty; }
    }
    const splitPipe = (raw) => String(raw || "").split("|").map((x) => x.trim()).filter(Boolean);
    // المقادير × الكمية — نفس حساب نافذة الوصفات (recipes.js): رقم + وحدة + تقريبها بالملعقة أو الكوب
    const NO_CUPS = ["لحم","دجاج","سمك","سلمون","تونة","روبيان","جمبري","فيليه","ستيك","مفروم","كبدة",
        "بصل","ثوم","طماطم","بطاطس","جزر","كوسة","باذنجان","فلفل","خيار","خس","سبانخ",
        "بروكلي","قرنبيط","فطر","فاصوليا","بازلاء","ملفوف","ذرة","كرفس","شمندر","جرجير",
        "تفاح","موز","برتقال","فراولة","عنب","مانجا","أناناس","رمان","كيوي","تمر","تين",
        "خوخ","كمثرى","بطيخ","شمام","ليمون","نودلز","بيض","فول","بسكوت","عدس","حلبة","لوز","بلح","حبار","كزبرة","بط","سلطعون","ثلج","شعيرية"];
    const NO_SPOONS = ["فطر","بيض","بصل","ثوم","حلبة","كزبرة"];
    const nice = (n) => Number.isInteger(n) ? n : Number(n.toFixed(2));
    const hasWord = (words, name) => words.some((w) => name.includes(w));
    function measure(value, unit, name) {
        if (unit !== "غ" && unit !== "مل") return "";
        if (value > 0 && value <= 49 && !hasWord(NO_SPOONS, name)) {
            return ` (${value >= 1 && value <= 4 ? "½" : Math.round(value / 5 * 2) / 2} ملعقة صغيرة)`;
        }
        return hasWord(NO_CUPS, name) ? "" : ` (${nice(value / 250)} كوب)`;
    }
    function triples(raw, times = 1) {
        const parts = splitPipe(raw);
        const out = [];
        for (let i = 0; i + 2 < parts.length; i += 3) {
            const name = parts[i], qty = Number(parts[i + 1]), unit = parts[i + 2];
            if (!name || Number.isNaN(qty) || !unit) continue;
            const value = nice(qty * times);
            out.push(`${esc(name)} <span class="sf-detail-qty">${value} ${esc(unit)}${measure(value, unit, name)}</span>`);
        }
        return out;
    }
    const list = (title, items, tag) => items.length
        ? `<h4>${title}</h4><${tag} class="sf-detail-list">${items.map((x) => `<li>${x}</li>`).join("")}</${tag}>` : "";
    const chips = (items) => items.length ? `<div class="sf-detail-chips">${items.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : "";
    const head = (img, title, tags) => `
        ${img ? `<img class="sf-detail-img" src="${esc(img)}" alt="${esc(title)}" loading="lazy">` : ""}
        <h3>${esc(title)}</h3>${chips(tags.filter(Boolean))}`;

    const qtyLists = (d, times) => list("المكونات", triples(d.ingredients, times), "ul") + list("البهارات", triples(d.spices, times), "ul");
    // الكمية للأكلات الرئيسية بس، زي نافذة الوصفات
    const canScale = (card, d) => card.dataset.region === "main-foods" && triples(d.ingredients).length > 0;
    function bindServings(box, d) {
        const bar = box.querySelector(".sf-serv");
        if (!bar) return;
        const input = bar.querySelector("input");
        let times = 1;
        const read = () => parseInt(input.value.replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[^0-9]/g, ""), 10);
        const set = (n, typing) => {
            times = Math.min(100, Math.max(1, n));
            if (!typing) input.value = times;
            box.querySelector(".sf-qty-lists").innerHTML = qtyLists(d, times);
        };
        bar.querySelectorAll("[data-serv]").forEach((b) => b.addEventListener("click", () => set(times + Number(b.dataset.serv))));
        input.addEventListener("focus", () => input.select());
        input.addEventListener("input", () => { const n = read(); if (n >= 1) set(n, true); });
        input.addEventListener("change", () => { const n = read(); set(Number.isNaN(n) ? times : n); });
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
    }

    function recipeHtml(card, btn) {
        const d = btn.dataset;
        return head(d.img, d.title || "وصفة", [card.dataset.country])
            + (canScale(card, d) ? `
                <div class="sf-serv"><span>الكمية:</span>
                    <button type="button" data-serv="-1" aria-label="تقليل الكمية">−</button>
                    <input type="text" value="1" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="الكمية">
                    <button type="button" data-serv="1" aria-label="زيادة الكمية">+</button>
                </div>` : "")
            + `<div class="sf-qty-lists">${qtyLists(d, 1)}</div>`
            + (splitPipe(d.sauces).length ? `<h4>الصوصات</h4>${chips(splitPipe(d.sauces))}` : "")
            + list("طريقة التحضير", splitPipe(d.steps).map(esc), "ol");
    }
    function eventHtml(card, btn) {
        const d = btn.dataset;
        const info = [["المكان", d.location], ["المدة", d.duration], ["الطقس", d.weather], ["أقرب مطار", d.airport]]
            .filter(([, v]) => v).map(([k, v]) => `<b>${k}</b> ${esc(v)}`);
        const acts = splitPipe(d.activities);
        const actItems = [];
        for (let i = 0; i < acts.length; i += 2) actItems.push(`${esc(acts[i])}${acts[i + 1] ? ` <span class="sf-detail-qty">${esc(acts[i + 1])}</span>` : ""}`);
        const budget = [["رسوم الفعاليات", d.eventFee], ["المجموع التقريبي", d.total]]
            .filter(([, v]) => v).map(([k, v]) => `<b>${k}</b> ${esc(v)}`);
        return head(d.img, d.title || "فعالية", [stripEmoji(d.country), d.date])
            + (d.desc ? `<p class="sf-detail-desc">${esc(d.desc)}</p>` : "")
            + list("تفاصيل الرحلة", info, "ul")
            + list("الفعاليات المتاحة", actItems, "ul")
            + list("الميزانية التقريبية للفرد", budget, "ul");
    }

    function detailBox(bodyHtml) {
        let m = document.getElementById("sfDetailModal");
        if (!m) {
            m = document.createElement("div");
            m.id = "sfDetailModal";
            m.className = "sf-detail-modal";
            m.setAttribute("role", "dialog");
            m.setAttribute("aria-modal", "true");
            m.innerHTML = '<div class="sf-detail-box"><button type="button" class="ai-plan-close" aria-label="إغلاق">✕</button><div class="sf-detail-body"></div></div>';
            m.addEventListener("click", (ev) => {
                if (ev.target === m || ev.target.closest(".ai-plan-close")) m.remove();
            });
            document.body.appendChild(m);
        }
        m.querySelector(".sf-detail-body").innerHTML = bodyHtml;
        return m;
    }
    const warmUp = (type) => { loadPage(type === "recipe" ? "/recipes" : "/events").catch(() => {}); };
    async function openDetail(type, ref) {
        if (!ref || (type !== "recipe" && type !== "event")) return;
        const m = detailBox('<p class="ai-plan-loading">جاري فتح الكرت…</p>');
        try {
            const doc = await loadPage(type === "recipe" ? "/recipes" : "/events");
            if (!m.isConnected) return;
            const card = doc.getElementById(ref);
            const btn = card && card.querySelector(type === "recipe" ? ".recipes-item" : ".event-item");
            if (!btn) { detailBox('<p class="ai-plan-error">ما لقينا هذا الكرت</p>'); return; }
            detailBox(type === "recipe" ? recipeHtml(card, btn) : eventHtml(card, btn));
            if (type === "recipe") bindServings(m, btn.dataset);
            if (window.sfBookmark) sfBookmark.mount(m.querySelector(".sf-detail-body"), type, ref, sfBookmark.shortName(btn.dataset.title), btn.dataset.img || "");
            m.querySelector(".sf-detail-box").scrollTop = 0;
        } catch (_) {
            if (m.isConnected) detailBox('<p class="ai-plan-error">تعذر فتح الكرت، حاول بعد لحظات</p>');
        }
    }

    // كرت المدينة (من صفحة الدولة نفسها) — نفس محتوى نافذة المدينة: الأماكن تفتح بالخريطة
    function cityHtml(cite, countryEn) {
        const d = cite.dataset;
        const tags = (raw) => splitPipe(raw).map((item) => {
            const name = esc(stripEmoji(item));
            return countryEn
                ? `<a class="sf-detail-tag" href="${esc(mapUrl(item, d.name, countryEn))}" target="_blank" rel="noopener" title="افتح الموقع في خرائط قوقل">${name}</a>`
                : `<span class="sf-detail-tag">${name}</span>`;
        }).join("");
        const sec = (title, raw) => splitPipe(raw).length ? `<h4>${title}</h4><div class="sf-detail-tags">${tags(raw)}</div>` : "";
        return head(d.img, d.name || "مدينة", [])
            + (d.desc ? `<p class="sf-detail-desc">${esc(d.desc)}</p>` : "")
            + (countryEn ? '<p class="ai-plan-hint">اضغط على أي مكان يفتح لك موقعه في الخريطة.</p>' : "")
            + sec("أفضل الأماكن التاريخية", d.historic)
            + sec("أفضل المطاعم", d.restaurants)
            + sec("أفضل المقاهي", d.cafes)
            + sec("فعاليات المدينة", d.events);
    }
    // cityId مثل japan_tokyo — countryPath مسار صفحة الدولة
    async function openCity(cityId, countryPath) {
        if (!cityId || !countryPath) return;
        const m = detailBox('<p class="ai-plan-loading">جاري فتح الكرت…</p>');
        try {
            const [doc, names] = await Promise.all([loadPage(countryPath), loadMapNames()]);
            if (!m.isConnected) return;
            let cite = null, saved = null;
            for (const c of doc.querySelectorAll(".cite")) {
                const on = c.querySelector(".save-btn")?.getAttribute("onclick") || "";
                const mm = on.match(/saveItem\(\s*'city'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'/);
                if (mm && mm[1] === cityId) { cite = c; saved = mm; break; }
            }
            if (!cite) { detailBox('<p class="ai-plan-error">ما لقينا هذي المدينة</p>'); return; }
            detailBox(cityHtml(cite, names[countryPath.split("/").pop()] || ""));
            if (window.sfBookmark) sfBookmark.mount(m.querySelector(".sf-detail-body"), "city", cityId, saved[2], saved[3]);
            m.querySelector(".sf-detail-box").scrollTop = 0;
        } catch (_) {
            if (m.isConnected) detailBox('<p class="ai-plan-error">تعذر فتح الكرت، حاول بعد لحظات</p>');
        }
    }

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const det = document.getElementById("sfDetailModal");
        if (det) det.remove(); else close();
    });

    return { esc, modal, close, show, openSaved, openDetail, openCity, readCountry, warmUp };
})();

function resolveImg(src) {
    if (!src) return '';
    if (src.startsWith('http')) return src;
    return '/img/' + src.replace(/^\/img\//, '');
}

// --- 9. القائمة الجانبية (الجوال) ---
if (typeof menuBtn === 'undefined') {
    var menuBtn  = document.getElementById("menu-btn");
    var sideMenu = document.getElementById("side-menu");
    var closeBtn = document.getElementById("close-btn");
}
if (menuBtn && sideMenu && closeBtn) {
    function openMenu() {
        sideMenu.classList.add("menu-open");
        document.body.style.overflow = "hidden";
    }
    function closeMenu() {
        sideMenu.classList.remove("menu-open");
        document.body.style.overflow = "";
    }
    menuBtn.addEventListener("click", function(e) { e.stopPropagation(); openMenu(); });
    closeBtn.addEventListener("click", function(e) { e.stopPropagation(); closeMenu(); });
    document.addEventListener("keydown", function(e) { if (e.key === "Escape") closeMenu(); });
}

// --- 10. الوضع الليلي (الأساسي) — الزر داخل النافبار ---
(function() {
    const THEME_KEY = "theme";
    const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
    const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    const root = document.documentElement;
    if (!root.getAttribute("data-theme")) root.setAttribute("data-theme", localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark");
    const isDark = () => root.getAttribute("data-theme") === "dark";

    const btn = document.createElement("button");
    btn.id = "dark-mode-toggle";
    btn.type = "button";
    const paint = () => {
        btn.innerHTML = isDark() ? SUN : MOON;
        btn.setAttribute("aria-label", isDark() ? "الوضع النهاري" : "الوضع الليلي");
    };
    paint();
    btn.addEventListener("click", () => {
        const next = isDark() ? "light" : "dark";
        root.setAttribute("data-theme", next);
        localStorage.setItem(THEME_KEY, next);
        paint();
    });
    const slot = document.getElementById("sfThemeSlot");
    if (slot) slot.appendChild(btn);
})();

// --- 10.5 تحويل العملة (ريال ↔ دولار) — الزر داخل النافبار ---
// الريال مربوط بالدولار: 1 دولار = 3.75 ريال
(function() {
    const KEY = "currency";
    const RATE = 3.75;
    const NUM = "[0-9\u0660-\u0669][0-9\u0660-\u0669,\u066C.]*\\+?";
    const RANGE = NUM + "(?:\\s*(?:[\u2013\u2014-]|إلى|الى|لـ)\\s*" + NUM + ")*";
    const CUR = "(?:ريال(?:ات|اً|ًا)?(?:\\s*سعودي[اةًً]*)?|\uFDFC|ر\\.س|SAR)";
    const RE_AFTER = new RegExp("(" + RANGE + ")\\s*" + CUR, "g");
    const RE_BEFORE = new RegExp("SAR\\s*(" + RANGE + ")", "g");
    const RE_NUM = new RegExp(NUM, "g");
    const RE_ONLY_CUR = new RegExp("^\\s*" + CUR + "\\s*$");
    const RE_ONLY_NUM = new RegExp("^\\s*" + NUM + "\\s*$");
    const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1 };
    const orig = new WeakMap(); // النص الأصلي بالريال
    const shown = new WeakMap(); // آخر نص كتبناه بالدولار

    const isUSD = () => localStorage.getItem(KEY) === "USD";
    const toNum = (t) => parseFloat(t.replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x0660).replace(/[,\u066C+]/g, ""));
    const usd = (t) => {
        const n = toNum(t);
        if (isNaN(n)) return t;
        const v = n / RATE;
        return (v < 10 ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString("en-US") + (t.trim().endsWith("+") ? "+" : "");
    };
    const convRange = (r) => r.replace(RE_NUM, usd);
    const convText = (t) => t.replace(RE_AFTER, (m, r) => convRange(r) + " $").replace(RE_BEFORE, (m, r) => convRange(r) + " $");

    function setNode(node, text) {
        if (node.nodeValue !== text) { node.nodeValue = text; }
        shown.set(node, text);
    }
    // رقم في عنصر والعملة في نص بعده، مثل: <span>3,000</span> ريال
    function curAfter(node) {
        const p = node.parentNode;
        const sib = p && p.nextSibling;
        return sib && sib.nodeType === 3 && RE_ONLY_CUR.test(orig.get(sib) || sib.nodeValue) ? sib : null;
    }
    function handle(node) {
        if (!node.parentNode || SKIP[node.parentNode.nodeName]) return;
        // النص تغيّر من الصفحة نفسها؟ نعتبره أصل جديد
        if (!orig.has(node) || shown.get(node) !== node.nodeValue) {
            if (shown.has(node) && shown.get(node) === node.nodeValue) return;
            orig.set(node, node.nodeValue);
        }
        const o = orig.get(node);
        if (!isUSD()) { setNode(node, o); return; }
        if (RE_ONLY_NUM.test(o) && curAfter(node)) { setNode(node, convRange(o)); return; }
        if (RE_ONLY_CUR.test(o)) {
            const prev = node.previousSibling;
            if (prev && prev.nodeType === 1 && RE_ONLY_NUM.test(prev.textContent)) { setNode(node, " $"); return; }
        }
        const c = convText(o);
        setNode(node, c);
    }
    function walk(root) {
        if (root.nodeType === 3) { handle(root); return; }
        if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const list = [];
        while (w.nextNode()) list.push(w.currentNode);
        list.forEach(handle);
    }
    function applyAll() { if (document.body) walk(document.body); }

    // نتابع أي محتوى جديد (المودالات، نتائج خطتي...)
    let busy = false;
    const mo = new MutationObserver((muts) => {
        if (busy) return;
        busy = true;
        muts.forEach(m => {
            if (m.type === "characterData") handle(m.target);
            else m.addedNodes.forEach(walk);
        });
        mo.takeRecords();
        busy = false;
    });

    const btn = document.createElement("button");
    btn.id = "sf-currency-toggle";
    btn.type = "button";
    // رمز الريال السعودي الجديد مرسوم SVG، لأن أغلب خطوط الأجهزة ما فيها الرمز
    const RIYAL = '<svg viewBox="50 6 1124 1256" fill="currentColor" aria-hidden="true"><path d="M750 1119c-20 44-34 92-39 143l425-90c20-45 33-93 38-144zM1136 901c20-44 33-92 38-143l-331 70V693l293-62c20-44 33-93 38-143l-331 70V72c-50 28-95 66-132 111v403l-132 28V6c-51 28-96 66-132 111v525l-296 63c-20 45-34 93-39 144l335-72v171L88 1024c-20 44-33 93-38 143l375-79c31-7 57-25 74-50l69-102c7-10 11-23 11-37V749l132-28v271z"/></svg>';
    const paint = () => {
        btn.innerHTML = isUSD() ? "$" : RIYAL;
        btn.setAttribute("aria-label", isUSD() ? "الأسعار بالدولار — اضغط للريال" : "الأسعار بالريال — اضغط للدولار");
        btn.title = isUSD() ? "USD — دولار" : "SAR — ريال";
    };
    btn.addEventListener("click", () => {
        localStorage.setItem(KEY, isUSD() ? "SAR" : "USD");
        paint();
        busy = true; applyAll(); mo.takeRecords(); busy = false;
    });
    paint();

    const start = () => {
        const slot = document.getElementById("sfThemeSlot");
        if (slot && !btn.isConnected) slot.insertBefore(btn, slot.firstChild);
        if (isUSD()) { busy = true; applyAll(); mo.takeRecords(); busy = false; }
        mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();

// --- 10.6 رابط Burj: الجوال يروح لصفحة التحميل ---
(function() {
    const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
        || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    if (!mobile) return;
    const fix = () => document.querySelectorAll("a[data-burj-link]").forEach(a => { a.href = "https://useburj.com/get"; });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fix); else fix();
})();

// --- 11. زر العودة للأعلى ---
window.addEventListener('scroll', () => {
    const btn = document.getElementById('scrollTopBtn');
    if (btn) btn.style.display = window.scrollY > 300 ? 'flex' : 'none';
}, { passive: true });

// --- 12. نبضة النشاط (User Ping) ---
(function() {
    const user = JSON.parse(localStorage.getItem('safraUser') || 'null');
    if (!user?.email) return;

    const ping = () => fetch('https://sofrh-1.onrender.com/user/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email })
    }).catch(() => {});

    ping(); // فوراً عند التحميل
    setInterval(ping, 120000); // كل دقيقتين
})();


// --- 13. النافبار يصير غامق بعد التمرير ---
(function() {
    const nav = document.getElementById("sfNav");
    if (!nav) return;
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
})();

// --- 14. أنيميشن الهيرو (طيارات / بخار وبهارات / ألعاب نارية وفوانيس) ---
(function () {
  /* ---------- hero fx ---------- */
  var SHAPES = {
    jet: ["0 0 24 24", 1.0, '<g transform="rotate(-90 12 12)"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></g>'],
    liner: ["0 0 64 24", 2.6, '<path d="M2 13 C2 10 6 8.5 11 8.5 L48 8.5 L56 1.5 L61 1.5 L57 9 L62 10.5 L62 13.5 L11 15.5 C6 15.5 2 15 2 13 Z"/><path d="M24 12.5 L39 22 L44 22 L35 12.5 Z"/><path d="M52 10 L58 6 L60 6 L56 11 Z" opacity=".6"/><g style="fill:var(--plane-win)"><circle cx="16" cy="11.2" r=".9"/><circle cx="19" cy="11.2" r=".9"/><circle cx="22" cy="11.2" r=".9"/><circle cx="25" cy="11.2" r=".9"/><circle cx="28" cy="11.2" r=".9"/><circle cx="31" cy="11.2" r=".9"/><circle cx="34" cy="11.2" r=".9"/><circle cx="37" cy="11.2" r=".9"/><circle cx="40" cy="11.2" r=".9"/></g>'],
    prop: ["0 0 48 24", 1.9, '<path d="M6 12 C6 9.5 9 8.5 13 8.5 L36 9.5 L42 3 L46 3 L43 10.5 L46 12 L46 14 L13 15.5 C9 15.5 6 14.5 6 12 Z"/><path d="M17 12 L13 21 L17 21 L24 12 Z"/><path d="M15 9 L19 5 L25 5 L24 9 Z" style="fill:var(--plane-win)"/><rect x="4" y="11" width="3" height="2" rx="1"/><ellipse class="sf-propel" cx="4" cy="12" rx="1.2" ry="7" opacity=".7"/>'],
    paper: ["0 0 48 28", 1.7, '<path d="M2 14 L46 2 L32 26 L24 18 Z"/><path d="M2 14 L46 2 L24 18 Z" style="fill:var(--plane-win)" opacity=".55"/><path d="M24 18 L26 25 L32 26 Z" opacity=".75"/>']
  };
  var FLEET = [["90px", 30, 46, 10, 280, 1, "liner"], ["170px", 26, 40, 30, 220, .95, "jet"], ["250px", 20, 70, 48, 120, .85, "prop"], ["60px", 18, 58, 20, 60, .8, "paper"], ["320px", 16, 84, 64, 160, .7, "jet"]];
  var SPICES = {
    card: '<g transform="rotate(-35 20 20)"><ellipse class="f" cx="20" cy="20" rx="8" ry="15"/><path class="d" d="M20 6 C 17 14 17 26 20 34" stroke-width="1.3"/><path class="d" d="M20 5 L20 2" stroke-width="1.8" stroke-linecap="round"/></g>',
    cin: '<g transform="rotate(25 20 20)"><rect class="f" x="6" y="14" width="28" height="12" rx="5"/><path class="d" d="M10 14 v12 M15 14 v12" stroke-width="1" opacity=".45"/><circle class="f" cx="31" cy="20" r="5.5"/><path class="d" d="M31 20 m-2.5 0 a2.5 2.5 0 1 1 2.5 2.5" stroke-width="1.3"/></g>',
    bay: '<g transform="rotate(-20 20 20)"><path class="f" d="M20 3 C 31 12 31 28 20 37 C 9 28 9 12 20 3 Z"/><path class="d" d="M20 6 V36 M20 14 L26 10 M20 20 L27 16 M20 26 L26 23 M20 14 L14 10 M20 20 L13 16 M20 26 L14 23" stroke-width="1.1" opacity=".6"/></g>',
    star: (function () { var s = ""; for (var k = 0; k < 8; k++) s += '<ellipse class="f" cx="20" cy="10" rx="4.2" ry="9" transform="rotate(' + (k * 45) + ' 20 20)"/>'; return s + '<circle class="dd" cx="20" cy="20" r="4"/>'; })(),
    chili: '<path class="f" d="M12 9 C 10 20 18 31 33 34 C 27 27 22 18 20 9 C 18 6 14 6 12 9 Z"/><path class="f" d="M15 8 C 15 5 17 3 20 3" style="fill:none;stroke:var(--plane)" stroke-width="2.6" stroke-linecap="round"/><path class="d" d="M15 14 C 16 20 20 25 25 28" stroke-width="1.6" stroke-linecap="round"/>'
  };
  var STARS = [[80,60,1.4,0],[210,140,1,1],[340,40,1.6,2],[460,190,1,.5],[590,90,1.3,1.5],[720,30,1,2.2],[860,120,1.5,.8],[990,60,1,1.8],[1120,170,1.4,.3],[1250,50,1.1,2.6],[1380,130,1.5,1.2],[150,260,1,2],[520,300,1.2,.9],[1300,280,1,1.4],[930,240,1.2,2.4]];

  function starsSvg() {
    var c = STARS.map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#fff" style="animation-delay:-' + s[3] + 's"/>'; }).join("");
    return '<svg class="sf-stars" viewBox="0 0 1440 500" preserveAspectRatio="xMidYMin slice" aria-hidden="true">' + c + "</svg>";
  }
  function planes() {
    return FLEET.map(function (p, i) {
      var sh = SHAPES[p[6]], h = p[1], w = Math.round(h * sh[1]);
      var led = p[6] === "paper" ? "" : '<span class="led" style="left:' + (w / 2 - 2) + "px;top:" + (h / 2 - 2) + 'px"></span>';
      return '<div class="sf-plane' + (i > 2 ? ' sf-m-hide' : '') + '" style="top:' + p[0] + ";animation-duration:" + p[2] + "s;animation-delay:-" + p[3] + "s;opacity:" + p[5] + '"><div class="in"><svg width="' + w + '" height="' + h + '" viewBox="' + sh[0] + '" aria-hidden="true">' + sh[2] + "</svg>" + led + '<div class="trail" style="width:' + p[4] + 'px"></div></div></div>';
    }).join("");
  }
  function recipesFx() {
    var steam = [[10, 6, 0], [16, 7.5, 3], [23, 6.5, 1.5]].map(function (s) {
      return '<div class="sf-steam" style="left:' + s[0] + "%;animation-duration:" + s[1] + "s;animation-delay:-" + s[2] + 's"><svg viewBox="0 0 60 200" width="60" height="200" aria-hidden="true"><path d="M30 200 C 10 160 50 130 30 95 C 12 62 48 38 30 0" fill="none" stroke-width="14" stroke-linecap="round"/></svg></div>';
    }).join("");
    var seq = ["card", "cin", "bay", "star", "chili", "bay"];
    var sp = [[6, 40, 18, 0], [16, 32, 22, 8], [32, 44, 19, 3], [58, 34, 23, 12], [72, 42, 20, 6], [90, 34, 21, 15]].map(function (s, i) {
      return '<div class="sf-spice' + (i > 3 ? ' sf-m-hide' : '') + '" style="left:' + s[0] + "%;width:" + s[1] + "px;height:" + s[1] + "px;animation-duration:" + s[2] + "s;animation-delay:-" + s[3] + 's"><svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true">' + SPICES[seq[i]] + "</svg></div>";
    }).join("");
    return steam + sp;
  }
  function eventsFx() {
    function burst(c) {
      var r = "";
      for (var a = 0; a < 16; a++) {
        var t = a * 0.3927;
        r += '<line x1="85" y1="85" x2="' + (85 + 70 * Math.cos(t)).toFixed(1) + '" y2="' + (85 + 70 * Math.sin(t)).toFixed(1) + '" style="stroke:' + c + '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="2 9"/>';
      }
      return '<svg viewBox="0 0 170 170" width="100%" height="100%" aria-hidden="true">' + r + "</svg>";
    }
    var b = [[10, 90, 4.5, 0, "a"], [24, 170, 5, 2.2, "b"], [70, 70, 4.2, 1.1, "a"], [84, 150, 5.4, 3.3, "b"], [48, 40, 4.8, 3.9, "a"]].map(function (s) {
      return '<div class="sf-burst" style="left:' + s[0] + "%;top:" + s[1] + "px;animation-duration:" + s[2] + "s;animation-delay:-" + s[3] + 's">' + burst("var(--fx-" + s[4] + ")") + "</div>";
    }).join("");
    var l = [[6, 14, 0], [17, 18, 6], [29, 15, 10], [63, 17, 3], [77, 13, 8], [90, 16, 12]].map(function (s, i) {
      return '<span class="sf-lantern' + (i > 3 ? ' sf-m-hide' : '') + '" style="left:' + s[0] + "%;animation-duration:" + s[1] + "s;animation-delay:-" + s[2] + 's"></span>';
    }).join("");
    return b + l;
  }
  function setupHeroFx() {
    document.querySelectorAll(".sf-hero").forEach(function (hero) {
      if (hero.querySelector(".sf-fx")) return;
      var kind = hero.getAttribute("data-anim");
      var fx = document.createElement("div");
      fx.className = "sf-fx";
      fx.setAttribute("aria-hidden", "true");
      fx.innerHTML = starsSvg() + (kind === "planes" ? planes() : kind === "recipes" ? recipesFx() : kind === "events" ? eventsFx() : "");
      hero.insertBefore(fx, hero.querySelector(".sf-hero-c"));
    });
  }

  setupHeroFx();
})();

// --- 15. صورة شفافة بالخلفية لما تختار وصفة / فعالية / مدينة ---
document.addEventListener("click", function (e) {
    const el = e.target.closest && e.target.closest(".recipes-item, .event-item, .cite");
    if (!el || (e.target.closest && e.target.closest(".save-btn"))) return;
    const src = el.getAttribute("data-img") || (el.querySelector("img") && el.querySelector("img").getAttribute("src"));
    if (!src) return;
    let g = document.getElementById("sf-ghost");
    if (!g) { g = document.createElement("div"); g.id = "sf-ghost"; g.setAttribute("aria-hidden", "true"); document.body.prepend(g); }
    g.innerHTML = '<img alt="" src="' + src.replace(/"/g, "&quot;") + '">';
}, true);

// --- 16. أكورديون الرئيسية ---
document.querySelectorAll(".sf-acc").forEach(function (acc) {
    acc.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
            const open = b.getAttribute("aria-expanded") === "true";
            acc.querySelectorAll("button").forEach(function (o) {
                o.setAttribute("aria-expanded", "false");
                o.querySelector(".pl").textContent = "+";
                const body = document.getElementById(o.getAttribute("aria-controls"));
                if (body) body.hidden = true;
            });
            if (!open) {
                b.setAttribute("aria-expanded", "true");
                b.querySelector(".pl").textContent = "−";
                const body = document.getElementById(b.getAttribute("aria-controls"));
                if (body) body.hidden = false;
            }
        });
    });
});

// --- 16-ب. فهرس المدن للبحث: ينقرأ من صفحات الدول نفسها، فأي مدينة تنضاف تطلع لحالها ---
window.sfCities = (function () {
    const KEY = "sfr_cities_v1", FRESH = 12 * 3600e3;   // يتحدث كل 12 ساعة، أو إذا انفتحت دولة جديدة
    const plain = (s) => { const t = document.createElement("textarea"); t.innerHTML = s; return t.value.trim(); };
    // توحيد الكتابة: همزات، تاء مربوطة، تشكيل، وحروف مثل é
    const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064B-\u065F\u0640]/g, "")
        .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و")
        .replace(/[^a-z0-9\u0600-\u06FF]+/g, " ").trim();
    const words = (s) => norm(s).split(" ").filter(Boolean).map((w) => w.length > 4 && w.startsWith("ال") ? w.slice(2) : w);
    let list = [], job = null;

    function read(html, c) {
        return html.split('<div class="cite"').slice(1).map((part) => {
            const name = (part.match(/data-name="([^"]*)"/) || [])[1], ref = (part.match(/saveItem\(\s*'city'\s*,\s*'([^']+)'/) || [])[1];
            if (!name || !ref) return null;
            const full = plain(name);
            return { ref, name: full.split(/\s+[–-]\s+/)[0].trim(), full, img: plain((part.match(/data-img="([^"]*)"/) || [])[1] || ""), id: c.id, path: c.path, country: c.name };
        }).filter(Boolean);
    }
    const ready = (rows) => { list = rows.map((x) => ({ ...x, w: words(x.full) })); return list; };

    // countries = [{ id, path, name }] الدول المفتوحة بس، وonMore تشتغل كل ما وصلت دفعة
    function load(countries, onMore) {
        if (job) return job;
        const sig = countries.map((c) => c.id).sort().join();
        try {
            const old = JSON.parse(localStorage.getItem(KEY) || "null");
            if (old && old.sig === sig && Date.now() - old.at < FRESH) return (job = Promise.resolve(ready(old.rows)));
        } catch (_) {}
        const queue = [...countries], rows = [];
        let bad = 0, n = 0;
        const worker = async () => {
            for (let c; (c = queue.shift());) {
                try {
                    const r = await fetch(c.path);
                    if (!r.ok) throw new Error();
                    rows.push(...read(await r.text(), c));
                } catch (_) { bad++; }
                if (++n % 12 === 0) { ready(rows); if (onMore) onMore(); }
            }
        };
        job = Promise.all(Array.from({ length: 10 }, worker)).then(() => {
            if (bad) job = null;   // ناقص؟ نجرب مرة ثانية مع البحث الجاي
            else try { localStorage.setItem(KEY, JSON.stringify({ sig, at: Date.now(), rows })); } catch (_) {}
            return ready(rows);
        });
        return job;
    }
    // كل كلمة مكتوبة لازم تكون بداية كلمة باسم المدينة (أو داخلها لو 3 حروف وأكثر)
    function find(text) {
        const q = words(text);
        if (norm(text).length < 2) return [];
        const rank = (c) => q.every((w) => c.w.some((x) => x.startsWith(w))) ? (c.w[0].startsWith(q[0]) ? 0 : 1)
            : q.every((w) => w.length > 2 && c.w.some((x) => x.includes(w))) ? 2 : -1;
        return list.map((c) => [rank(c), c]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
    }
    return { load, find, words, all: () => list };
})();

// --- 17. بحث الرئيسية يودي لصفحة الدول، والدول تقرأ ?q= ---
(function () {
    const f = document.getElementById("sfHomeSearch");
    if (f) f.addEventListener("submit", function (e) {
        e.preventDefault();
        const q = (f.querySelector("input").value || "").trim();
        window.location.href = "/countries" + (q ? "?q=" + encodeURIComponent(q) : "");
    });
    const q = new URLSearchParams(location.search).get("q");
    const inp = document.getElementById("searchInput");
    if (q && inp) {
        inp.value = q;
        setTimeout(function () {
            inp.dispatchEvent(new Event("input", { bubbles: true }));
            inp.dispatchEvent(new Event("keyup", { bubbles: true }));
        }, 0);
    }
})();

function setPassName(name) {
    const n = (name || "").trim() || "مسافرنا";
    document.querySelectorAll(".sf-pass-name").forEach(function (el) { el.textContent = n; });
}

// --- 18. شاشة التحميل عند دخول الموقع ---
(function () {
    if (!document.body || document.getElementById("loadingScreen")) return;
    try {
        if (sessionStorage.getItem("sfSplash")) return;
        sessionStorage.setItem("sfSplash", "1");
    } catch (e) { return; }
    const routes = ["IST", "CDG", "NRT", "KUL", "CAI", "MLE", "ICN", "LIS"];
    const to = routes[Math.floor(Math.random() * routes.length)];
    const s = document.createElement("div");
    s.className = "sf-splash";
    s.setAttribute("role", "status");
    s.setAttribute("aria-live", "polite");
    s.innerHTML =
        '<div class="sf-splash-orbit" aria-hidden="true">' +
            '<div class="sf-splash-spin"><span class="sf-splash-arc"></span>' +
            '<svg class="sf-splash-plane" viewBox="0 0 24 24" fill="currentColor"><g transform="rotate(90 12 12)"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></g></svg></div>' +
            '<img src="https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_600/logo-img.PNG" alt="">' +
        '</div>' +
        '<p class="sf-splash-msg">جاري تجهيز رحلتك...</p>' +
        '<div class="sf-load-bar" aria-hidden="true"><span></span></div>' +
        '<p class="sf-splash-route" aria-hidden="true">RUH → ' + to + '</p>' +
        '<p class="sf-splash-tag">سافر بالعين… وتذوق بالبيت</p>' +
        '<p class="sf-load-foot" aria-hidden="true">SOFRAH · TRAVEL &amp; TASTE</p>';
    document.body.appendChild(s);
    const start = Date.now();
    let done = false;
    function hide() {
        if (done) return;
        done = true;
        const wait = Math.max(0, 1800 - (Date.now() - start));
        setTimeout(function () {
            s.classList.add("is-out");
            setTimeout(function () { s.remove(); }, 600);
        }, wait);
    }
    if (document.readyState === "complete") hide();
    else window.addEventListener("load", hide);
    setTimeout(hide, 6000);
    s.addEventListener("click", hide);
})();

// --- 18-ب. صور الكروت: مصغرة بالكرت، والكبيرة لما ينفتح ---
window.sfThumb = (url, w) => {
    const u = String(url || "");
    // صور الموقع نفسه لها نسخة مصغرة جاهزة في /img/thumb/
    if (w <= 600 && /^\/img\/(?!thumb\/)/.test(u)) return u.replace("/img/", "/img/thumb/") + ".webp";
    return u.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?:[a-z]+_[^/]*\/)*/, `$1f_webp,q_auto,c_limit,w_${w}/`);
};
// لو المصغرة ناقصة نرجع للصورة الأصلية
window.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.hasAttribute("srcset")) return img.removeAttribute("srcset");
    const src = img.getAttribute("src") || "";
    if (src.startsWith("/img/thumb/")) img.src = src.replace("/img/thumb/", "/img/").replace(/\.webp$/, "");
}, true);
// تحميل مسبق: الكروت الجاية تتحمل قبل ما يوصلها الزائر، وصور الدول تنحفظ من أول دخول
window.addEventListener("load", () => {
    if (navigator.connection && navigator.connection.saveData) return;
    if ("IntersectionObserver" in window) {
        const ahead = new IntersectionObserver((es) => es.forEach((x) => {
            if (!x.isIntersecting) return;
            x.target.loading = "eager";
            ahead.unobserve(x.target);
        }), { rootMargin: "3000px 0px" });
        document.querySelectorAll('img[loading="lazy"]').forEach((i) => ahead.observe(i));
    }
    const KEY = "sfr_warm_v1", at = location.pathname;
    try { if (at === "/countries" || Date.now() - localStorage.getItem(KEY) < 864e5) return; } catch (_) { return; }
    setTimeout(async () => {
        try {
            const res = await fetch("/countries");
            if (!res.ok) return;
            const urls = [...(await res.text()).matchAll(/\ssrcset="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
            const next = () => {
                const u = urls.shift();
                if (!u) return;
                const im = new Image();
                im.fetchPriority = "low";
                im.onload = im.onerror = next;
                im.src = u;
            };
            for (let i = 0; i < 4; i++) next();
            localStorage.setItem(KEY, Date.now());
        } catch (_) {}
    }, 2000);
});
// تطلع المصغرة فورًا (محملة أصلًا) وتتبدل بالكبيرة أول ما تجهز
window.sfFullImg = (img, small, url) => {
    if (!img) return;
    const big = sfThumb(url, 1200);
    img.dataset.want = big;
    img.src = small || big;
    if (!small || !big) return;
    const pre = new Image();
    pre.onload = () => { if (img.dataset.want === big) img.src = big; };
    pre.src = big;
};

// --- 19. تطبيق تعديلات لوحة التحكم على الكروت ---
(function () {
    const KEY = "sfr_card_overrides_v1";
    const setData = (el, k, v) => { if (el && v != null && v !== "") el.setAttribute("data-" + k, v); };
    const setImg = (img, v) => { if (img && v) { img.removeAttribute("srcset"); img.src = v; } };
    const setText = (el, v) => { if (el && v) el.textContent = v; };
    const shortName = (v) => (v || "").split("–")[0].trim();

    function apply(o) {
        if (!o || typeof o !== "object") return;
        Object.entries(o.event || {}).forEach(([id, f]) => {
            const card = document.getElementById(id);
            const btn = card && card.querySelector(".event-item");
            if (!btn) return;
            setData(btn, "title", f.name); setData(btn, "img", f.img); setData(btn, "desc", f.desc);
            setData(btn, "date", f.date); setData(btn, "location", f.location); setData(btn, "duration", f.duration);
            setData(btn, "weather", f.weather); setData(btn, "airport", f.airport); setData(btn, "activities", f.activities);
            setData(btn, "hotel-price", f.hotelPrice); setData(btn, "total", f.total);
            setImg(btn.querySelector(".event-head img"), f.img && sfThumb(f.img, 320));
            setText(btn.querySelector(".event-name"), f.name);
            const tags = btn.querySelectorAll(".event-tag");
            if (f.date && tags[1]) tags[1].textContent = f.date;
        });
        Object.entries(o.recipe || {}).forEach(([id, f]) => {
            const card = document.getElementById(id);
            const btn = card && card.querySelector(".recipes-item");
            if (!btn) return;
            setData(btn, "title", f.name); setData(btn, "img", f.img); setData(btn, "ingredients", f.ingredients);
            setData(btn, "spices", f.spices); setData(btn, "sauces", f.sauces); setData(btn, "steps", f.steps);
            if (f.country) card.setAttribute("data-country", f.country);
            setImg(btn.querySelector(".recipes-head img"), f.img && sfThumb(f.img, 480));
            setText(btn.querySelector(".recipes-head span"), f.name);
        });
        const cites = document.querySelectorAll(".cite");
        if (cites.length && o.city) {
            const page = (location.pathname.split("/").pop() || "").replace(".html", "");
            cites.forEach(cite => {
                const name = (cite.dataset.name || "").replace(/\s+/g, "_");
                const f = o.city[`${page}__${name}`] || Object.entries(o.city).find(([k]) => k.endsWith(`__${name}`))?.[1];
                if (!f) return;
                setData(cite, "name", f.name); setData(cite, "img", f.img); setData(cite, "desc", f.desc);
                setData(cite, "historic", f.historic); setData(cite, "restaurants", f.restaurants);
                setData(cite, "cafes", f.cafes); setData(cite, "events", f.events);
                setImg(cite.querySelector(".cite-img"), f.img && sfThumb(f.img, 600));
                setText(cite.querySelector(".name"), f.name);
            });
        }
        const cards = document.querySelectorAll(".country-card");
        if (cards.length && o.country) {
            cards.forEach(card => {
                const m = (card.getAttribute("onclick") || "").match(/\/([^/'"?#]+?)(?:\.html)?['"?#]/);
                const f = m && o.country[m[1]];
                if (!f) return;
                setImg(card.querySelector("img"), f.img && sfThumb(f.img, 600));
                setText(card.querySelector(".card-content-mag h1"), shortName(f.name));
                if (f.link) card.setAttribute("onclick", `window.location.href='${f.link.replace(/'/g, "")}'`);
            });
        }
    }

    function run() {
        if (!document.querySelector(".event-item, .recipes-item, .cite, .country-card")) return;
        try { apply(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) {}
        fetch("https://sofrh-1.onrender.com/card-overrides")
            .then(r => (r.ok ? r.json() : null))
            .then(d => {
                if (!d) return;
                try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
                apply(d);
            })
            .catch(() => {});
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
    else run();
})();

// ======================================
// زر "اكتشف الدولة" داخل كرت الوصفة والفعالية: ياخذ اسم الدولة ويطلع رابط صفحتها
// ======================================
(function () {
    const ALIAS = { kyrgyzstan: ['قرغيزستان'], bosnia: ['البوسنة والهرسك'], belarus: ['بيلاروس'], antiguabarbuda: ['أنتيغوا وبربودا'], stvincentgrenadines: ['سانت فنسنت والغرينادين'], micronesia: ['ميكرونيسيا'], malawi: ['ملاوي'], democraticrepubliccongo: ['جمهورية الكونغو الديمقراطية'], saotomeprincipe: ['ساو تومي وبرينسيبي'], eritrea: ['إريتريا'], uk: ['المملكة المتحدة'], usa: ['الولايات المتحدة'], bahamas: ['جزر البهاما'], centralafricanrepublic: ['جمهورية أفريقيا الوسطى'], vaticancity: ['روما قرب الفاتيكان'] };
    const norm = s => String(s || '').replace(/[^\u0600-\u06FF\s]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
    let mapP = null;
    function loadMap() {
        if (!mapP) mapP = fetch('/plan/plan.js').then(r => r.text()).then(t => {
            const m = t.match(/const\s+countries\s*=\s*(\[[\s\S]*?\]);/);
            const map = {};
            (m ? JSON.parse(m[1]) : []).forEach(c => {
                const id = c.id === 'morocco' ? 'moroco' : c.id;
                const url = `/countries/${String(c.continent).replace(/_/g, '-')}/${id}`;
                [c.nameAr, ...(ALIAS[c.id] || [])].forEach(n => { map[norm(n)] = { url, name: c.nameAr }; });
            });
            return map;
        }).catch(() => { mapP = null; return {}; });
        return mapP;
    }
    window.sfCountryGo = async function (el, countryText) {
        if (!el) return;
        el.hidden = true;
        el.dataset.country = countryText || '';
        const hit = (await loadMap())[norm(countryText)];
        if (!hit || el.dataset.country !== (countryText || '')) return;
        const name = /–/.test(countryText) ? hit.name : countryText.replace(/[^\u0600-\u06FF\s]/g, '').trim();
        el.href = hit.url;
        el.textContent = 'اكتشف ' + name;
        el.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>');
        el.hidden = false;
    };
})();
