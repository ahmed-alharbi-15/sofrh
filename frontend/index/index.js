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


// ===== بحث الرئيسية + سفرة اليوم: الدول «قريباً» ما تطلع أبداً =====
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

// ===== البحث الذكي: دول ووصفات وفعاليات وأنت تكتب =====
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
        data = { country: [], recipe: [], event: [] };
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
        return data[type].map((it) => [score(it, q), it]).filter(([s, it]) => s >= 0 && (type === "country" || sfHome.isOpen(it.id)))
            .sort((a, b) => a[0] - b[0]).slice(0, max).map(([, it]) => it);
    }

    function row(it, i) {
        const locked = it.type === "country" && !sfHome.isOpen(it.id);
        const sub = it.type === "country" ? (locked ? "قريباً على سفرة" : "دولة") : it.country;
        return `<div role="option" id="sfFind${i}" data-i="${i}" aria-selected="false"${locked ? ' aria-disabled="true"' : ""}>
            <span class="th">${locked ? esc(it.name[0]) : `<img src="${esc(pic(it.img, "w_96,h_96,c_fill"))}" alt="" data-l="${esc(it.name[0])}">`}</span>
            <span class="tx"><b>${esc(it.name)}</b><small>${esc(sub)}</small></span></div>`;
    }
    function hide() { box.hidden = true; on = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
    function render() {
        const q = words(input.value);
        if (!q.length || norm(input.value).length < 2) { hide(); return; }
        const groups = data ? [["الدول", find("country", q, 3)], ["الوصفات", find("recipe", q, 4)], ["الفعاليات", find("event", q, 4)]] : [];
        // لو أقرب نتيجة وصفة أو فعالية، قسمها يطلع أول
        const best = (g) => g[1].length ? score(g[1][0], q) : 99;
        groups.sort((a, b) => best(a) - best(b));
        items = groups.flatMap((g) => g[1]);
        let i = 0;
        box.innerHTML = items.length
            ? groups.filter((g) => g[1].length).map(([t, list]) => `<div role="group" aria-label="${t}"><h3>${t}</h3>${list.map((it) => row(it, i++)).join("")}</div>`).join("")
            : `<p class="sf-find-msg">${failed ? "تعذر البحث، تأكد من اتصالك وجرّب مرة ثانية." : data && data.ready ? `ما لقينا «${esc(input.value.trim())}». جرّب اسم دولة أو أكلة ثانية.` : "جاري البحث…"}</p>`;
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

// ===== سفرة اليوم: طبخة ووجهة وفعالية تتغير كل يوم =====
document.addEventListener("DOMContentLoaded", () => {
    // [المعرّف، الاسم، الدولة، معرّف الدولة، الصورة]
    const RECIPES = [
        ["kabsa", "الكبسة", "السعودية", "saudi", "كبسة.jpg"],
        ["sushi", "سوشي", "اليابان", "japan", "soshe.jpg"],
        ["nasi-goreng", "ناسي جورينج", "إندونيسيا", "indonesia", "Nasi_Goreng.jpg"],
        ["tajine", "الطاجين", "المغرب", "moroco", "الطاجين.jpg"],
        ["neapolitan-pizza", "بيتزا نابوليتانا", "إيطاليا", "italy", "Neapolitan-Pizza.webp"],
        ["butter-chicken", "زبدة الدجاج", "الهند", "india", "Butter_Chicken.jpg"],
        ["iskender-kebab", "إسكندر كباب", "تركيا", "turkey", "اسكندر-كباب.jpg"],
        ["bibimbap", "بيبيمباب", "كوريا الجنوبية", "korea", "Bibimbap.jpg"],
        ["kushari", "الكشري", "مصر", "egypt", "الكشري.jpg"],
        ["paella", "باييا", "إسبانيا", "spain", "v1794008243/Paella.jpg"],
        ["pad-thai", "باد تاي", "تايلاند", "thailand", "Pad_Thai.jpg"],
        ["tacos", "تاكو", "المكسيك", "mexico", "Tacos.jpg"],
        ["carbonara", "كاربونارا", "إيطاليا", "italy", "Carbonara.jpg"],
        ["nasi-lemak", "ناسي لماك", "ماليزيا", "malaysia", "Nasi_Lemak.jpg"],
        ["majboos", "مجبوس", "الكويت", "kuwait", "مجبوس.jpg"],
        ["ramen", "رامن", "اليابان", "japan", "رامن.jpg"],
        ["couscous", "الكسكس", "المغرب", "moroco", "الكسكس.webp"],
        ["lasagna", "لازانيا", "إيطاليا", "italy", "Lasagna.jpg"],
        ["jollof-rice-nigeria", "جولوف رايس", "نيجيريا", "nigeria", "v1795895719/Jollof_Rice.jpg"],
        ["manti", "مانتي", "تركيا", "turkey", "مانتي.jpg"],
        ["ceviche", "سيفيتشي", "بيرو", "peru", "Ceviche.jpg"],
        ["laksa", "لاكسا", "ماليزيا", "malaysia", "Laksa.jpg"],
        ["jareesh", "الجريش", "السعودية", "saudi", "جريش.jpg"],
        ["pho-chicken", "فو دجاج", "فيتنام", "vietnam", "Pho_Chicken.jpg"],
        ["wiener-schnitzel", "شنيتزل فيينا", "النمسا", "austria", "v1795131397/Wiener_Schnitzel.jpg"],
        ["risotto", "ريزوتو", "إيطاليا", "italy", "Risotto.jpg"],
        ["bulgogi", "بولغوغي", "كوريا الجنوبية", "korea", "Bulgogi.jpg"],
        ["uk-fish-and-chips", "فيش آند شيبس", "المملكة المتحدة", "uk", "v1794958322/Fish_and_Chips.jpg"],
        ["lomo-saltado", "لومو سالتادو", "بيرو", "peru", "Lomo_Saltado.webp"]
    ];
    // نفس الترتيب + شهور الموسم (فاضي = طول السنة)
    const EVENTS = [
        ["alala", "زيارة العلا", "السعودية", "saudi", "v1795266645/Visit_AlUla.jpg", "10-4"],
        ["Riyadhsesen", "موسم الرياض", "السعودية", "saudi", "v1793788113/Riyadh_Season.png", "10-3"],
        ["sodh", "موسم السودة", "السعودية", "saudi", "v1795266992/Al-Soudah_Season.jpg", "6-9"],
        ["hanami", "مهرجان أزهار الكرز", "اليابان", "japan", "Hanami.jpg", "3-4"],
        ["MountFuji", "جبل فوجي", "اليابان", "japan", "فوجي.jpg", "7-9"],
        ["GizaPyramids", "زيارة الأهرامات", "مصر", "egypt", "زيارة_الأهرامات.jpg", ""],
        ["SiwaOasis", "واحة سيوة", "مصر", "egypt", "Siwa_Oasis.jpg", "10-4"],
        ["CamelTrek", "رحلة بالجمال في الصحراء", "المغرب", "moroco", "رحلة_الجمال_في_الصحراء.jpg", "10-4"],
        ["Chefchaouen", "الشفشاون الزرقاء", "المغرب", "moroco", "شفشاون_الزرقاء.webp", "3-6"],
        ["VeniceGondola", "جندول فينيسيا", "إيطاليا", "italy", "gandola.jpg", ""],
        ["AmalfiCoast", "ساحل أمالفي", "إيطاليا", "italy", "amalve.jpg", "6-8"],
        ["GlacierExpress", "قطار غلاسير إكسبريس", "سويسرا", "switzerland", "v1788074077/Glacier_Express.jpg", ""],
        ["NorthernLights", "الشفق القطبي", "آيسلندا", "iceland", "v1788074284/Northern_Lights_Aurora_Borealis.webp", "9-3"],
        ["BlueLagoon", "البحيرة الزرقاء", "آيسلندا", "iceland", "v1793992653/Blue__Lagoon.jpg", ""],
        ["machuPicchu", "زيارة ماتشو بيتشو", "بيرو", "peru", "Machu_Picchu.jpg", ""],
        ["TajMahal", "زيارة تاج محل", "الهند", "india", "v1788074387/Taj_Mahal.jpg", ""],
        ["FloatingMarkets", "الأسواق العائمة", "تايلاند", "thailand", "v1788074050/Floating_Markets.jpg", ""],
        ["LangkawiCableCar", "تلفريك لنكاوي", "ماليزيا", "malaysia", "v1788074167/Langkawi_Cable_Car.jpg", ""],
        ["HaLongBay", "خليج هالونغ", "فيتنام", "vietnam", "v1788074094/Ha_Long_Bay.jpg", "10-4"],
        ["GoldenBridge", "الجسر الذهبي", "فيتنام", "vietnam", "v1788074077/Golden_Bridge_Vietnam.jpg", ""],
        ["SouqWaqif", "سوق واقف", "قطر", "qatar", "souq-waqif.jpg", ""],
        ["CappadociaBalloons", "مناطيد كابادوكيا", "تركيا", "turkey", "Cappadocia.jpg", "4-11"],
        ["HagiaSophia", "آيا صوفيا", "تركيا", "turkey", "hagia-sophia.jpg", ""],
        ["SonevaJani", "سونيفا جاني", "المالديف", "maldives", "soneva-jani.jpg", ""],
        ["MaasaiMara", "محمية ماساي مارا", "كينيا", "kenya", "maasai-mara.jpg", "7-10"],
        ["HallstattLakeVillage", "قرية هالشتات على البحيرة", "النمسا", "austria", "v1795133963/Hallstatt_Lake_Village.jpg", "4-10"],
        ["ParisSeineCruise", "جولة نهر السين", "فرنسا", "france", "v1794786757/Paris_Seine_Cruise.jpg", ""],
        ["AlhambraPalaceTour", "قصر الحمراء", "إسبانيا", "spain", "v1794010253/Alhambra_Palace_Tour.jpg", ""],
        ["AlgarveCavesBoat", "رحلة قوارب كهوف الألغارف", "البرتغال", "portugal", "v1794079596/Algarve_Caves_Boat_Trip.jpg", "4-10"],
        ["GeorgiaKazbegi", "جبل كازبيك", "جورجيا", "georgia", "v1795044418/Mount_Kazbegi.jpg", "6-9"],
        ["GeorgiaVarjia", "مدينة فارجيا الصخرية", "جورجيا", "georgia", "v1795044172/Vardzia_Cave_City.jpg", ""],
        ["AUSOperaHouse", "دار أوبرا سيدني", "أستراليا", "australia", "Sydney-Opera-House.jpg", ""],
        ["NZMilfordSound", "ميلفورد ساوند", "نيوزيلندا", "newzealand", "Milford-Sound.jpg", ""],
        ["NorwayFjordCruise", "جولة بحرية في الفيوردات", "النرويج", "norway", "v1795087145/Fjord_Cruise.jpg", "5-9"]
    ];
    // [المسار، الاسم، الوصف، الصورة]
    const COUNTRIES = [
        ["asia/turkey", "تركيا", "جسر بين الشرق والغرب وتاريخ عثماني لا يُنسى", "Turkey.jpg"],
        ["asia/japan", "اليابان", "تنوع مذهل بين طبيعة هادئة ومدن تنبض بالحياة", "japan-logo.jpg"],
        ["asia/georgia", "جورجيا", "كنائس القوقاز والخينكالي وجبال كازبيك الثلجية", "v1795041018/georgia.webp"],
        ["asia/malaysia", "ماليزيا", "تنوع ثقافي بين الغابات والمدن الحديثة", "Malaysia.jpg"],
        ["africa/moroco", "المغرب", "مدينة قديمة تروي التاريخ وطبيعة تكشف أجمل المغامرات", "moroco-logo.jpg"],
        ["europe/italy", "إيطاليا", "ثقافة وموسيقى وطعام يغير مفهوم الرحلات", "v1788072054/italy_logo.webp"],
        ["asia/maldives", "المالديف", "جنة على الأرض ومياه كريستالية", "Maldives.jpg"],
        ["africa/egypt", "مصر", "أهرامات ونيل وتاريخ يجمع الحضارات", "egypt-logo.jpeg"],
        ["europe/switzerland", "سويسرا", "طبيعة ساحرة تجمع بين الجبال والبحيرات", "v1788074385/Switzerland_logo.jpg"],
        ["asia/thailand", "تايلاند", "شواطئ فيروزية ومعابد ذهبية وأكل لا يُنسى", "Thailand.jpg"],
        ["europe/spain", "إسبانيا", "عمارة أندلسية ساحرة وشواطئ متوسطية وإيقاع فلامنكو نابض", "v1794006911/spain.jpg"],
        ["europe/iceland", "آيسلندا", "أرض النار والجليد والشفق القطبي", "icelanda.jpg"],
        ["asia/uae", "الإمارات", "ناطحات سحاب ورفاهية لا حدود لها", "UAE.jpg"],
        ["asia/indonesia", "إندونيسيا", "غابات مطيرة وبراكين نشطة وشعوب بتراث فريد", "Indonesia_logo.png"],
        ["europe/austria", "النمسا", "موسيقى كلاسيكية وقصور إمبراطورية وسط جبال الألب", "v1795129995/austria.jpg"],
        ["asia/vietnam", "فيتنام", "طبيعة خضراء وأكل شهير وتاريخ عريق", "Vietnam.jpg"],
        ["south-america/brazil", "البرازيل", "غابات الأمازون وأضخم أسرار الطبيعة على الكوكب", "Brazil.png"],
        ["asia/saudi", "السعودية", "رحلة تجمع بين التراث والحداثة في قلب الجزيرة العربية", "Riyadh_Skyline.jpg"],
        ["europe/norway", "النرويج", "فيوردات ساحرة تحت أضواء الشفق القطبي", "v1795085323/norway.jpg"],
        ["africa/tunisia", "تونس", "تاريخ عريق وشواطئ ساحرة وصحراء لا تُنسى", "tunisia-logo.jpg"],
        ["europe/portugal", "البرتغال", "أزرق الأزوليجو وأصوات الفادو على ضفاف الأطلسي", "v1794075734/portugal.jpg"],
        ["south-america/peru", "بيرو", "بلد الأساطير", "Peru.png"],
        ["asia/srilanka", "سريلانكا", "جزيرة بين الغابات الاستوائية والشواطئ والمعابد", "v1792854609/srilanka.avif"],
        ["asia/india", "الهند", "بلد الألوان والتنوع وحضارات قديمة", "India.jpg"],
        ["asia/singapore", "سنغافورة", "مدينة المستقبل تجمع ثقافات العالم في مكان واحد", "Singapore.jpg"],
        ["africa/southafrica", "جنوب أفريقيا", "طبيعة ساحرة وثقافات متعددة في كل زاوية", "v1788074377/south-_africa.jpg"],
        ["europe/france", "فرنسا", "أناقة باريسية وقصور ملكية وسواحل ريفييرا الفاتنة", "v1794778648/france.jpg"],
        ["oceania/australia", "أستراليا", "قارة وحدها بين أوبرا هاوس وصخرة أولورو والحاجز المرجاني العظيم", "Sydny.png"],
        ["oceania/newzealand", "نيوزيلندا", "بلاد الهوبيت والفيوردات الأسطورية وثقافة الماوري الأصيلة", "New-Zealand.png"],
        ["asia/qatar", "قطر", "الحداثة والتراث في مكان واحد", "Qatar.jpg"],
        ["north-america/mexico", "المكسيك", "رحلة مليانة تفاصيل ما بين المحيط والمدن والجبال", "mexico_logo.jpg"]
    ];
    const sec = document.getElementById("sfToday");
    if (!sec) return;
    const { esc, pic } = sfHome;
    const now = new Date();
    const riyadh = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(now);   // 2026-12-25
    const day = Math.floor(Date.parse(riyadh + "T00:00:00Z") / 864e5);
    const month = Number(riyadh.slice(5, 7));
    const inSeason = (s) => { if (!s) return true; const [a, b] = s.split("-").map(Number); return a <= b ? month >= a && month <= b : month >= a || month <= b; };
    // نبدأ من رقم اليوم ونأخذ أول واحد متاح
    const pick = (list, ok) => { const l = list.filter(ok); return l.length ? l[day % l.length] : null; };
    let shown = "";
    function draw() {
        const c = pick(COUNTRIES, (x) => sfHome.isOpen(x[0].split("/")[1]));
        const other = (x) => sfHome.isOpen(x[3]) && !(c && c[0].endsWith("/" + x[3]));   // ما نكرر نفس الدولة
        const r = pick(RECIPES, other);
        const e = pick(EVENTS, (x) => other(x) && inSeason(x[5]) && !(r && x[3] === r[3]));
        if (!c || !r || !e) { sec.hidden = true; return; }
        const key = [c[0], r[0], e[0]].join();
        if (key === shown) return;
        shown = key;
        const inner = (img, size, k, name, sub) => `<img src="${esc(pic(img, size))}" alt="" loading="lazy"><span class="cp"><span class="k">${k}</span><b>${esc(name)}</b><small>${esc(sub)}</small></span>`;
        sec.querySelector(".sf-today").innerHTML =
            `<button type="button" class="sf-dest" data-sf-type="recipe" data-sf-ref="${esc(r[0])}">${inner(r[4], "w_1100,c_limit", "وش نطبخ اليوم؟", r[1], "من " + r[2])}</button>`
            + `<a class="sf-dest" href="/countries/${esc(c[0])}">${inner(c[3], "w_800,c_limit", "وين نسافر؟", c[1], c[2])}</a>`
            + `<button type="button" class="sf-dest" data-sf-type="event" data-sf-ref="${esc(e[0])}">${inner(e[4], "w_800,c_limit", "وش نجرب؟", e[1], e[2])}</button>`;
        sec.hidden = false;
    }
    document.getElementById("sfTodayDate").textContent =
        new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "long" }).format(now);
    draw();
    sfHome.refresh().then(draw);
});

// أي زر بالرئيسية عليه وصفة أو فعالية أو مدينة: الكرت يفتح بمكانه
document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sf-ref],[data-sf-city]");
    if (!b) return;
    if (b.dataset.sfRef) sfHome.open(b.dataset.sfType, b.dataset.sfRef);
    else if (window.sfAiPlan) sfAiPlan.openCity(b.dataset.sfCity, b.dataset.sfPath);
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
