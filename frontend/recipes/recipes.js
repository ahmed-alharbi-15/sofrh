const searchInput = document.getElementById("searchInput");
const filterBtns = document.querySelectorAll(".filter-buttons button");
const cards = document.querySelectorAll(".foods-card");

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
    document.querySelectorAll(".foods-card").forEach((card) => {
        if (card.dataset.countryHidden) { card.style.display = 'none'; return; }
        const name = normalizeArabic(card.querySelector(".recipes-head span")?.textContent || "");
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

const recipeModal = document.getElementById("recipeModal");
const modalContent = recipeModal?.querySelector(".modal-content");
const closeBtnModal = recipeModal?.querySelector(".modal-close");

function openModal() {
    if (!recipeModal) return;
    recipeModal.style.display = "block";
    document.body.style.overflow = "hidden";
}

function closeModal() {
    if (!recipeModal) return;
    recipeModal.style.display = "none";
    document.body.style.overflow = "auto";
}

if (closeBtnModal) closeBtnModal.addEventListener("click", closeModal);

if (recipeModal && modalContent) {
    recipeModal.addEventListener("click", (e) => {
        if (!modalContent.contains(e.target)) closeModal();
    });
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && recipeModal?.style.display === "block") closeModal();
});

function gramsToCups(value) { return value / 250; }
function formatCups(value) {
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

const noCupsFor = [
    "لحم","دجاج","سمك","سلمون","تونة","روبيان","جمبري","فيليه","ستيك","مفروم","كبدة",
    "بصل","ثوم","طماطم","بطاطس","جزر","كوسة","باذنجان","فلفل","خيار","خس","سبانخ",
    "بروكلي","قرنبيط","فطر","فاصوليا","بازلاء","ملفوف","ذرة","كرفس","شمندر","جرجير",
    "تفاح","موز","برتقال","فراولة","عنب","مانجا","أناناس","رمان","كيوي","تمر","تين",
    "خوخ","كمثرى","بطيخ","شمام","ليمون","نودلز","بيض","فطر","فول","بسكوت","عدس","حلبة","لوز","بلح","حبار","كزبرة","بط","سلطعون","ثلج","شعيرية"
];

function isNoCupItem(name = "") {
    return noCupsFor.some(word => name.includes(word));
}

const noSpoonsFor = ["فطر","بيض","بصل","ثوم","حلبة","كزبرة"];

function isNoSpoonItem(name = "") {
    return noSpoonsFor.some(word => name.includes(word));
}

function spoonsSmallText(value, name) {
    if (isNoSpoonItem(name)) return "";
    if (value <= 0) return "";
    if (value > 49) return "";
    if (value >= 1 && value <= 4) return "½ ملعقة صغيرة";
    const count = value / 5;
    const rounded = Math.round(count * 2) / 2;
    return `${rounded} ملعقة صغيرة`;
}

let baseIngredients = [];
let baseSpices = [];
let currentMultiplier = 1;

function parseTriples(raw) {
    const parts = (raw || "").split("|").map(x => x.trim()).filter(Boolean);
    const result = [];
    for (let i = 0; i < parts.length; i += 3) {
        const name = parts[i];
        const qty = Number(parts[i + 1]);
        const unit = parts[i + 2];
        if (name && !Number.isNaN(qty) && unit) {
            result.push({ name, qty, unit });
        }
    }
    return result;
}

// --- نظام الكمية ---
const servMinus = document.querySelector(".serv-minus");
const servPlus = document.querySelector(".serv-plus");
const servCount = document.getElementById("servingsCount");

// يحدّث الكمية ويعيد حساب المقادير (1 إلى 100)
function setServings(n, fromInput = false) {
    if (!Number.isFinite(n)) return;
    n = Math.min(100, Math.max(1, Math.round(n)));
    currentMultiplier = n;
    if (servCount && !fromInput) servCount.value = n;
    renderList("modalIngredients", baseIngredients, currentMultiplier);
    renderList("modalSpices", baseSpices, currentMultiplier);
}

if (servMinus) {
    servMinus.addEventListener("click", (e) => {
        e.stopPropagation();
        setServings(currentMultiplier - 1);
    });
}

if (servPlus) {
    servPlus.addEventListener("click", (e) => {
        e.stopPropagation();
        setServings(currentMultiplier + 1);
    });
}

if (servCount) {
    // تقدر تكتب الرقم بنفسك
    servCount.addEventListener("click", (e) => e.stopPropagation());
    servCount.addEventListener("input", () => {
        const n = parseInt(servCount.value, 10);
        if (n >= 1) setServings(n, true);
    });
    servCount.addEventListener("change", () => {
        const n = parseInt(servCount.value, 10);
        setServings(Number.isNaN(n) ? 1 : n);
    });
    servCount.addEventListener("keydown", (e) => {
        if (e.key === "Enter") servCount.blur();
    });
}

function renderList(targetId, items, multiplier) {
    const box = document.getElementById(targetId);
    if (!box) return;
    box.innerHTML = "";
    items.forEach(item => {
        const span = document.createElement("span");
        const value = item.qty * multiplier;
        const nice = Number.isInteger(value) ? value : Number(value.toFixed(2));
        let extraText = "";
        if (item.unit === "غ" || item.unit === "مل") {
            const spoon = spoonsSmallText(nice, item.name);
            if (spoon) {
                extraText = ` (${spoon})`;
            } else {
                if (!isNoCupItem(item.name)) {
                    extraText = ` (${formatCups(gramsToCups(nice))} كوب)`;
                }
            }
        }
        span.textContent = `${item.name} ${nice} ${item.unit}${extraText}`;
        box.appendChild(span);
    });
}

// ======================================
// خريطة الدول
// ======================================
const countryMap = {
    saleeg:'السعودية', kabsa:'السعودية', jareesh:'السعودية', madfoon:'السعودية',
    areeka:'السعودية', kleeja:'السعودية', majboos:'الكويت', harees:'الكويت',
    threed:'قطر', luqaimat:'الكويت',
    sushi:'اليابان', ramen:'اليابان', tempura:'اليابان',
    okonomiyaki:'اليابان', takoyaki:'اليابان', tonkatsu:'اليابان',
    'nasi-goreng':'إندونيسيا', 'mie-goreng':'إندونيسيا', rendang:'إندونيسيا',
    'gado-gado':'إندونيسيا', 'dadar-gulung':'إندونيسيا', satay:'إندونيسيا',
    hoawshi:'مصر', kushari:'مصر', tameya:'مصر',
    mahshi:'مصر', molokhia:'مصر', kofta:'مصر',
    bobotie:'جنوب أفريقيا', braai:'جنوب أفريقيا', 'pap-chakalaka':'جنوب أفريقيا',
    'bunny-chow':'جنوب أفريقيا', sosatie:'جنوب أفريقيا', 'milk-tart':'جنوب أفريقيا',
    shebakia:'المغرب', tajine:'المغرب', couscous:'المغرب',
    bastilla:'المغرب', harira:'المغرب', msemen:'المغرب',
    'neapolitan-pizza':'إيطاليا', carbonara:'إيطاليا', lasagna:'إيطاليا',
    risotto:'إيطاليا', 'penne-arrabbiata':'إيطاليا', 'chicken-parmigiana':'إيطاليا',
    fondue:'سويسرا', raclette:'سويسرا', 'swiss-chocolate':'سويسرا',
    rosti:'سويسرا', 'bircher-muesli':'سويسرا', 'zurcher-geschnetzeltes':'سويسرا',
    hangikjot:'آيسلندا', vinarterta:'آيسلندا', plokkfiskur:'آيسلندا',
    'seafood-soup':'آيسلندا', ponnukokur:'آيسلندا', 'skyr-cheesecake':'آيسلندا',
    'bandeja-paisa':'كولومبيا', arepa:'كولومبيا', sancocho:'كولومبيا',
    empanadas:'كولومبيا', patacones:'كولومبيا', ajiaco:'كولومبيا',
    feijoada:'البرازيل', churrasco:'البرازيل', 'pao-de-queijo':'البرازيل',
    moqueca:'البرازيل', acaraje:'البرازيل', pudim:'البرازيل',
    ceviche:'بيرو', 'lomo-saltado':'بيرو', 'aji-de-gallina':'بيرو',
    'papa-huancaina':'بيرو', anticuchos:'بيرو', picarones:'بيرو',
    tacos:'المكسيك', burrito:'المكسيك', quesadilla:'المكسيك',
    enchilada:'المكسيك', guacamole:'المكسيك', churros:'المكسيك',
    burger:'الولايات المتحدة', 'american-pizza':'الولايات المتحدة', 'hot-dog':'الولايات المتحدة',
    'fried-chicken':'الولايات المتحدة', pancakes:'الولايات المتحدة', donuts:'الولايات المتحدة',
    poutine:'كندا', 'maple-pancakes':'كندا', 'smoked-meat':'كندا',
    tourtiere:'كندا', 'lobster-canada':'كندا', beavertails:'كندا',
    'peking-duck':'الصين', dumplings:'الصين', 'chinese-noodles':'الصين',
    'fried-rice':'الصين', 'dim-sum':'الصين', 'kung-pao-chicken':'الصين',
    biryani:'كينيا', 'butter-chicken':'الهند', samosa:'كينيا',
    naan:'الهند', 'masala-dosa':'الهند', 'gulab-jamun':'الهند',
    'pad-thai':'تايلاند', 'tom-yum':'تايلاند', 'mango-sticky-rice':'تايلاند',
    'green-curry':'تايلاند', 'thai-fried-rice':'تايلاند',
    'nasi-lemak':'ماليزيا', 'malaysia-satay':'ماليزيا', 'roti-canai':'ماليزيا',
    laksa:'ماليزيا', 'mee-goreng':'ماليزيا',
    'chicken-rice':'سنغافورة', 'chilli-crab':'سنغافورة', 'singapore-laksa':'سنغافورة',
    'singapore-satay':'سنغافورة', 'kaya-toast':'سنغافورة', 'ice-kachang':'سنغافورة',
    adobo:'الفلبين', sinigang:'الفلبين', sisig:'الفلبين',
    pancit:'الفلبين', 'halo-halo':'الفلبين', lumpia:'الفلبين',
    'pho-chicken':'فيتنام', 'banh-mi':'فيتنام', 'spring-rolls':'فيتنام',
    'com-ga':'فيتنام', 'bun-tom':'فيتنام', 'che-chuoi':'فيتنام',
    'grilled-fish-uae':'المالديف', khabees:'الإمارات', balaleet:'قطر',
    margoug:'الكويت', tashreeb:'الكويت',
    'zubaidi-fish':'الكويت',
    'iskender-kebab':'تركيا', manti:'تركيا', doner:'تركيا',
    pide:'تركيا', borek:'تركيا', 'turkish-kunafa':'تركيا',
    garudhiya:'المالديف', 'mas-huni':'المالديف', rihaakuru:'المالديف',
    'seafood-rice':'المالديف', 'coconut-pudding':'المالديف',
    'kottu-roti':'سريلانكا', 'sri-lankan-biryani':'سريلانكا', hoppers:'سريلانكا',
    'fish-curry':'سريلانكا', watalappam:'سريلانكا',
    brik:'تونس', lablabi:'تونس', 'tunisian-grills':'تونس',
    'tunisian-tajine':'تونس', makroudh:'تونس',
    pilau:'كينيا', 'nyama-choma':'كينيا', chapati:'كينيا', mandazi:'كينيا',
    'pilau-rice':'تنزانيا', mishkaki:'تنزانيا', ugali:'تنزانيا',
    'grilled-fish-tz':'تنزانيا', 'samosa-tz':'تنزانيا', 'mandazi-tz':'تنزانيا',
    paella:'إسبانيا', gazpacho:'إسبانيا', tortilla:'إسبانيا',
    churros_esp:'إسبانيا', croquetas:'إسبانيا',
    croissant:'فرنسا', ratatouille:'فرنسا', 'coq-au-vin':'فرنسا',
    crepes:'فرنسا', 'french-onion-soup':'فرنسا',
    moussaka:'اليونان', souvlaki:'اليونان', tzatziki:'اليونان',
    spanakopita:'اليونان', baklava:'اليونان',
    hummus:'لبنان', tabbouleh:'لبنان', kibbeh:'لبنان',
    fattoush:'لبنان', manakish:'لبنان',
    'ghormeh-sabzi':'إيران', 'fesenjan':'إيران', 'ash-reshteh':'إيران',
    'tahdig':'إيران', 'chelo-kabab':'إيران',
    'nihari':'باكستان', haleem:'باكستان', 'chapli-kebab':'باكستان',
    'karahi':'باكستان', 'biryani-pk':'باكستان',
    bibimbap:'كوريا الجنوبية', kimchi:'كوريا الجنوبية', bulgogi:'كوريا الجنوبية',
    tteokbokki:'كوريا الجنوبية', ramyeon:'كوريا الجنوبية', jajangmyeon:'كوريا الجنوبية',
    injera:'إثيوبيا', tibs:'إثيوبيا', 'doro-wat':'إثيوبيا',
    'jollof-rice':'نيجيريا', egusi:'نيجيريا', suya:'نيجيريا',
    'asado':'الأرجنتين', 'empanadas-arg':'الأرجنتين', 'dulce-de-leche':'الأرجنتين',
    pozole:'المكسيك', tamales:'المكسيك', mole:'المكسيك',
    'causa-rellena':'بيرو', 'leche-de-tigre':'بيرو',
    borscht:'روسيا', pelmeni:'روسيا', stroganoff:'روسيا',
    schnitzel:'ألمانيا', bratwurst:'ألمانيا', pretzel:'ألمانيا',
    'bissara':'المغرب', zaalouk:'المغرب',
    'chakchouka':'الجزائر', 'rechta':'الجزائر',
    asida:'ليبيا', sharba:'ليبيا',
    'ful-sudani':'السودان', kisra:'السودان',
    saltah:'اليمن', fahsa:'اليمن', mandi:'اليمن',
    quzi:'العراق', dolma:'العراق', masgouf:'العراق',
    'kibbeh-sy':'سوريا', muhamara:'سوريا', 'fattet-hummus':'سوريا',
    mansaf:'الأردن', maqluba:'الأردن',
    musakhan:'فلسطين', 'knafeh':'فلسطين',
};

window.openRecipeFromData = function (btn) {
    const card = btn.closest(".foods-card");
    if (card?.dataset.countryHidden) {
        if (typeof showToast === 'function') showToast('هذا المحتوى غير متاح حالياً', 'info');
        return;
    }
    const region = card?.getAttribute("data-region") || "";

    // ✅ البحث داخل المودال فقط
    const servingsBox = recipeModal?.querySelector(".servings-box");
    if (servingsBox) servingsBox.style.display = (region === "main-foods") ? "flex" : "none";

    const title = btn.dataset.title || "وصفة";
    const img = btn.dataset.img || "";

    // زر الحفظ (علامة) داخل الكرت
    if (window.sfBookmark && card?.id) sfBookmark.mount(recipeModal?.querySelector(".modal-content"), "recipe", card.id, sfBookmark.shortName(title), img);

    const titleEl = document.getElementById("modalTitle");
    const imgEl = document.getElementById("modalImg");

    if (titleEl) titleEl.textContent = title;
    if (imgEl) {
        if (!window.sfFullImg) imgEl.src = img;
        else sfFullImg(imgEl, btn.querySelector('.recipes-head img')?.currentSrc, img);
        imgEl.alt = title;
        imgEl.style.display = img ? "block" : "none";
    }

    const country = card?.dataset.country || '';
    const countryEl = document.getElementById('modalCountry');
    if (countryEl) {
        countryEl.textContent = country ? '📍 ' + country : '';
        countryEl.style.display = country ? 'inline-block' : 'none';
    }
    // زر ينقل لصفحة دولة الوصفة
    if (window.sfCountryGo) sfCountryGo(document.getElementById('modalCountryGo'), country);

    const ingredientsRaw = btn.dataset.ingredients || "";
    const spicesRaw = btn.dataset.spices || "";
    const saucesRaw = btn.dataset.sauces || "";
    const stepsRaw = btn.dataset.steps || "";

    baseIngredients = parseTriples(ingredientsRaw);
    baseSpices = parseTriples(spicesRaw);

    currentMultiplier = 1;
    if (servCount) servCount.value = "1";
    renderList("modalIngredients", baseIngredients, 1);
    renderList("modalSpices", baseSpices, 1);

    const sauces = saucesRaw.split("|").map(x => x.trim()).filter(Boolean);
    const saucesBox = document.getElementById("modalSauces");
    const saucesTitle = document.getElementById("saucesTitle");

    if (saucesBox) {
        saucesBox.innerHTML = "";
        sauces.forEach(s => {
            const span = document.createElement("span");
            span.textContent = s;
            saucesBox.appendChild(span);
        });
        if (saucesTitle) saucesTitle.style.display = sauces.length ? "block" : "none";
        saucesBox.style.display = sauces.length ? "flex" : "none";
    }

    const spicesBox = document.getElementById("modalSpices");
    const spicesTitle = spicesBox?.previousElementSibling;
    if (baseSpices.length === 0) {
        if (spicesTitle) spicesTitle.style.display = "none";
        if (spicesBox) spicesBox.style.display = "none";
    } else {
        if (spicesTitle) spicesTitle.style.display = "block";
        if (spicesBox) spicesBox.style.display = "flex";
    }

    const stepsBox = document.getElementById("modalSteps");
    if (stepsBox) {
        stepsBox.innerHTML = "";
        stepsRaw.split("|").map(x => x.trim()).filter(Boolean).forEach(st => {
            const li = document.createElement("li");
            li.textContent = st;
            stepsBox.appendChild(li);
        });
    }

    openModal();
};

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll('.foods-card[id]').forEach(card => {
        const country = countryMap[card.id];
        if (country) {
            card.dataset.country = country;
            const badge = card.querySelector('.country-badge');
            if (badge && !badge.textContent.trim()) badge.textContent = '📍 ' + country;
        }
    });

    const params = new URLSearchParams(window.location.search);
    const recipeId = params.get("recipe");
    if (recipeId) {
        const card = document.getElementById(recipeId);
        if (card) {
            card.style.display = "block";
            const btn = card.querySelector(".recipes-item");
            if (btn) {
                card.scrollIntoView({ behavior: "smooth", block: "center" });
                btn.click();
            }
        }
    }

    const grid = document.querySelector('.foods-grid');
    if (grid) {
        const allCards = [...grid.querySelectorAll('.foods-card')];
        allCards.sort((a, b) => {
            const nameA = a.querySelector('.recipes-head span')?.textContent.trim() || '';
            const nameB = b.querySelector('.recipes-head span')?.textContent.trim() || '';
            return nameA.localeCompare(nameB, 'ar');
        });
        allCards.forEach(card => grid.appendChild(card));
    }
});


(async function hideInactiveRecipes() {
    const ALIAS = { kyrgyzstan: ['قرغيزستان'], bosnia: ['البوسنة والهرسك'], belarus: ['بيلاروس'], antiguabarbuda: ['أنتيغوا وبربودا'], stvincentgrenadines: ['سانت فنسنت والغرينادين'], micronesia: ['ميكرونيسيا'], malawi: ['ملاوي'], democraticrepubliccongo: ['جمهورية الكونغو الديمقراطية'], saotomeprincipe: ['ساو تومي وبرينسيبي'], eritrea: ['إريتريا'], uk: ['المملكة المتحدة'], usa: ['الولايات المتحدة'], bahamas: ['جزر البهاما'], centralafricanrepublic: ['جمهورية أفريقيا الوسطى'] };
    let planCountriesP = null;
    let toasted = false;
    const normAr = s => String(s || '').replace(/[^\u0600-\u06FF\s]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
    if (!document.querySelector('.foods-card')) return;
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
        document.querySelectorAll('.foods-card').forEach(card => {
            const cn = countryMap[card.id] || card.getAttribute('data-country') || '';
            if (cn && hiddenNames.has(normAr(cn))) {
                card.dataset.countryHidden = '1';
                card.style.display = 'none';
            } else if (card.dataset.countryHidden) {
                delete card.dataset.countryHidden;
                card.style.display = '';
            }
        });
        const params = new URLSearchParams(window.location.search);
        const recipeId = params.get('recipe');
        if (recipeId) {
            const card = document.getElementById(recipeId);
            if (card?.dataset.countryHidden) {
                const modal = document.getElementById('recipeModal');
                if (modal) { modal.style.display = 'none'; document.body.style.overflow = 'auto'; }
                if (typeof showToast === 'function' && !toasted) { toasted = true; showToast('هذا المحتوى غير متاح حالياً', 'info'); }
            }
        }
    }
})();

(async function renderAddedRecipes() {
    const grid = document.querySelector('.foods-grid');
    if (!grid) return;
    try {
        const res = await fetch('https://sofrh-1.onrender.com/added-content');
        if (!res.ok) return;
        const { recipes = [] } = await res.json();
        if (!recipes.length) return;
        let names = {};
        try {
            const t = await (await fetch('/plan/plan.js')).text();
            const m = t.match(/const\s+countries\s*=\s*(\[[\s\S]*?\]);/);
            (m ? JSON.parse(m[1]) : []).forEach(c => { names[c.id] = c.nameAr; });
        } catch (_) {}
        const heart = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
        recipes.forEach(r => {
            const id = `db-recipe-${r.id}`;
            if (document.getElementById(id)) return;
            const card = document.createElement('div');
            card.className = 'foods-card';
            card.id = id;
            card.setAttribute('data-region', r.category || 'main-foods');
            card.setAttribute('data-country', names[r.country_slug] || r.country_slug || '');
            const save = document.createElement('button');
            save.type = 'button'; save.className = 'save-btn'; save.setAttribute('aria-label', 'حفظ في المفضلة'); save.innerHTML = heart;
            save.addEventListener('click', () => saveItem('recipe', id, r.title || '', r.image_url || ''));
            const btn = document.createElement('button');
            btn.className = 'recipes-item';
            const data = { title: r.title, img: r.image_url, ingredients: r.ingredients, spices: r.spices, sauces: r.sauces, steps: r.steps };
            Object.entries(data).forEach(([k, v]) => btn.setAttribute('data-' + k, v || ''));
            btn.addEventListener('click', () => openRecipeFromData(btn));
            const head = document.createElement('div'); head.className = 'recipes-head';
            const img = document.createElement('img'); img.loading = 'lazy'; img.src = window.sfThumb ? sfThumb(r.image_url, 480) : r.image_url || ''; img.alt = (r.title || '').split('–')[0].trim();
            const nm = document.createElement('span'); nm.textContent = r.title || '';
            const badge = document.createElement('span'); badge.className = 'country-badge';
            if (r.country_slug) badge.textContent = '📍 ' + (names[r.country_slug] || r.country_slug);
            head.append(img, nm, badge);
            const arrow = document.createElement('span'); arrow.className = 'arrow'; arrow.textContent = 'الوصفة ←';
            btn.append(head, arrow);
            card.append(save, btn);
            grid.append(card);
        });
        if (typeof applySearchAndFilter === 'function') applySearchAndFilter();
    } catch (_) {}
})();
