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
    cards.forEach((card) => {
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

function openEventModal(btn) {
    const eventCard = btn.closest(".event-card");
    if (eventCard?.dataset.countryHidden) {
        if (typeof showToast === 'function') showToast('هذا المحتوى غير متاح حالياً', 'info');
        return;
    }
    document.getElementById("modalEventImg").src = btn.dataset.img || "";
    document.getElementById("modalEventImg").alt = btn.dataset.title || "";
    document.getElementById("modalEventTitle").textContent = btn.dataset.title || "";

    document.getElementById("modalEventMeta").innerHTML = `
        <span>${btn.dataset.country || ""}</span>
        <span>${btn.dataset.date || ""}</span>
    `;

    document.getElementById("modalEventDesc").textContent = btn.dataset.desc || "";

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

    // إخفاء خانة السكن إذا المدة ساعات أو نصف يوم
    const duration = (btn.dataset.duration || "").toLowerCase();
    const hideHotel = duration.includes("ساعة") || duration.includes("ساعات") || duration.includes("نصف يوم");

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
