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

    document.querySelectorAll(".sf-intro h2, .sf-feat-txt h2, .sf-sec-head .sf-h2, .sf-ai-txt h2").forEach((title) => {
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


// ===== أدوات مشتركة للرئيسية: الدول «قريباً» ما تطلع بالبحث ولا بالصور المتغيرة =====
const sfHome = (function () {
    // نسخة احتياطية من الدول المقفلة، تُستخدم بس لو السيرفر ما رد. المصدر الأساسي /countries/status (لوحة التحكم)
    const LOCKED = "taiwan belize puertorico cookislands frenchpolynesia oman nepal cambodia laos armenia kazakhstan iran pakistan bangladesh bhutan myanmar brunei mongolia uzbekistan kyrgyzstan tajikistan turkmenistan timorleste afghanistan iraq syria palestine czechrepublic hungary poland croatia finland ireland ukraine serbia luxembourg monaco andorra liechtenstein malta cyprus slovenia slovakia romania bulgaria montenegro bosnia belarus latvia lithuania estonia kosovo sanmarino vaticancity costarica panama cuba dominican guatemala honduras nicaragua trinidad barbados haiti antiguabarbuda dominica grenada stkittsnevis stlucia stvincentgrenadines bolivia paraguay guyana lebanon jordan greece suriname venezuela nauru micronesia marshallislands palau tonga samoa tuvalu chile kiribati northkorea malawi gambia mauritania democraticrepubliccongo somalia mali saotomeprincipe mozambique zimbabwe zambia cameroon namibia ethiopia ivorycoast benin togo angola guinea chad eritrea niger southsudan sudan burundi equatorialguinea eswatini guineabissau lesotho sierraleone".split(" ");
    const CACHE_K = "sfr_cstatus_v1";   // نفس كاش صفحات الدول والوصفات والفعاليات
    let map = null, asked = null;
    try { map = JSON.parse(localStorage.getItem(CACHE_K) || "null"); } catch (_) {}
    const isOpen = (id) => map ? (map[id]?.status || "active") === "active" : !LOCKED.includes(id);
    const refresh = () => asked || (asked = fetch("https://sofrh-1.onrender.com/countries/status")
        .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
        .then((list) => {
            if (!Array.isArray(list) || !list.length) return;
            map = {};
            list.forEach((i) => { map[i.id] = i; });
            try { localStorage.setItem(CACHE_K, JSON.stringify(map)); } catch (_) {}
        })
        .catch(() => { asked = null; }));
    // أي رابط كلاودنري → نفس الصورة بمقاس خفيف
    const pic = (src, size) => (src.startsWith("http") ? src : "https://res.cloudinary.com/dqe6mmkzz/image/upload/" + src)
        .replace(/\/image\/upload\/(?:[a-z]+_[^/]*\/)?/, "/image/upload/f_webp,q_auto," + size + "/");
    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
    const open = (type, ref) => {
        if (window.sfAiPlan) sfAiPlan.openDetail(type, ref);
        else location.href = type === "recipe" ? "/recipes?recipe=" + encodeURIComponent(ref) : "/events?event=" + encodeURIComponent(ref);
    };
    return { isOpen, refresh, pic, esc, open };
})();

// ===== البحث الذكي: دول ومدن ووصفات وفعاليات وأنت تكتب =====
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("sfHomeSearch");
    const input = document.getElementById("sfHomeQ");
    const box = document.getElementById("sfFindBox");
    if (!form || !input || !box) return;
    const { esc, pic } = sfHome;

    const norm = (s) => String(s || "").toLowerCase().replace(/[\u064B-\u065F\u0640]/g, "").replace(/[أإآٱ]/g, "ا")
        .replace(/ة/g, "ه").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/[^a-z0-9\u0600-\u06FF]+/g, " ").trim();
    const bare = (w) => w.length > 4 && w.startsWith("ال") ? w.slice(2) : w;   // «الكبسة» و«كبسة» وحدة
    const words = (s) => norm(s).split(" ").filter(Boolean).map(bare);
    const text = (s) => { const t = document.createElement("textarea"); t.innerHTML = s; return t.value; };
    const ALIAS = { "الكونغو": "congo" };

    let data = null, loading = null, failed = false, items = [], on = -1;

    const page = (path) => fetch(path).then((r) => { if (!r.ok) throw new Error(); return r.text(); });
    function load() {
        if (loading) return loading;
        failed = false;
        data = { country: [], city: [], recipe: [], event: [] };
        const ids = {};
        const add = (type, ref, title, img, countryName, main) => {
            const name = text(title).split(/\s+[–-]\s+/)[0].trim();
            data[type].push({ type, ref, name, img, main, country: countryName, id: ids[norm(countryName)] || ALIAS[norm(countryName)] || "", w: words(text(title)), cw: words(countryName) });
        };
        const done = () => { if (document.activeElement === input) render(); };
        loading = page("/countries").then((t) => {
            for (const m of t.matchAll(/<div class="country-card"[^>]*?onclick="window\.location\.href='(\/countries\/[^']+)'"[\s\S]*?<img src="([^"]+)"[\s\S]*?<h1>([^<]+)<\/h1>/g)) {
                const id = m[1].split("/").pop(), name = m[3].trim();
                ids[norm(name)] = id;
                data.country.push({ type: "country", ref: m[1], id, name, img: m[2], w: [...words(name), id], cw: [] });
            }
            done();
            return Promise.all([
                page("/recipes").then((r) => {
                    for (const m of r.matchAll(/<div class="foods-card"([^>]*)>[\s\S]*?class="recipes-item"\s+data-title="([^"]*)"\s+data-img="([^"]*)"/g)) {
                        const at = (k) => (m[1].match(new RegExp(k + '="([^"]*)"')) || [])[1] || "";
                        add("recipe", at("id"), m[2], m[3], at("data-country"), at("data-region") === "main-foods");
                    }
                    done();
                }),
                page("/events").then((r) => {
                    for (const m of r.matchAll(/<div class="event-card"[^>]*?\sid="([^"]+)"[^>]*>[\s\S]*?class="event-item"[^>]*?data-title="([^"]*)"\s+data-img="([^"]*)"\s+data-country="([^"]*)"/g)) {
                        add("event", m[1], m[2], m[3], m[4].replace(/[^\u0600-\u06FF\s]/g, "").trim(), true);
                    }
                    done();
                }),
            ]);
        }).then(() => { data.ready = true; }).catch(() => { loading = null; failed = true; }).then(done);
        sfHome.refresh().then(done);
        return loading;
    }

    // كل كلمة كتبها لازم تلقى لها كلمة تبدأ فيها (أو تحتويها)؛ الأقرب للاسم أول
    function score(it, q) {
        let s = 0;
        for (const w of q) {
            if (it.w[0] === w) s += 0;
            else if (it.w.some((x) => x.startsWith(w))) s += it.w[0].startsWith(w) ? 1 : 2;
            else if (w.length > 2 && it.w.some((x) => x.includes(w))) s += 4;
            else if (it.cw.some((x) => x.startsWith(w))) s += 6;
            else return -1;
        }
        return s + (it.main === false ? .5 : 0);
    }
    function find(type, q, max) {
        const hits = data[type].map((it) => [score(it, q), it]).filter(([s, it]) => s >= 0 && (type === "country" || sfHome.isOpen(it.id)));
        // لو فيه مدينة بنفس الاسم، ما نخلطها بمدن دولة اسمها قريب (فاس ≠ بوركينا فاسو)
        const named = type === "city" && hits.some(([s]) => s < 6);
        return hits.filter(([s, it]) => !named || s < 6 || q.some((w) => it.cw.includes(w))).sort((a, b) => a[0] - b[0]).slice(0, max).map(([, it]) => it);
    }

    // المدن موزعة على صفحات الدول، فنقرأها بس لما يبدأ يكتب (وتنحفظ عنده للمرة الجاية)
    let cityJob = null, cityDone = !window.sfCities;
    function loadCities() {
        if (cityJob || !window.sfCities || !data.country.length) return;
        const take = () => { data.city = sfCities.all().map((c) => ({ ...c, type: "city", cw: words(c.country) })); };
        const known = localStorage.getItem("sfr_cstatus_v1") ? 0 : new Promise((ok) => setTimeout(ok, 4000));
        cityJob = Promise.race([sfHome.refresh(), known]).then(() => sfCities.load(data.country.filter((c) => sfHome.isOpen(c.id)).map((c) => ({ id: c.id, path: c.ref, name: c.name })), () => {
            const before = items.filter((x) => x.type === "city").length;
            take();
            if (on < 0 && find("city", words(input.value), 4).length !== before && document.activeElement === input) render();
        })).catch(() => {}).then(() => { take(); cityDone = true; if (on < 0 && document.activeElement === input) render(); });
    }

    function row(it, i) {
        const locked = it.type === "country" && !sfHome.isOpen(it.id);
        const sub = it.type === "country" ? (locked ? "قريباً على سفرة" : "دولة") : it.type === "city" ? `مدينة في ${it.country}` : it.country;
        return `<div role="option" id="sfFind${i}" data-i="${i}" aria-selected="false"${locked ? ' aria-disabled="true"' : ""}>
            <span class="th">${locked ? esc(it.name[0]) : `<img src="${esc(it.img.startsWith("/") ? sfThumb(it.img, 96) : pic(it.img, "w_96,h_96,c_fill"))}" alt="" data-l="${esc(it.name[0])}">`}</span>
            <span class="tx"><b>${esc(it.name)}</b><small>${esc(sub)}</small></span></div>`;
    }
    function hide() { box.hidden = true; on = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
    function render() {
        const q = words(input.value);
        if (!q.length || norm(input.value).length < 2) { hide(); return; }
        if (data) loadCities();
        const groups = data ? [["الدول", find("country", q, 3)], ["المدن", find("city", q, 4)], ["الوصفات", find("recipe", q, 4)], ["الفعاليات", find("event", q, 4)]] : [];
        // لو أقرب نتيجة وصفة أو فعالية، قسمها يطلع أول
        const best = (g) => g[1].length ? score(g[1][0], q) : 99;
        groups.sort((a, b) => best(a) - best(b));
        items = groups.flatMap((g) => g[1]);
        let i = 0;
        box.innerHTML = items.length
            ? groups.filter((g) => g[1].length).map(([t, list]) => `<div role="group" aria-label="${t}"><h3>${t}</h3>${list.map((it) => row(it, i++)).join("")}</div>`).join("")
            : `<p class="sf-find-msg">${failed ? "تعذر البحث، تأكد من اتصالك وجرّب مرة ثانية." : data && data.ready && cityDone ? `ما لقينا «${esc(input.value.trim())}». جرّب اسم دولة أو مدينة أو أكلة ثانية.` : "جاري البحث…"}</p>`;
        box.querySelectorAll("img").forEach((im) => im.addEventListener("error", () => { im.parentNode.textContent = im.dataset.l; }));
        box.hidden = false;
        box.scrollTop = 0;
        input.setAttribute("aria-expanded", "true");
        mark(-1);
    }
    function mark(i) {
        on = i;
        box.querySelectorAll("[role=option]").forEach((o, k) => {
            o.classList.toggle("on", k === i);
            o.setAttribute("aria-selected", k === i);
            if (k === i) o.scrollIntoView({ block: "nearest" });
        });
        if (i >= 0) input.setAttribute("aria-activedescendant", "sfFind" + i);
        else input.removeAttribute("aria-activedescendant");
    }
    const usable = (it) => it && (it.type !== "country" || sfHome.isOpen(it.id));
    function go(it) {
        if (!usable(it)) return;
        hide();
        if (it.type === "country") location.href = it.ref;
        else if (it.type === "city") { input.blur(); sfAiPlan.openCity(it.ref, it.path); }
        else { input.blur(); sfHome.open(it.type, it.ref); }
    }

    Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false", "aria-controls": "sfFindBox" }).forEach(([k, v]) => input.setAttribute(k, v));
    box.setAttribute("role", "listbox");
    box.setAttribute("aria-label", "نتائج البحث");
    input.addEventListener("focus", () => { load(); render(); });
    input.addEventListener("input", () => { load(); render(); });
    input.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { if (!box.hidden) { e.preventDefault(); hide(); } return; }
        if (box.hidden || !items.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
        e.preventDefault();
        const n = items.length;
        mark(e.key === "ArrowDown" ? (on + 1) % n : (on <= 0 ? n : on) - 1);
    });
    box.addEventListener("pointermove", (e) => { const o = e.target.closest("[role=option]"); if (o && Number(o.dataset.i) !== on && e.pointerType !== "touch") { on = Number(o.dataset.i); box.querySelectorAll("[role=option]").forEach((x, k) => x.classList.toggle("on", k === on)); } });
    box.addEventListener("mousedown", (e) => e.preventDefault());   // ما يطير التركيز من الخانة
    box.addEventListener("click", (e) => { const o = e.target.closest("[role=option]"); if (o) go(items[Number(o.dataset.i)]); });
    document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".sf-find")) hide(); });
    // إنتر: يفتح المختار، أو أول نتيجة. لو ما فيه نتائج يكمل البحث القديم لصفحة الدول
    document.addEventListener("submit", (e) => {
        if (e.target !== form || box.hidden) return;
        const it = on >= 0 ? items[on] : items.find(usable);
        if (!it) return;
        e.preventDefault();
        e.stopPropagation();
        go(it);
    }, true);
});

// أي زر بالرئيسية عليه وصفة أو فعالية أو مدينة: الكرت يفتح بمكانه
document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sf-ref],[data-sf-city]");
    if (!b) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;   // فتح بتبويب جديد يبقى عادي
    e.preventDefault();
    if (b.dataset.sfRef) sfHome.open(b.dataset.sfType, b.dataset.sfRef);
    else if (window.sfAiPlan) sfAiPlan.openCity(b.dataset.sfCity, b.dataset.sfPath);
});

// ===== الصور والكروت المتغيرة: الدول والوصفات والفعاليات =====
document.addEventListener("DOMContentLoaded", () => {
    const EVERY = 15000;   // كم يبقى كل واحد (ملي ثانية)
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { esc, pic, isOpen } = sfHome;

    // الصورة الأصلية تبقى تحت (عشان صورة الأدمن من «صور الموقع» ما تضيع)، والجديدة تطلع فوقها بالتدريج
    function photo(base, src, size) {
        const old = [...base.parentNode.querySelectorAll(".sf-layer")];
        const drop = () => old.forEach((o) => { o.classList.remove("on"); setTimeout(() => o.remove(), 950); });
        if (!src) { drop(); return Promise.resolve(); }
        const im = new Image();
        im.alt = "";
        im.className = (base.className + " sf-layer").trim();
        im.src = pic(src, size);
        return im.decode().then(() => {
            const last = old.length ? old[old.length - 1] : base;
            last.after(im);
            void im.offsetWidth;
            im.classList.add("on");
            setTimeout(() => old.forEach((o) => o.remove()), 950);
        });
    }
    // يعد بس لما القسم ظاهر والماوس مو فوقه
    function every(el, ms, first, next) {
        if (calm) return () => {};
        let seen = false, over = false, keys = false, left = first;
        new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .3 }).observe(el);
        el.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") over = true; });
        el.addEventListener("pointerleave", () => { over = false; });
        el.addEventListener("focusin", () => { keys = !!el.querySelector(":focus-visible"); });
        el.addEventListener("focusout", () => { keys = false; });
        setInterval(() => {
            if (!seen || over || keys || document.hidden) return;
            left -= 250;
            if (left <= 0) { left = ms; next(); }
        }, 250);
        return () => { left = ms; };
    }

    // [المعرّف، الاسم، الدولة، الصورة، سؤال الشيف، المقادير لشخص واحد]
    const RECIPES = [
        ["kabsa", "الكبسة", "saudi", "كبسة.jpg", "عندي دجاج ورز، وش أطبخ؟", [["أرز", "100 غ"], ["دجاج", "125 غ"], ["بصل", "1 حبة صغيرة"], ["طماطم", "1 حبة صغيرة"], ["ثوم", "2 فص"], ["زيت", "15 مل"]]],
        ["iskender-kebab", "إسكندر كباب", "turkey", "اسكندر-كباب.jpg", "عندي لحم وزبادي، وش أسوي؟", [["لحم مفروم أو شرائح", "300 غ"], ["خبز بيتا أو خبز رقيق", "3 أرغفة"], ["زبدة", "50 غ"], ["زبادي", "200 غ"], ["طماطم", "2 حبة"], ["زيت", "20 مل"]]],
        ["ramen", "رامن", "japan", "رامن.jpg", "أبي شوربة يابانية دافية", [["نودلز رامن", "100 غ"], ["مرق دجاج", "300 مل"], ["دجاج", "100 غ"], ["بيض", "1 حبة"], ["بصل أخضر", "20 غ"], ["ذرة", "30 غ"]]],
        ["tajine", "الطاجين", "moroco", "الطاجين.jpg", "عندي دجاج وخضار، وش أطبخ؟", [["دجاج", "125 غ"], ["بصل", "1 حبة صغيرة"], ["طماطم", "1 حبة صغيرة"], ["جزر", "50 غ"], ["بطاطس", "50 غ"], ["زيتون", "20 غ"]]],
        ["nasi-goreng", "ناسي جورينج", "indonesia", "Nasi_Goreng.jpg", "عندي رز بايت، وش أسوي فيه؟", [["أرز مطبوخ بارد", "200 غ"], ["دجاج", "100 غ"], ["بيض", "2 حبة"], ["بصل", "1 حبة"], ["ثوم", "2 فص"], ["جزر", "40 غ"]]],
        ["butter-chicken", "زبدة الدجاج", "india", "Butter_Chicken.jpg", "أبي دجاج بصوص كريمي", [["دجاج", "150 غ"], ["طماطم", "3 حبة"], ["بصل", "1 حبة"], ["زبدة", "40 غ"], ["كريمة", "80 مل"], ["ثوم", "3 فص"]]],
        ["kushari", "الكشري", "egypt", "الكشري.jpg", "أبي طبخة بدون لحم", [["أرز", "100 غ"], ["عدس", "50 غ"], ["مكرونة صغيرة", "50 غ"], ["حمص مسلوق", "30 غ"], ["بصل", "1 حبة صغيرة"], ["زيت", "15 مل"]]],
        ["tacos", "تاكو", "mexico", "Tacos.jpg", "أبي شي بالدجاج والتورتيلا", [["تورتيلا ذرة", "2 قطعة"], ["دجاج", "125 غ"], ["بصل", "1 حبة صغيرة"], ["كزبرة خضراء", "10 غ"], ["ليمون", "1 حبة"], ["زيت", "10 مل"]]]
    ];
    // [المعرّف، الاسم، الدولة، الصورة، الموسم، التكلفة، الأنشطة]
    const EVENTS = [
        ["sodh", "موسم السودة", "saudi", "v1795266992/Al-Soudah_Season.jpg", "يونيو – سبتمبر", "2000 – 5500 ريال", [["التلفريك", "65 ريال"], ["جبل السودة", "مجاني"], ["سوق عسير الشعبي", "مجاني"], ["مهرجان العسل", "مجاني – 25 ريال"]]],
        ["CappadociaBalloons", "مناطيد كابادوكيا", "turkey", "Cappadocia.jpg", "أبريل – نوفمبر", "1000 – 5000 ريال", [["رحلة منطاد عند الفجر", "600 – 1000 ريال"], ["جولة الأودية الصخرية", "80 – 160 ريال"], ["المدن الجوفية الأثرية", "40 – 80 ريال"], ["ركوب الخيل في الأودية", "120 – 240 ريال"]]],
        ["GizaPyramids", "زيارة الأهرامات", "egypt", "زيارة_الأهرامات.jpg", "طوال العام", "350 – 2000 ريال", [["دخول منطقة الأهرامات", "40 ريال"], ["أبو الهول", "ضمن التذكرة"], ["ركوب الجمال", "40 – 80 ريال"], ["المتحف المصري الكبير", "60 ريال"]]],
        ["HaLongBay", "خليج هالونغ", "vietnam", "v1788074094/Ha_Long_Bay.jpg", "أكتوبر – أبريل", "700 – 4000 ريال", [["رحلة قارب بين الجزر", "300 – 800 ريال"], ["كاياك في الكهوف", "40 – 80 ريال"], ["السباحة في الخليج", "مجاني"], ["صيد السمك الليلي", "40 – 80 ريال"]]],
        ["NorthernLights", "الشفق القطبي", "iceland", "v1788074284/Northern_Lights_Aurora_Borealis.webp", "سبتمبر – مارس", "3000 – 18000 ريال", [["جولة مشاهدة الشفق القطبي", "200 – 400 ريال"], ["المشي على الحمم البركانية", "120 – 240 ريال"], ["ينابيع البلو لاغون الحارة", "200 – 400 ريال"], ["الأنهار الجليدية", "240 – 480 ريال"]]],
        ["VeniceGondola", "جندول فينيسيا", "italy", "gandola.jpg", "طوال العام", "1500 – 10000 ريال", [["ركوب الجندول في القنوات", "320 – 480 ريال"], ["ساحة سان ماركو", "مجاني"], ["جسر ريالتو التاريخي", "مجاني"], ["متحف دوجيس بالاس", "80 ريال"]]],
        ["GlacierExpress", "قطار غلاسير إكسبريس", "switzerland", "v1788074077/Glacier_Express.jpg", "طوال العام", "2200 – 14000 ريال", [["تذكرة قطار غلاسير إكسبريس", "525 – 900 ريال"], ["إطلالات جبل ماترهورن", "مجاني"], ["تزلج في زيرمات", "320 – 750 ريال"], ["تلفريك كلاين ماترهورن", "280 – 400 ريال"]]],
        ["alala", "زيارة العلا", "saudi", "v1795266645/Visit_AlUla.jpg", "أكتوبر – أبريل", "2200 – 8500 ريال", [["مدائن صالح", "95 ريال"], ["جبال الحجر", "مجاني – 45 ريال"], ["جولات صحراوية", "120 – 350 ريال"], ["رحلات ليلية", "95 – 200 ريال"]]]
    ];
    // لكل مربع بـ«اكتشف العالم» وجهاته بعد الأولى: [الرابط، الاسم، الصورة، (الدولة، المعالم)]
    const PLACES = [
        [["/countries/europe/italy", "روما", "roma-logo.jpg", "إيطاليا", "الكولوسيوم · نافورة تريفي · المنتدى الروماني"], ["/countries/europe/uk", "لندن", "v1794957519/London.jpg", "المملكة المتحدة", "المتحف البريطاني · برج لندن · جسر البرج"], ["/countries/africa/egypt", "الأقصر", "الأقصر.jpg", "مصر", "معبد الكرنك · وادي الملوك · معبد حتشبسوت"]],
        [["/countries/europe/switzerland", "سويسرا", "v1788074385/Switzerland_logo.jpg"], ["/countries/asia/india", "الهند", "India.jpg"], ["/countries/north-america/mexico", "المكسيك", "mexico_logo.jpg"]],
        [["/countries/asia/thailand", "تايلاند", "Thailand.jpg"], ["/countries/europe/norway", "النرويج", "v1795085323/norway.jpg"], ["/countries/south-america/brazil", "البرازيل", "Brazil.png"]],
        [["/countries/europe/spain", "إسبانيا", "v1794006911/spain.jpg"], ["/countries/europe/austria", "النمسا", "v1795129995/austria.jpg"], ["/countries/asia/vietnam", "فيتنام", "Vietnam.jpg"]]
    ];

    // كرت الوصفة وكرت الفعالية
    function show(id, type, all, side, fields) {
        const box = document.getElementById(id);
        if (!box) return;
        const base = box.querySelector("img.bg"), link = box.querySelector("[data-sf-ref]");
        const dots = document.createElement("div");
        dots.className = "sf-dots";
        dots.style[side] = "12px";
        dots.innerHTML = all.map((x, i) => `<button type="button" aria-label="${esc(x[1])}" aria-pressed="${i === 0}"></button>`).join("");
        box.appendChild(dots);
        let cur = 0, run = 0;
        async function go(i) {
            if (i === cur) return;
            const x = all[i], id = ++run;
            try { await photo(base, i ? x[3] : "", "w_1200,c_limit"); } catch (_) { return; }   // الصورة ما حملت؟ نبقى على الحالية
            if (id !== run) return;
            cur = i;
            [...dots.children].forEach((d, k) => d.setAttribute("aria-pressed", k === i));
            box.classList.add("sf-swap");
            setTimeout(() => {
                const f = fields(x);
                box.querySelectorAll("[data-s]").forEach((el) => {
                    if (el.dataset.s === "rows") [...el.children].forEach((r, k) => { r.children[0].textContent = f.rows[k][0]; r.children[1].textContent = f.rows[k][1]; });
                    else el.textContent = f[el.dataset.s];
                });
                link.dataset.sfRef = x[0];
                link.href = (type === "recipe" ? "/recipes?recipe=" : "/events?event=") + encodeURIComponent(x[0]);
                box.classList.remove("sf-swap");
            }, 300);
        }
        const next = () => { let i = cur; do i = (i + 1) % all.length; while (i && !isOpen(all[i][2])); go(i); };
        const again = every(box, EVERY, EVERY, next);
        [...dots.children].forEach((d, i) => d.addEventListener("click", () => { again(); go(i); }));
        const lock = () => [...dots.children].forEach((d, i) => { d.hidden = i > 0 && !isOpen(all[i][2]); });
        lock();
        return lock;
    }
    const locks = [
        show("sfRecipeShow", "recipe", RECIPES, "right", (x) => ({ name: x[1], ask: "«" + x[4] + "»", rows: x[5] })),
        show("sfEventShow", "event", EVENTS, "left", (x) => ({ name: x[1], date: x[4], total: x[5], rows: x[6] })),
    ];

    // مربعات الدول: يتغير واحد كل مرة، وكل صورة تبقى 15 ثانية
    const mosaic = document.getElementById("sfMosaic");
    if (mosaic) {
        const tiles = [...mosaic.querySelectorAll(".sf-dest")].map((el, k) => {
            const cp = el.querySelector(".cp");
            cp.dataset.s = "cp";
            return { el, cp, base: el.querySelector("img"), first: { href: el.getAttribute("href"), html: cp.innerHTML }, list: PLACES[k] || [], at: 0 };
        });
        let t = 0;
        const next = async () => {
            const o = tiles[t = (t + 1) % tiles.length];
            let i = o.at;
            do i = (i + 1) % (o.list.length + 1); while (i && !isOpen(o.list[i - 1][0].split("/").pop()));
            if (i === o.at) return;
            const p = o.list[i - 1];
            try { await photo(o.base, i ? p[2] : "", "w_900,c_limit"); } catch (_) { return; }
            o.at = i;
            o.el.classList.add("sf-swap");
            setTimeout(() => {
                o.el.setAttribute("href", i ? p[0] : o.first.href);
                o.cp.innerHTML = !i ? o.first.html : p[3]
                    ? `<span class="sf-eyebrow" style="color:#FFD29A">${esc(p[3])}</span><b style="font-size:28px">${esc(p[1])}</b><small>${esc(p[4])}</small>`
                    : `<b>${esc(p[1])}</b>`;
                o.el.classList.remove("sf-swap");
            }, 300);
        };
        every(mosaic, EVERY / tiles.length, 5000, next);
    }
    // نحدّث الدول المقفلة من لوحة التحكم أول ما يوصل المستخدم للأقسام هذي
    const ask = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        ask.disconnect();
        sfHome.refresh().then(() => locks.forEach((l) => l && l()));
    }, { rootMargin: "300px" });
    [mosaic, document.getElementById("sfRecipeShow"), document.getElementById("sfEventShow")].forEach((el) => el && ask.observe(el));
});

// ===== خطة الذكاء: الأيام تتبدل، وبعدها يوريك كيف التعديل =====
document.addEventListener("DOMContentLoaded", () => {
    const root = document.getElementById("sfAi");
    if (!root) return;
    const DAY = 4600, AFTER = 4200;   // كم يبقى كل يوم، وكم يبقى بعد التعديل
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tabs = [...root.querySelectorAll(".sf-ai-tabs button")];
    const days = [...root.querySelectorAll(".sf-ai-day")];
    const pics = [...root.querySelectorAll(".sf-ai-bg img")];
    const ask = root.querySelector(".sf-ai-ask"), say = ask.querySelector(".say"), send = ask.querySelector(".send");
    const TEXT = say.textContent, SEND = send.textContent;
    const DONE = "تم، خففت اليوم الثالث وشلت الشلالات والتلفريك";
    let cur = 0, auto = !calm, seen = false, hold = false, run = 0;

    // انتظار يوقف لو الماوس فوق الكرت أو القسم برا الشاشة، ويلغى لو المستخدم اختار شي
    const wait = (ms, id, canHold) => new Promise((ok) => {
        let left = ms, last = performance.now();
        (function tick(t) {
            if (id !== run) return;   // انلغى
            if (!(canHold && (hold || !seen))) left -= Math.max(0, t - last);
            last = t;
            left <= 0 ? ok() : requestAnimationFrame(tick);
        })(last);
    });
    function reset() {
        root.classList.remove("edited");
        ask.className = "sf-ai-ask";
        say.textContent = TEXT;
        send.textContent = SEND;
    }
    function show(i) {
        cur = i;
        root.style.setProperty("--t", DAY + "ms");
        tabs.forEach((b, k) => b.setAttribute("aria-pressed", k === i));
        pics.forEach((p, k) => p.classList.toggle("on", k === i));
        days.forEach((d, k) => { d.classList.toggle("on", k === i); d.classList.remove("in"); });
        void days[i].offsetWidth;
        days[i].classList.add("in");
    }
    async function edit(id, canHold) {
        if (!calm) {
            ask.classList.add("typing");
            for (let n = 0; n <= TEXT.length; n++) { say.textContent = TEXT.slice(0, n); await wait(48, id, canHold); }
            ask.classList.remove("typing");
            ask.classList.add("busy");
            send.textContent = "يعدّل…";
            await wait(900, id, canHold);
        }
        root.classList.add("edited");
        ask.className = "sf-ai-ask done";
        say.textContent = DONE;
    }
    async function play() {
        const id = ++run;
        root.classList.add("auto");
        for (;;) {
            reset();
            for (let i = 0; i < days.length; i++) { show(i); await wait(DAY, id, true); }
            await edit(id, true);
            await wait(AFTER, id, true);
        }
    }
    const stop = () => { auto = false; run++; root.classList.remove("auto"); reset(); };

    tabs.forEach((b, i) => b.addEventListener("click", () => { stop(); show(i); }));
    ask.addEventListener("click", async () => {
        const was = root.classList.contains("edited");
        stop();
        if (cur !== 2 || was) show(2);
        const id = run;
        await wait(calm ? 0 : 500, id);
        edit(id);
    });
    const card = root.querySelector(".sf-ai-card");
    const setHold = (v) => { hold = v; root.classList.toggle("hold", hold || !seen); };
    card.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") setHold(true); });
    card.addEventListener("pointerleave", () => setHold(false));
    card.addEventListener("focusin", () => { if (card.querySelector(":focus-visible")) setHold(true); });
    card.addEventListener("focusout", () => setHold(false));
    new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        setHold(hold);
        if (seen && auto && !run) play();
    }, { threshold: .35 }).observe(root);
});

// ===== بطاقة الصعود: وجهات تتقلب زي لوحة المطار، وتميل مع الماوس =====
document.addEventListener("DOMContentLoaded", () => {
    const pass = document.getElementById("sfPass");
    if (!pass) return;
    const EVERY = 4800;
    const TRIPS = [
        { code: "IST", city: "إسطنبول", budget: "3,000 ريال", type: "عائلية", nights: "5 ليالي", pax: "4", hotel: "4 نجوم", gate: "A7" },
        { code: "MLE", city: "ماليه", budget: "12,000 ريال", type: "شهر عسل", nights: "6 ليالي", pax: "2", hotel: "5 نجوم", gate: "C2" },
        { code: "TBS", city: "تبليسي", budget: "4,000 ريال", type: "شبابية", nights: "7 ليالي", pax: "3", hotel: "4 نجوم", gate: "B5" },
        { code: "KUL", city: "كوالالمبور", budget: "6,000 ريال", type: "عائلية", nights: "8 ليالي", pax: "5", hotel: "4 نجوم", gate: "D9" },
        { code: "CDG", city: "باريس", budget: "10,000 ريال", type: "شهر عسل", nights: "6 ليالي", pax: "2", hotel: "5 نجوم", gate: "A3" },
    ];
    const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // كل حرف قطعتين، والقطعة العليا تطيح على السفلى
    const face = (tile, now, old) => {
        tile.innerHTML = `<i class="t">${now}</i><i class="b">${old || now}</i>` + (old ? `<i class="t f">${old}</i><i class="b f">${now}</i>` : "");
        tile.dataset.c = now;
    };
    pass.querySelectorAll(".sf-flaps").forEach((el) => {
        const code = el.dataset.code;
        el.textContent = "";
        el.setAttribute("role", "img");
        el.setAttribute("aria-label", code);
        [...code].forEach((c) => { const t = document.createElement("span"); t.className = "sf-flap"; face(t, c); el.appendChild(t); });
    });
    const to = pass.querySelector(".sf-flaps[data-to]");
    function flip(code) {
        to.setAttribute("aria-label", code);
        [...to.children].forEach((tile, i) => {
            let left = 5 + i * 3;   // كل حرف يوقف بعد اللي قبله
            const step = () => {
                left--;
                face(tile, left <= 0 ? code[i] : ABC[Math.floor(Math.random() * 26)], tile.dataset.c);
                if (left > 0) setTimeout(step, 145);
            };
            step();
        });
    }
    let n = 0, timer = 0;
    function next() {
        const trip = TRIPS[n = (n + 1) % TRIPS.length];
        flip(trip.code);
        pass.classList.add("swap");
        setTimeout(() => {
            pass.querySelectorAll("[data-f]").forEach((el) => { el.textContent = trip[el.dataset.f]; });
            pass.classList.remove("swap");
        }, 300);
    }
    if (calm) return;
    new IntersectionObserver(([e]) => {
        clearInterval(timer);
        if (e.isIntersecting) timer = setInterval(() => { if (!document.hidden) next(); }, EVERY);
    }, { threshold: .5 }).observe(pass);

    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const area = pass.parentElement;
    area.addEventListener("pointermove", (e) => {
        const a = area.getBoundingClientRect();
        const x = (e.clientX - a.left) / a.width - .5, y = (e.clientY - a.top) / a.height - .5;
        const p = { "--ry": x * 16 + "deg", "--rx": y * -12 + "deg", "--mx": (x + .5) * 100 + "%", "--my": (y + .5) * 100 + "%", "--gl": 1 };
        Object.entries(p).forEach(([k, v]) => pass.style.setProperty(k, v));
    });
    area.addEventListener("pointerleave", () => { ["--ry", "--rx", "--gl"].forEach((k) => pass.style.removeProperty(k)); });
});
