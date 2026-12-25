const searchInput = document.getElementById("searchInput");
const filterBtns = document.querySelectorAll(".filter-buttons button");
const cards = document.querySelectorAll(".event-card");

let activeFilter = "all";

function normalizeArabic(str) {
    return str
        .replace(/[أإآا]/g, 'ا')
        .replace(/[ةه]/g, 'ه')
        .replace(/[يىئ]/g, 'ي')
        .replace(/[ؤو]/g, 'و')
        .replace(/[\u064B-\u065F]/g, '')
        .toLowerCase();
}

function applySearchAndFilter() {
    const query = normalizeArabic((searchInput?.value || "").trim());
    document.querySelectorAll(".event-card").forEach((card) => {
        if (card.dataset.countryHidden) { card.style.display = 'none'; return; }
        const name = normalizeArabic(card.querySelector(".event-name")?.textContent || "");
        const region = card.getAttribute("data-region") || "";
        const matchesSearch = name.includes(query);
        const matchesFilter = activeFilter === "all" || region === activeFilter;
        card.style.display = (matchesSearch && matchesFilter) ? "block" : "none";
    });
}

if (searchInput) searchInput.addEventListener("input", applySearchAndFilter);

filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeFilter = btn.getAttribute("data-filter") || "all";
        applySearchAndFilter();
    });
});

const eventModal = document.getElementById("eventModal");

const STAY_WORDS = /منتجع|فندق|فنادق|مخيم|نُزل|نزل|لودج|كوخ|أكواخ|شاليه|فيلا|فلل|resort|hotel|lodge|\bcamp\b|glamping|\bvillas?\b|chalet|ryokan|\briad\b|ريوكان/i;
function isStayEvent(title) { return STAY_WORDS.test(title); }

function openEventModal(btn) {
    const eventCard = btn.closest(".event-card");
    if (eventCard?.dataset.countryHidden) {
        if (typeof showToast === 'function') showToast('هذا المحتوى غير متاح حالياً', 'info');
        return;
    }
    const evImg = document.getElementById("modalEventImg");
    if (!window.sfFullImg) evImg.src = btn.dataset.img || "";
    else sfFullImg(evImg, btn.querySelector(".event-head img")?.currentSrc, btn.dataset.img || "");
    document.getElementById("modalEventImg").alt = btn.dataset.title || "";
    document.getElementById("modalEventTitle").textContent = btn.dataset.title || "";
    // زر الحفظ (علامة) داخل الكرت
    if (window.sfBookmark && eventCard?.id) sfBookmark.mount(document.querySelector("#eventModal .modal-content"), "event", eventCard.id, sfBookmark.shortName(btn.dataset.title), btn.dataset.img || "");

    document.getElementById("modalEventMeta").innerHTML = `
        <span>${btn.dataset.country || ""}</span>
        <span>${btn.dataset.date || ""}</span>
    `;

    document.getElementById("modalEventDesc").textContent = btn.dataset.desc || "";

    // زر ينقل لصفحة دولة الفعالية
    if (window.sfCountryGo) sfCountryGo(document.getElementById("modalCountryGo"), btn.dataset.country || "");

    document.getElementById("modalEventExtra").innerHTML = `
        <span>📍 ${btn.dataset.location || ""}</span>
        <span>🕐 المدة: ${btn.dataset.duration || ""}</span>
        <span>🌡️ الطقس: ${btn.dataset.weather || ""}</span>
        <span>✈️ أقرب مطار: ${btn.dataset.airport || ""}</span>
    `;

    const activities = (btn.dataset.activities || "").split("|").map(x => x.trim()).filter(Boolean);
    let activitiesHTML = "";
    for (let i = 0; i < activities.length; i += 2) {
        activitiesHTML += `
            <div class="activity-card">
                <span class="activity-icon">${activities[i] || ""}</span>
                <span class="activity-price">${activities[i + 1] || ""}</span>
            </div>
        `;
    }
    document.getElementById("modalActivities").innerHTML = activitiesHTML;

    // سعر السكن يطلع بس للفعاليات اللي هي نفسها سكن (منتجع، فندق، مخيم، نُزل...)
    const hideHotel = !isStayEvent(btn.dataset.title || "");

    document.getElementById("modalBudget").innerHTML = `
        <div class="budget-row">
            <span>رسوم الفعاليات</span>
            <span>${btn.dataset.eventFee || ""}</span>
        </div>
        ${hideHotel ? "" : `
        <div class="budget-row">
            <span>السكن (الليلة)</span>
            <span>${btn.dataset.hotelPrice || ""}</span>
        </div>
        `}
        <div class="budget-row total">
            <span>المجموع التقريبي</span>
            <span>${btn.dataset.total || ""}</span>
        </div>
    `;

    eventModal.style.display = "block";
    document.body.style.overflow = "hidden";
}

function closeEventModal(e) {
    if (e && e.target !== eventModal && !e.target.classList.contains("modal-close")) return;
    eventModal.style.display = "none";
    document.body.style.overflow = "auto";
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        eventModal.style.display = "none";
        document.body.style.overflow = "auto";
    }
});

document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const eventId = params.get("event");
    if (!eventId) return;

    const card = document.getElementById(eventId);
    if (!card) return;

    card.scrollIntoView({ behavior: "smooth", block: "center" });
    const btn = card.querySelector(".event-item");
    if (btn) btn.click();
});

document.addEventListener("DOMContentLoaded", () => {
    const grid = document.querySelector('.events-grid');
    if (!grid) return;
    const allCards = [...grid.querySelectorAll('.event-card')];
    allCards.sort((a, b) => {
        const nameA = a.querySelector('.event-name')?.textContent.trim() || '';
        const nameB = b.querySelector('.event-name')?.textContent.trim() || '';
        return nameA.localeCompare(nameB, 'ar');
    });
    allCards.forEach(card => grid.appendChild(card));
});


(async function hideInactiveEvents() {
    const ALIAS = { kyrgyzstan: ['قرغيزستان'], bosnia: ['البوسنة والهرسك'], belarus: ['بيلاروس'], antiguabarbuda: ['أنتيغوا وبربودا'], stvincentgrenadines: ['سانت فنسنت والغرينادين'], micronesia: ['ميكرونيسيا'], malawi: ['ملاوي'], democraticrepubliccongo: ['جمهورية الكونغو الديمقراطية'], saotomeprincipe: ['ساو تومي وبرينسيبي'], eritrea: ['إريتريا'], uk: ['المملكة المتحدة'], usa: ['الولايات المتحدة'], bahamas: ['جزر البهاما'], centralafricanrepublic: ['جمهورية أفريقيا الوسطى'] };
    let planCountriesP = null;
    let toasted = false;
    const normAr = s => String(s || '').replace(/[^\u0600-\u06FF\s]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
    if (!document.querySelector('.event-card')) return;
    try {
        let list = null;
        try {
            const cached = JSON.parse(localStorage.getItem('sfr_cstatus_v1') || 'null');
            if (cached) list = Object.values(cached);
        } catch (_) {}
        if (list) await apply(list);
        const res = await fetch('https://sofrh-1.onrender.com/countries/status');
        if (!res.ok) return;
        list = await res.json();
        try { const m = {}; list.forEach(i => { m[i.id] = i; }); localStorage.setItem('sfr_cstatus_v1', JSON.stringify(m)); } catch (_) {}
        await apply(list);
    } catch (_) {}
    async function apply(list) {
        const hiddenIds = new Set(list.filter(item => item.status !== 'active').map(item => item.id));
        if (!planCountriesP) planCountriesP = fetch('/plan/plan.js').then(r => r.text()).then(t => { const m = t.match(/const\s+countries\s*=\s*(\[[\s\S]*?\]);/); return m ? JSON.parse(m[1]) : []; });
        const planCountries = await planCountriesP;
        const hiddenNames = new Set();
        planCountries.filter(c => hiddenIds.has(c.id)).forEach(c => [c.nameAr, ...(ALIAS[c.id] || [])].forEach(n => hiddenNames.add(normAr(n))));
        document.querySelectorAll('.event-card').forEach(card => {
            const dataCountry = card.querySelector('.event-item')?.getAttribute('data-country') || '';
            if (hiddenNames.has(normAr(dataCountry))) {
                card.dataset.countryHidden = '1';
                card.style.display = 'none';
            } else if (card.dataset.countryHidden) {
                delete card.dataset.countryHidden;
                card.style.display = '';
            }
        });
        const params = new URLSearchParams(window.location.search);
        const eventId = params.get('event');
        if (eventId) {
            const card = document.getElementById(eventId);
            if (card?.dataset.countryHidden) {
                const modal = document.getElementById('eventModal');
                if (modal) { modal.style.display = 'none'; document.body.style.overflow = 'auto'; }
                if (typeof showToast === 'function' && !toasted) { toasted = true; showToast('هذا المحتوى غير متاح حالياً', 'info'); }
            }
        }
    }
})();

(async function renderAddedEvents() {
    const grid = document.querySelector('.events-grid');
    if (!grid) return;
    try {
        const res = await fetch('https://sofrh-1.onrender.com/added-content');
        if (!res.ok) return;
        const { events = [] } = await res.json();
        if (!events.length) return;
        let names = {};
        try {
            const t = await (await fetch('/plan/plan.js')).text();
            const m = t.match(/const\s+countries\s*=\s*(\[[\s\S]*?\]);/);
            (m ? JSON.parse(m[1]) : []).forEach(c => { names[c.id] = c.nameAr; });
        } catch (_) {}
        const heart = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
        events.forEach(e => {
            const id = `db-event-${e.id}`;
            if (document.getElementById(id)) return;
            const country = names[e.country_slug] || e.country_slug || '';
            const card = document.createElement('div');
            card.className = 'event-card';
            card.id = id;
            card.setAttribute('data-region', e.category || '');
            const btn = document.createElement('button');
            btn.className = 'event-item';
            btn.addEventListener('click', () => openEventModal(btn));
            const data = { title: e.title, img: e.image_url, country, date: e.date_info, desc: e.description, location: country, duration: e.duration, weather: e.weather, airport: e.airport, activities: e.activities, 'hotel-price': e.hotel_price, total: e.total_cost };
            Object.entries(data).forEach(([k, v]) => btn.setAttribute('data-' + k, v || ''));
            const head = document.createElement('div'); head.className = 'event-head';
            const img = document.createElement('img'); img.loading = 'lazy'; img.src = window.sfThumb ? sfThumb(e.image_url, 320) : e.image_url || ''; img.alt = (e.title || '').split('–')[0].trim();
            const info = document.createElement('div'); info.className = 'event-info';
            const nm = document.createElement('span'); nm.className = 'event-name'; nm.textContent = e.title || '';
            const meta = document.createElement('div'); meta.className = 'event-meta';
            [country, e.date_info].forEach(v => { if (!v) return; const tg = document.createElement('span'); tg.className = 'event-tag'; tg.textContent = v; meta.append(tg); });
            info.append(nm, meta); head.append(img, info);
            const arrow = document.createElement('span'); arrow.className = 'arrow'; arrow.textContent = 'التفاصيل ←';
            btn.append(head, arrow);
            const save = document.createElement('button');
            save.type = 'button'; save.className = 'save-btn'; save.setAttribute('aria-label', 'حفظ في المفضلة'); save.innerHTML = heart;
            save.addEventListener('click', () => saveItem('event', id, e.title || '', e.image_url || ''));
            card.append(btn, save);
            grid.append(card);
        });
        if (typeof applySearchAndFilter === 'function') applySearchAndFilter();
    } catch (_) {}
})();
