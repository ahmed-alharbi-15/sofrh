// سفرة — الرئيسية
// الصور اللي يغيّرها الأدمن من «صور الموقع» تنطبق على صور أقسام الرئيسية.
(function () {
    const API_BASE = "https://sofrh-1.onrender.com";
    const CACHE_K = "sfr_siteimages_v1";

    function apply(images) {
        if (!images) return;
        document.querySelectorAll("img[data-key]").forEach(function (img) {
            const url = images[img.dataset.key];
            if (url) img.src = url;
        });
    }

    try { apply(JSON.parse(localStorage.getItem(CACHE_K) || "null")); } catch (_) {}

    fetch(API_BASE + "/site-images")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (images) {
            if (!images) return;
            try { localStorage.setItem(CACHE_K, JSON.stringify(images)); } catch (_) {}
            apply(images);
        })
        .catch(function () {});
})();


// ===== نسخ كود Burj في الخاتمة =====
(function () {
    var btn = document.getElementById('burjCopy');
    var code = document.getElementById('burjCode');
    if (!btn || !code) return;
    btn.addEventListener('click', function () {
        var done = function () {
            btn.textContent = 'تم النسخ ✓';
            btn.classList.add('copied');
            setTimeout(function () { btn.textContent = 'نسخ'; btn.classList.remove('copied'); }, 2000);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(code.textContent.trim()).then(done, done);
        else done();
    });
})();

// ===== فرشة الألوان على عناوين الرئيسية =====
// المؤشر يلوّن الجزء اللي يمر عليه بس بالبرتقالي (حتى نص حرف)، يبقى شوي وبعدها يتلاشى
document.addEventListener("DOMContentLoaded", () => {
    const SIZE = 30;      // نص عرض الفرشة بالبكسل
    const HOLD = 1000;    // كم يبقى اللون (ملي ثانية)
    const FADE = 1000;    // كم ياخذ لين يتلاشى
    const MAX = 140;      // أقصى عدد لمسات بنفس الوقت

    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.querySelectorAll(".sf-intro h2, .sf-feat-txt h2, .sf-sec-head .sf-h2").forEach((title) => {
        const text = title.innerHTML;
        let paint = null, dabs = [], last = null, raf = 0;

        function draw(now) {
            dabs = dabs.filter((d) => now - d.t < HOLD + FADE);
            if (!dabs.length) {
                paint.remove();
                paint = null;
                raf = 0;
                return;
            }
            paint.style.backgroundImage = dabs.map((d) => {
                const left = 1 - Math.max(0, now - d.t - HOLD) / FADE;
                const a = (left * left * (3 - 2 * left)).toFixed(3);
                return `radial-gradient(circle closest-side,rgba(242,133,0,${a}) 45%,rgba(242,133,0,0))`;
            }).join(",");
            paint.style.backgroundPosition = dabs.map((d) => `${d.x - SIZE}px ${d.y - SIZE}px`).join(",");
            raf = requestAnimationFrame(draw);
        }

        function dab(x, y, t) {
            const near = dabs.find((d) => Math.hypot(d.x - x, d.y - y) < SIZE / 3);
            if (near) near.t = t;
            else {
                dabs.push({ x: Math.round(x), y: Math.round(y), t });
                if (dabs.length > MAX) dabs.shift();
            }
        }

        title.addEventListener("pointermove", (e) => {
            if (e.pointerType === "touch") return;
            // لو home.css القديم لسه بالمتصفح (وقت الرفع مثلا) ما نشغل الفرشة عشان ما يتكرر الكلام
            if (!paint && getComputedStyle(title).position !== "relative") return;
            if (!paint) {   // نسخة برتقالية مطابقة فوق الكلام، ما ينكشف منها إلا اللي مرت عليه الفرشة
                paint = document.createElement("span");
                paint.className = "sf-brush";
                paint.setAttribute("aria-hidden", "true");
                paint.innerHTML = text;
                paint.style.backgroundSize = `${SIZE * 2}px ${SIZE * 2}px`;
                title.appendChild(paint);
            }
            const box = title.getBoundingClientRect();
            const x = e.clientX - box.left, y = e.clientY - box.top, now = performance.now();
            // نوصل بين آخر نقطة والحالية عشان الخط ما يتقطع لو الماوس سريع
            const from = last || { x, y };
            const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (SIZE / 2.5)));
            for (let i = 1; i <= steps; i++) dab(from.x + (x - from.x) * i / steps, from.y + (y - from.y) * i / steps, now);
            last = { x, y };
            if (!raf) raf = requestAnimationFrame(draw);
        });
        title.addEventListener("pointerleave", () => { last = null; });
    });
});
