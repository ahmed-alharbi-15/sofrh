const searchInput = document.getElementById("searchInput");
const filterBtns = document.querySelectorAll(".filter-buttons button");
const cards = document.querySelectorAll(".country-card");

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
    const inCountry = showCityHits();
    cards.forEach((card) => {
        const name = normalizeArabic(card.querySelector("h1")?.textContent || "");
        const region = card.getAttribute("data-region") || "";
        const matchesSearch = name.includes(query) || inCountry.has(cardId(card));
        const matchesFilter = activeFilter === "all" || region === activeFilter;
        card.style.display = (matchesSearch && matchesFilter) ? "block" : "none";
    });
}

if (searchInput) searchInput.addEventListener("input", applySearchAndFilter);

// --- البحث بالمدن: تطلع المدن فوق الدول، ودولتها تبقى ظاهرة تحتها ---
let cityState = "";   // "" ما بدأ، "loading"، "ready"
const cardPath = (card) => ((card.getAttribute("onclick") || "").match(/'(\/countries\/[^']+)'/) || [])[1] || "";
function cardId(card) { return cardPath(card).split("/").pop(); }
const cardOpen = (card) => !card.classList.contains("coming-soon") && !card.classList.contains("in-development");

async function loadCityIndex() {
    cityState = "loading";
    if (!localStorage.getItem("sfr_cstatus_v1")) await Promise.race([countryStatusesReady, new Promise((ok) => setTimeout(ok, 4000))]);
    const open = [...cards].filter(cardOpen).map((c) => ({ id: cardId(c), path: cardPath(c), name: c.querySelector("h1").textContent.trim() })).filter((c) => c.id);
    try { await sfCities.load(open, applySearchAndFilter); } catch (_) {}
    cityState = "ready";
    applySearchAndFilter();
}

// يرسم المدن المطابقة ويرجع دولها
function showCityHits() {
    const grid = document.querySelector(".countries-grid"), typed = (searchInput?.value || "").trim();
    if (!grid || !window.sfCities) return new Set();
    let box = document.getElementById("cityHits");
    if (typed.length < 2) { if (box) box.hidden = true; return new Set(); }
    if (!cityState) loadCityIndex();
    const openIds = new Set([...cards].filter(cardOpen).map(cardId));
    const hits = sfCities.find(typed).filter((c) => openIds.has(c.id));
    if (!box) {
        box = document.createElement("section");
        box.id = "cityHits";
        box.className = "city-hits";
        box.setAttribute("aria-live", "polite");
        box.addEventListener("click", (e) => {
            const b = e.target.closest("[data-ref]");
            if (b) sfAiPlan.openCity(b.dataset.ref, b.dataset.path);
        });
        grid.before(box);
    }
    const q = normalizeArabic(typed);
    const none = !hits.length && ![...cards].some((c) => normalizeArabic(c.querySelector("h1")?.textContent || "").includes(q));
    box.hidden = !hits.length && !none;
    box.textContent = "";
    if (hits.length) {
        const h = document.createElement("h2"), row = document.createElement("div");
        h.textContent = "المدن";
        row.className = "city-hits-row";
        hits.slice(0, 12).forEach((c) => {
            const b = document.createElement("button"), img = new Image(), tx = document.createElement("span");
            b.type = "button";
            b.className = "city-hit";
            b.dataset.ref = c.ref;
            b.dataset.path = c.path;
            img.alt = "";
            img.onerror = () => img.remove();
            img.src = sfThumb(c.img, 200);
            tx.append(Object.assign(document.createElement("b"), { textContent: c.name }), Object.assign(document.createElement("small"), { textContent: c.country }));
            b.append(img, tx);
            row.append(b);
        });
        box.append(h, row);
    } else if (none) {
        const p = document.createElement("p");
        p.textContent = cityState === "ready" ? `ما لقينا «${typed}». جرّب اسم دولة أو مدينة ثانية.` : "نبحث في المدن…";
        box.append(p);
    }
    return new Set(hits.map((c) => c.id));
}

filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeFilter = btn.getAttribute("data-filter") || "all";
        applySearchAndFilter();
    });
});

// --- City Modal ---
// --- 📍 موقع فعاليات المدن على خرائط قوقل ---
// الدول اللي أماكنها تفتح على الخريطة (المفتاح = اسم ملف الدولة، القيمة = اسمها بالإنجليزي)
// كل القارات (١٩٤ دولة) — أي دولة جديدة تنضاف هنا
const MAP_LINK_COUNTRIES = {
    afghanistan: "Afghanistan",
    albania: "Albania",
    algeria: "Algeria",
    andorra: "Andorra",
    angola: "Angola",
    antiguabarbuda: "Antigua and Barbuda",
    argentina: "Argentina",
    armenia: "Armenia",
    australia: "Australia",
    austria: "Austria",
    azerbaijan: "Azerbaijan",
    bahamas: "Bahamas",
    bahrain: "Bahrain",
    bangladesh: "Bangladesh",
    barbados: "Barbados",
    belarus: "Belarus",
    belgium: "Belgium",
    belize: "Belize",
    benin: "Benin",
    bhutan: "Bhutan",
    bolivia: "Bolivia",
    bosnia: "Bosnia and Herzegovina",
    botswana: "Botswana",
    brazil: "Brazil",
    brunei: "Brunei",
    bulgaria: "Bulgaria",
    burkinafaso: "Burkina Faso",
    burundi: "Burundi",
    cambodia: "Cambodia",
    cameroon: "Cameroon",
    canada: "Canada",
    capeverde: "Cape Verde",
    centralafricanrepublic: "Central African Republic",
    chad: "Chad",
    chile: "Chile",
    china: "China",
    colombia: "Colombia",
    comoros: "Comoros",
    congo: "Republic of Congo",
    cookislands: "Cook Islands",
    costarica: "Costa Rica",
    croatia: "Croatia",
    cuba: "Cuba",
    cyprus: "Cyprus",
    czechrepublic: "Czech Republic",
    democraticrepubliccongo: "Democratic Republic of the Congo",
    denmark: "Denmark",
    djibouti: "Djibouti",
    dominica: "Dominica",
    dominican: "Dominican Republic",
    ecuador: "Ecuador",
    egypt: "Egypt",
    elsalvador: "El Salvador",
    equatorialguinea: "Equatorial Guinea",
    eritrea: "Eritrea",
    estonia: "Estonia",
    eswatini: "Eswatini",
    ethiopia: "Ethiopia",
    fiji: "Fiji",
    finland: "Finland",
    france: "France",
    frenchpolynesia: "French Polynesia",
    gabon: "Gabon",
    gambia: "Gambia",
    georgia: "Georgia",
    germany: "Germany",
    ghana: "Ghana",
    greece: "Greece",
    grenada: "Grenada",
    guatemala: "Guatemala",
    guinea: "Guinea",
    guineabissau: "Guinea-Bissau",
    guyana: "Guyana",
    haiti: "Haiti",
    honduras: "Honduras",
    hungary: "Hungary",
    iceland: "Iceland",
    india: "India",
    indonesia: "Indonesia",
    iran: "Iran",
    iraq: "Iraq",
    ireland: "Ireland",
    italy: "Italy",
    ivorycoast: "Ivory Coast",
    jamaica: "Jamaica",
    japan: "Japan",
    jordan: "Jordan",
    kazakhstan: "Kazakhstan",
    kenya: "Kenya",
    kiribati: "Kiribati",
    korea: "South Korea",
    kosovo: "Kosovo",
    kuwait: "Kuwait",
    kyrgyzstan: "Kyrgyzstan",
    laos: "Laos",
    latvia: "Latvia",
    lebanon: "Lebanon",
    lesotho: "Lesotho",
    liberia: "Liberia",
    libya: "Libya",
    liechtenstein: "Liechtenstein",
    lithuania: "Lithuania",
    luxembourg: "Luxembourg",
    madagascar: "Madagascar",
    malawi: "Malawi",
    malaysia: "Malaysia",
    maldives: "Maldives",
    mali: "Mali",
    malta: "Malta",
    marshallislands: "Marshall Islands",
    mauritania: "Mauritania",
    mauritius: "Mauritius",
    mexico: "Mexico",
    micronesia: "Micronesia",
    moldova: "Moldova",
    monaco: "Monaco",
    mongolia: "Mongolia",
    montenegro: "Montenegro",
    moroco: "Morocco",
    mozambique: "Mozambique",
    myanmar: "Myanmar",
    namibia: "Namibia",
    nauru: "Nauru",
    nepal: "Nepal",
    netherlands: "Netherlands",
    newzealand: "New Zealand",
    nicaragua: "Nicaragua",
    niger: "Niger",
    nigeria: "Nigeria",
    northkorea: "North Korea",
    northmacedonia: "North Macedonia",
    norway: "Norway",
    oman: "Oman",
    pakistan: "Pakistan",
    palau: "Palau",
    palestine: "Palestine",
    panama: "Panama",
    papuanewguinea: "Papua New Guinea",
    paraguay: "Paraguay",
    peru: "Peru",
    philippines: "Philippines",
    poland: "Poland",
    portugal: "Portugal",
    puertorico: "Puerto Rico",
    qatar: "Qatar",
    romania: "Romania",
    russia: "Russia",
    rwanda: "Rwanda",
    samoa: "Samoa",
    sanmarino: "San Marino",
    saotomeprincipe: "Sao Tome and Principe",
    saudi: "Saudi Arabia",
    senegal: "Senegal",
    serbia: "Serbia",
    seychelles: "Seychelles",
    sierraleone: "Sierra Leone",
    singapore: "Singapore",
    slovakia: "Slovakia",
    slovenia: "Slovenia",
    solomonislands: "Solomon Islands",
    somalia: "Somalia",
    southafrica: "South Africa",
    southsudan: "South Sudan",
    spain: "Spain",
    srilanka: "Sri Lanka",
    stkittsnevis: "Saint Kitts and Nevis",
    stlucia: "Saint Lucia",
    stvincentgrenadines: "Saint Vincent and the Grenadines",
    sudan: "Sudan",
    suriname: "Suriname",
    sweden: "Sweden",
    switzerland: "Switzerland",
    syria: "Syria",
    tajikistan: "Tajikistan",
    tanzania: "Tanzania",
    thailand: "Thailand",
    timorleste: "Timor-Leste",
    togo: "Togo",
    tonga: "Tonga",
    trinidad: "Trinidad and Tobago",
    tunisia: "Tunisia",
    turkey: "Turkey",
    turkmenistan: "Turkmenistan",
    tuvalu: "Tuvalu",
    uae: "United Arab Emirates",
    uganda: "Uganda",
    uk: "United Kingdom",
    ukraine: "Ukraine",
    uruguay: "Uruguay",
    usa: "United States",
    uzbekistan: "Uzbekistan",
    vanuatu: "Vanuatu",
    vaticancity: "Vatican City",
    venezuela: "Venezuela",
    vietnam: "Vietnam",
    yemen: "Yemen",
    zambia: "Zambia",
    zimbabwe: "Zimbabwe"
};

function currentCountryId() {
    const m = location.pathname.match(/\/countries\/(?:country\/)?[^/]+\/([^/.]+)/);
    return m ? m[1] : '';
}

const stripEmoji = t => (t || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();

// يبني رابط بحث: اسم المكان (عربي + إنجليزي) + المدينة + الدولة
function mapsSearchUrl(item, cityName, countryEn) {
    const clean = stripEmoji;
    // الاسم بالعربي والإنجليزي مع بعض (إذا الاثنين موجودين) عشان قوقل يلقاه بأي واحد منهم
    const parts = clean(item).split(/\s+[–-]\s+/).map(x => x.trim()).filter(Boolean);
    const place = parts.join(' ');
    const cityParts = clean(cityName).split(/\s+[–-]\s+/);
    const city = cityParts[1] || cityParts[0] || '';
    const query = [place, city, countryEn].filter(Boolean).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
}

function ensureMapTagStyle() {
    if (document.getElementById('sf-map-tag-style')) return;
    const st = document.createElement('style');
    st.id = 'sf-map-tag-style';
    st.textContent =
        '.ingredients-tags a.map-tag{font-size:13px;background:var(--surface2);color:var(--ink);padding:6px 12px;' +
        'border-radius:8px;line-height:1.5;text-decoration:none;display:inline-flex;align-items:center;gap:6px;' +
        'border:1px solid transparent;transition:border-color .2s}' +
        '.ingredients-tags a.map-tag:hover{border-color:#F28500}' +
        '.ingredients-tags a.map-tag .pin{font-size:12px;background:none;padding:0}' +
        '#cityModal p.map-hint{font-size:13px;line-height:1.5;color:var(--ink3);margin:4px 0 0}';
    document.head.appendChild(st);
}

function openCityModal(cite) {
    const modal = document.getElementById("cityModal");
    if (!modal) return;

    sfFullImg(document.getElementById("modalCityImg"), cite.querySelector("img")?.currentSrc, cite.dataset.img || "");
    document.getElementById("modalCityName").textContent = cite.dataset.name || "";
    document.getElementById("modalCityDesc").textContent = cite.dataset.desc || "";

    const countryEn = MAP_LINK_COUNTRIES[currentCountryId()];
    const cityName = cite.dataset.name || "";

    const fillTags = (id, raw, withMap) => {
        const box = document.getElementById(id);
        if (!box) return;
        box.innerHTML = "";
        (raw || "").split("|").map(x => x.trim()).filter(Boolean).forEach(item => {
            if (withMap && countryEn) {
                // المكان يصير رابط يفتح موقعه في خرائط قوقل
                ensureMapTagStyle();
                const a = document.createElement("a");
                a.className = "map-tag";
                a.href = mapsSearchUrl(item, cityName, countryEn);
                a.target = "_blank";
                a.rel = "noopener";
                a.title = "افتح الموقع في خرائط قوقل";
                const pin = document.createElement("span");
                pin.className = "pin";
                pin.textContent = "📍";
                a.appendChild(pin);
                a.appendChild(document.createTextNode(stripEmoji(item)));
                box.appendChild(a);
                return;
            }
            const span = document.createElement("span");
            span.textContent = item;
            box.appendChild(span);
        });
    };

    fillTags("modalCityHistoric", cite.dataset.historic, true);
    fillTags("modalCityRestaurants", cite.dataset.restaurants, true);
    fillTags("modalCityCafes", cite.dataset.cafes, true);
    fillTags("modalCityEvents", cite.dataset.events, true);

    // سطر توضيحي واحد فوق القوائم (يطلع بس للدول اللي فيها مواقع)
    const firstList = document.getElementById("modalCityHistoric");
    let hint = document.getElementById("modalMapHint");
    if (countryEn && !hint && firstList) {
        hint = document.createElement("p");
        hint.id = "modalMapHint";
        hint.className = "map-hint";
        hint.textContent = "اضغط على أي مكان أو فعالية ويفتح لك موقعه على الخريطة";
        const heading = firstList.previousElementSibling;
        firstList.parentNode.insertBefore(hint, heading && heading.tagName === "H4" ? heading : firstList);
    }
    if (hint) hint.style.display = countryEn ? "" : "none";

    modal.style.display = "block";
    document.body.style.overflow = "hidden";
}

function closeCityModal(e) {
    const modal = document.getElementById("cityModal");
    if (!modal) return;
    const content = modal.querySelector(".modal-content");
    if (!content.contains(e.target) || e.target.classList.contains("modal-close")) {
        modal.style.display = "none";
        document.body.style.overflow = "auto";
    }
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        const modal = document.getElementById("cityModal");
        if (modal?.style.display === "block") {
            modal.style.display = "none";
            document.body.style.overflow = "auto";
        }
    }
});

// --- Recipe Modal ---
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

function gramsToCups(value) { return value / 250; }
function formatCups(value) {
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

const noCupsFor = [
    "لحم", "دجاج", "سمك", "سلمون", "تونة", "روبيان", "جمبري", "فيليه", "ستيك", "مفروم", "كبدة",
    "بصل", "ثوم", "طماطم", "بطاطس", "جزر", "كوسة", "باذنجان", "فلفل", "خيار", "خس", "سبانخ",
    "بروكلي", "قرنبيط", "فطر", "فاصوليا", "بازلاء", "ملفوف", "ذرة", "كرفس", "شمندر", "جرجير",
    "تفاح", "موز", "برتقال", "فراولة", "عنب", "مانجا", "أناناس", "رمان", "كيوي", "تمر", "تين",
    "خوخ", "كمثرى", "بطيخ", "شمام", "ليمون", "نودلز", "بيض", "فطر", "فول", "بسكوت", "عدس", "حلبة", "لوز", "بلح", "حبار", "كزبرة", "بط", "سلطعون", "ثلج", "شعيرية"
];

function isNoCupItem(name = "") {
    return noCupsFor.some(word => name.includes(word));
}

const noSpoonsFor = ["فطر", "بيض", "بصل", "ثوم", "حلبة", "كزبرة"];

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

const servBtns = document.querySelectorAll(".serv-btn");

function setActiveServBtn(mult) {
    servBtns.forEach(b => b.classList.remove("active"));
    const btn = [...servBtns].find(b => Number(b.dataset.multiplier) === mult);
    if (btn) btn.classList.add("active");
}

servBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const mult = Number(btn.dataset.multiplier) || 1;
        setActiveServBtn(mult);
        renderList("modalIngredients", baseIngredients, mult);
        renderList("modalSpices", baseSpices, mult);
    });
});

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

window.openRecipeFromData = function (btn) {
    const card = btn.closest(".foods-card");
    const region = card?.getAttribute("data-region") || "";

    const servingsBox = document.querySelector(".servings-box");
    if (servingsBox) servingsBox.style.display = (region === "main-foods") ? "flex" : "none";

    const title = btn.dataset.title || "وصفة";
    const img = btn.dataset.img || "";

    const titleEl = document.getElementById("modalTitle");
    const imgEl = document.getElementById("modalImg");

    if (titleEl) titleEl.textContent = title;
    if (imgEl) {
        imgEl.src = img;
        imgEl.alt = title;
        imgEl.style.display = img ? "block" : "none";
    }

    const ingredientsRaw = btn.dataset.ingredients || "";
    const spicesRaw = btn.dataset.spices || "";
    const saucesRaw = btn.dataset.sauces || "";
    const stepsRaw = btn.dataset.steps || "";

    baseIngredients = parseTriples(ingredientsRaw);
    baseSpices = parseTriples(spicesRaw);

    setActiveServBtn(1);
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
    // فتح الوصفة من URL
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

    // فتح المدينة من URL
    const cityId = params.get("city");
    if (cityId) {
        const cites = document.querySelectorAll(".cite");
        cites.forEach(cite => {
            const saveBtn = cite.querySelector(".save-btn");
            const onclickAttr = saveBtn?.getAttribute("onclick") || "";
            if (onclickAttr.includes(cityId)) {
                openCityModal(cite);
                cite.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        });
    }
});

// --- حفظ آخر فلتر قارة ---
document.querySelectorAll('.filter-buttons button').forEach(btn => {
    btn.addEventListener('click', () => {
        sessionStorage.setItem('lastContinent', btn.getAttribute('data-filter'));
    });
});

// --- استرجاع آخر فلتر قارة عند تحميل الصفحة ---
document.addEventListener('DOMContentLoaded', () => {
    const lastContinent = sessionStorage.getItem('lastContinent');
    if (lastContinent) {
        const btn = document.querySelector(`.filter-buttons button[data-filter="${lastContinent}"]`);
        if (btn) {
            btn.click();
            const section = document.getElementById(lastContinent);
            if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
});


// ── تطبيق حالة الدول وصورها — يقرأ من /countries/status ──────────────────
const countryStatusesReady = (async function applyCountryStatuses() {
    if (!document.querySelector('.country-card')) return;

    const SOON    = 'https://res.cloudinary.com/dqe6mmkzz/image/upload/v1792593486/soon.png';
    const UPGRADE = 'https://res.cloudinary.com/dqe6mmkzz/image/upload/v1793163185/Upgrade.jpg';
    const API     = 'https://sofrh-1.onrender.com';
    const CACHE_K = 'sfr_cstatus_v1';

    function applyMap(statusMap) {
        document.querySelectorAll('.country-card').forEach(card => {
            const onclick = card.getAttribute('onclick') || '';
            const idMatch = onclick.match(/\/([^/'"?#]+?)(?:\.html)?['"?#]/);
            if (!idMatch) return;
            const cid  = idMatch[1];
            const info = statusMap[cid];
            const status = info?.status || (card.classList.contains('coming-soon') ? 'coming_soon' : 'active');
            const img  = card.querySelector('img');
            if (img && (status !== 'active' || info?.image_url)) img.removeAttribute('srcset');

            if (status === 'coming_soon') {
                card.classList.add('coming-soon');
                card.classList.remove('in-development');
                card.style.pointerEvents = 'none';
                if (img) img.src = SOON;
            } else if (status === 'in_development') {
                card.classList.add('in-development');
                card.classList.remove('coming-soon');
                card.style.pointerEvents = 'none';
                if (img) img.src = UPGRADE;
            } else {
                card.classList.remove('coming-soon', 'in-development');
                card.style.pointerEvents = '';
                if (info?.image_url && img) {
                    img.src = window.sfThumb ? sfThumb(info.image_url, 600) : info.image_url;
                    img.dataset.img  = info.image_url;
                    card.dataset.img = info.image_url;
                    const saveBtn = card.querySelector('.save-btn');
                    if (saveBtn) {
                        const oc = saveBtn.getAttribute('onclick') || '';
                        const fixed = oc.replace(
                            /saveItem\(([^,]+,[^,]+,[^,]+,)[^)]+\)/,
                            (_, prefix) => `saveItem(${prefix}'${info.image_url}')`
                        );
                        if (fixed !== oc) saveBtn.setAttribute('onclick', fixed);
                    }
                }
            }
        });

        // رتّب: النشطة أولاً ثم المخفية
        const grid = document.querySelector('.countries-grid');
        if (grid) {
            const allCards = Array.from(grid.children).filter(el => el.classList.contains('country-card'));
            const active   = allCards.filter(c => !c.classList.contains('coming-soon') && !c.classList.contains('in-development'));
            const inactive = allCards.filter(c =>  c.classList.contains('coming-soon') ||  c.classList.contains('in-development'));
            [...active, ...inactive].forEach(c => grid.appendChild(c));
        }
    }

    // ── no-flash: طبّق الكاش فوراً ────────────────────────────────────────
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE_K) || 'null');
        if (cached) applyMap(cached);
    } catch (_) {}

    // ── جيب من الـ API وحدّث ─────────────────────────────────────────────
    let statusMap = {};
    try {
        const res = await fetch(`${API}/countries/status`);
        if (res.ok) {
            const list = await res.json();
            list.forEach(item => { statusMap[item.id] = item; });
            try { localStorage.setItem(CACHE_K, JSON.stringify(statusMap)); } catch(_) {}
        }
    } catch (_) { /* لو الـ API فشل، الصور تبقى كما هي */ }

    if (Object.keys(statusMap).length) applyMap(statusMap);

    // ── تطبيق overrides القارة ────────────────────────────────────────────
    const contOv = {};
    Object.values(statusMap).forEach(item => { if (item.continent) contOv[item.id] = item.continent; });
    if (!Object.keys(contOv).length) {
        try { Object.assign(contOv, JSON.parse(localStorage.getItem('sfr_cont_v1') || '{}')); } catch(_) {}
    }
    if (Object.keys(contOv).length) {
        document.querySelectorAll('.country-card').forEach(card => {
            const onclick = card.getAttribute('onclick') || '';
            const idMatch = onclick.match(/\/([^/'"?#]+?)(?:\.html)?['"?#]/);
            if (!idMatch) return;
            const cid = idMatch[1];
            if (contOv[cid]) card.setAttribute('data-region', contOv[cid].replace(/_/g,'-'));
        });
        applySearchAndFilter();
    }
})();



(async function renderAddedCities() {
    const grid = document.querySelector('.cities-grid');
    if (!grid) return;
    const page = (location.pathname.split('/').pop() || '').replace('.html', '');
    const alias = { moroco: 'morocco', srilanka: 'sri-lanka', southafrica: 'south-africa' };
    const slugs = [page, alias[page]].filter(Boolean);
    try {
        const res = await fetch('https://sofrh-1.onrender.com/added-content');
        if (!res.ok) return;
        const { cities = [] } = await res.json();
        const heart = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
        cities.filter(c => slugs.includes(c.country_slug)).forEach(c => {
            const id = c.slug || `db-city-${c.id}`;
            if (document.querySelector(`.cite[data-db-id="${c.id}"]`)) return;
            const cite = document.createElement('div');
            cite.className = 'cite';
            cite.setAttribute('data-db-id', c.id);
            const data = { name: c.name, img: c.image_url, desc: c.description, historic: c.historic, restaurants: c.restaurants, cafes: c.cafes, events: c.events_list };
            Object.entries(data).forEach(([k, v]) => cite.setAttribute('data-' + k, v || ''));
            cite.addEventListener('click', () => openCityModal(cite));
            const save = document.createElement('button');
            save.type = 'button'; save.className = 'save-btn'; save.setAttribute('aria-label', 'حفظ في المفضلة'); save.innerHTML = heart;
            save.addEventListener('click', ev => { ev.stopPropagation(); saveItem('city', id, (c.name || '').split('–')[0].trim(), c.image_url || ''); });
            const img = document.createElement('img'); img.className = 'cite-img'; img.src = window.sfThumb ? sfThumb(c.image_url, 600) : c.image_url || ''; img.alt = (c.name || '').split('–')[0].trim();
            const nm = document.createElement('span'); nm.className = 'name'; nm.textContent = c.name || '';
            const info = document.createElement('p'); info.className = 'info'; info.textContent = c.description || '';
            const more = document.createElement('button'); more.className = 'cite-btn'; more.textContent = 'تفاصيل';
            more.addEventListener('click', ev => { ev.stopPropagation(); openCityModal(cite); });
            cite.append(save, img, nm, info, more);
            grid.append(cite);
        });
    } catch (_) {}
})();

// --- أكلات وفعاليات صفحة الدولة: كرتها ينفتح هنا بمكانه (نفس كرت الخطة والملف الشخصي) بدون ما ننتقل لصفحتها ---
(function openCardsInPlace() {
    const hit = (target) => {
        const card = target.closest?.('.foods, .event');
        const link = card?.querySelector('a.for-more-btn, a.event-btn');
        if (!link) return null;
        const q = new URL(link.href, location.origin).searchParams;
        const type = q.get('recipe') ? 'recipe' : q.get('event') ? 'event' : '';
        return type ? { type, ref: q.get(type) } : null;
    };
    document.addEventListener('click', (e) => {
        // فتح في تبويب جديد (Ctrl / الزر الأوسط) يبقى زي ما هو
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || !window.sfAiPlan) return;
        const found = hit(e.target);
        if (!found) return;
        e.preventDefault();
        e.stopPropagation();
        sfAiPlan.openDetail(found.type, found.ref);
    }, true);
    // نجهّز البيانات أول ما يقرّب من الكرت عشان يفتح أسرع
    document.addEventListener('pointerover', (e) => {
        const found = window.sfAiPlan && hit(e.target);
        if (found) sfAiPlan.warmUp(found.type);
    }, { passive: true });
})();
