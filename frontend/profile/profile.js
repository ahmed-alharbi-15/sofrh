// التوكن يُرسل هنا صراحة لأن auth.js محمّل بـ defer في هذي الصفحة (يشتغل بعد هذا الملف)
function sfAuthHeaders(extra) {
    const token = localStorage.getItem('safraToken');
    return Object.assign({}, extra || {}, token ? { Authorization: 'Bearer ' + token } : {});
}

// خريطة الدول
const countryContinent = {
    saudi: 'asia', uae: 'asia', qatar: 'asia', kuwait: 'asia', bahrain: 'asia', oman: 'asia',
    jordan: 'asia', lebanon: 'asia', syria: 'asia', iraq: 'asia', yemen: 'asia', palestine: 'asia', israel: 'asia',
    turkey: 'asia', iran: 'asia', armenia: 'asia', azerbaijan: 'asia', georgia: 'asia',
    india: 'asia', pakistan: 'asia', bangladesh: 'asia', srilanka: 'asia', maldives: 'asia', nepal: 'asia', bhutan: 'asia', afghanistan: 'asia',
    china: 'asia', japan: 'asia', korea: 'asia', north_korea: 'asia', taiwan: 'asia', mongolia: 'asia', hongkong: 'asia', macau: 'asia',
    vietnam: 'asia', thailand: 'asia', malaysia: 'asia', indonesia: 'asia', philippines: 'asia', singapore: 'asia', cambodia: 'asia', myanmar: 'asia', laos: 'asia', brunei: 'asia', timor_leste: 'asia',
    kazakhstan: 'asia', uzbekistan: 'asia', turkmenistan: 'asia', kyrgyzstan: 'asia', tajikistan: 'asia',
    france: 'europe', germany: 'europe', italy: 'europe', spain: 'europe', portugal: 'europe', uk: 'europe', ireland: 'europe', netherlands: 'europe',
    belgium: 'europe', luxembourg: 'europe', switzerland: 'europe', austria: 'europe', liechtenstein: 'europe', monaco: 'europe', andorra: 'europe',
    sweden: 'europe', norway: 'europe', denmark: 'europe', finland: 'europe', iceland: 'europe', estonia: 'europe', latvia: 'europe', lithuania: 'europe',
    greece: 'europe', croatia: 'europe', kosovo: 'europe', slovenia: 'europe', serbia: 'europe', bosnia: 'europe', montenegro: 'europe', albania: 'europe', north_macedonia: 'europe', northmacedonia: 'europe', malta: 'europe', cyprus: 'europe', san_marino: 'europe', sanmarino: 'europe', vatican: 'europe', vaticancity: 'europe',
    poland: 'europe', czechia: 'europe', czechrepublic: 'europe', slovakia: 'europe', hungary: 'europe', romania: 'europe', bulgaria: 'europe', moldova: 'europe', ukraine: 'europe', belarus: 'europe', russia: 'europe',
    egypt: 'africa', moroco: 'africa', tunisia: 'africa', algeria: 'africa', libya: 'africa', sudan: 'africa', mauritania: 'africa',
    ethiopia: 'africa', kenya: 'africa', tanzania: 'africa', uganda: 'africa', rwanda: 'africa', burundi: 'africa', somalia: 'africa', djibouti: 'africa', eritrea: 'africa', south_sudan: 'africa', madagascar: 'africa', mozambique: 'africa', zimbabwe: 'africa', zambia: 'africa', malawi: 'africa',
    nigeria: 'africa', ghana: 'africa', senegal: 'africa', ivory_coast: 'africa', mali: 'africa', burkina_faso: 'africa', niger: 'africa', guinea: 'africa', sierra_leone: 'africa', liberia: 'africa', togo: 'africa', benin: 'africa', gambia: 'africa', guinea_bissau: 'africa', cape_verde: 'africa',
    cameroon: 'africa', chad: 'africa', car: 'africa', congo: 'africa', drc: 'africa', gabon: 'africa', equatorial_guinea: 'africa', seychelles: 'africa',
    southafrica: 'africa', namibia: 'africa', botswana: 'africa', lesotho: 'africa', swaziland: 'africa', angola: 'africa', mauritius: 'africa', comoros: 'africa',
    usa: 'north-america', canada: 'north-america', mexico: 'north-america', cuba: 'north-america', jamaica: 'north-america', haiti: 'north-america',
    dominican_republic: 'north-america', puerto_rico: 'north-america', costa_rica: 'north-america', costarica: 'north-america', panama: 'north-america', guatemala: 'north-america',
    honduras: 'north-america', el_salvador: 'north-america', elsalvador: 'north-america', nicaragua: 'north-america', belize: 'north-america', trinidad: 'north-america', bahamas: 'north-america', barbados: 'north-america', antiguabarbuda: 'north-america', dominica: 'north-america', dominican: 'north-america', grenada: 'north-america', stkittsnevis: 'north-america', stlucia: 'north-america', stvincentgrenadines: 'north-america', puertorico: 'north-america',
    brazil: 'south-america', argentina: 'south-america', colombia: 'south-america', peru: 'south-america', chile: 'south-america', venezuela: 'south-america',
    ecuador: 'south-america', bolivia: 'south-america', uruguay: 'south-america', paraguay: 'south-america', guyana: 'south-america', suriname: 'south-america',
    australia: 'oceania', newzealand: 'oceania', fiji: 'oceania', papuanewguinea: 'oceania', solomonislands: 'oceania', vanuatu: 'oceania', samoa: 'oceania', tonga: 'oceania', kiribati: 'oceania', tuvalu: 'oceania', nauru: 'oceania', palau: 'oceania', micronesia: 'oceania', marshallislands: 'oceania', frenchpolynesia: 'oceania', cookislands: 'oceania',
    'sri-lanka': 'asia',
};

const currentUser = JSON.parse(localStorage.getItem("safraUser"));
if (!currentUser) {
    window.location.href = "/login";
} else {
    document.getElementById("profileName").textContent = currentUser.name;
    document.getElementById("profileEmail").textContent = currentUser.email;
    const savedAvatar = localStorage.getItem("safraAvatar");
    const avatarSrc = currentUser.avatar || savedAvatar || null;
    if (avatarSrc) {
        document.getElementById("profileAvatar").src = avatarSrc;
        const navAvatar = document.getElementById("userAvatar");
        if (navAvatar) navAvatar.src = avatarSrc;
    }
    if (document.getElementById("settingsName")) document.getElementById("settingsName").value = currentUser.name || "";
    if (document.getElementById("settingsEmail")) document.getElementById("settingsEmail").value = currentUser.email || "";
    if (document.getElementById("settingsPhone")) document.getElementById("settingsPhone").value = currentUser.phone || "";
}

// تغيير الصورة
const avatarInput = document.getElementById("avatarInput");
if (avatarInput) {
    avatarInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        // نفس شروط السيرفر: JPG / PNG / WEBP وحدها 5 ميجا
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            showToast("ارفع صورة JPG أو PNG أو WEBP", "error"); e.target.value = ""; return;
        }
        if (file.size > 5 * 1024 * 1024) {
            showToast("الصورة كبيرة، الحد 5 ميجا", "error"); e.target.value = ""; return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target.result;
            document.getElementById("profileAvatar").src = base64;
            const navAvatar = document.getElementById("userAvatar");
            if (navAvatar) navAvatar.src = base64;
            localStorage.setItem("safraAvatar", base64);
            const user = JSON.parse(localStorage.getItem("safraUser"));
            user.avatar = base64;
            localStorage.setItem("safraUser", JSON.stringify(user));
        };
        reader.readAsDataURL(file);

        const user = JSON.parse(localStorage.getItem("safraUser"));
        const formData = new FormData();
        formData.append("file", file);
        try {
            const response = await fetch(`https://sofrh-1.onrender.com/upload-avatar`, {
                method: "POST",
                headers: sfAuthHeaders(),
                body: formData
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok && data.status === "success" && data.url) {
                user.avatar = data.url;
                localStorage.setItem("safraUser", JSON.stringify(user));
                localStorage.setItem("safraAvatar", data.url);
                showToast("تم حفظ الصورة بنجاح ✨", "success");
            } else {
                showToast(data.detail || data.message || "تم الحفظ محلياً فقط", "info");
            }
        } catch (error) {
            showToast("تم الحفظ محلياً فقط", "info");
        }
    });
}

// التنقل بين الأقسام
document.querySelectorAll(".profile-nav a, .profile-mobile-nav a").forEach(link => {
    link.addEventListener("click", (e) => {
        e.preventDefault();
        document.querySelectorAll(".profile-nav a, .profile-mobile-nav a").forEach(a => a.classList.remove("active"));
        document.querySelectorAll(".fav-section").forEach(s => s.classList.remove("active"));
        link.classList.add("active");
        const section = link.getAttribute("data-section");
        document.getElementById(`section-${section}`).classList.add("active");
    });
});

function getCountryLink(id) {
    const fileId = ({
        'sri-lanka': 'srilanka', 'south-africa': 'southafrica',
        // مدن معرّفها ما يبدأ باسم ملف دولتها
        philippine: 'philippines', tyrkey: 'turkey', 'ari-atoll': 'maldives', puno: 'peru', ica: 'peru',
        antigua: 'antiguabarbuda', stkitts: 'stkittsnevis', stvincent: 'stvincentgrenadines',
    })[id] || id;
    const africa = ['ivorycoast','capeverde','burkinafaso','centralafricanrepublic','democraticrepubliccongo','eswatini','guineabissau','southsudan','equatorialguinea','saotomeprincipe','sierraleone','southafrica'];
    const continent = countryContinent[id] || countryContinent[fileId] || (africa.includes(fileId) ? 'africa' : 'asia');
    return `/countries/${continent}/${fileId}`;
}

const typeLinks = {
    event: (item) => `/events?event=${item.id}`,
    recipe: (item) => `/recipes?recipe=${item.id}`,
    country: (item) => getCountryLink(item.id),
    city: (item) => {
        const countryId = item.id.split('_')[0];
        return getCountryLink(countryId) + `?city=${item.id}`;
    },
    // planId = id الدولة + تاريخ الحفظ (YYYY-MM-DD) — نشيل التاريخ ونرجع لصفحة الدولة
    // خطة ذكاء اصطناعي (ai-<رقم>) تنفتح كاملة في صفحة خطتي
    plan: (item) => /^ai-\d+$/.test(item.id)
        ? `/plan?ai=${item.id.slice(3)}`
        : getCountryLink(item.id.replace(/-\d{4}-\d{2}-\d{2}$/, '')),
};

const _recipeCountry = {
    saleeg:'السعودية',kabsa:'السعودية',jareesh:'السعودية',madfoon:'السعودية',areeka:'السعودية',kleeja:'السعودية',
    majboos:'الكويت',harees:'الكويت',threed:'قطر',luqaimat:'الكويت',margoug:'الكويت',tashreeb:'الكويت','zubaidi-fish':'الكويت',
    sushi:'اليابان',ramen:'اليابان',tempura:'اليابان',okonomiyaki:'اليابان',takoyaki:'اليابان',tonkatsu:'اليابان',
    'nasi-goreng':'إندونيسيا','mie-goreng':'إندونيسيا',rendang:'إندونيسيا','gado-gado':'إندونيسيا','dadar-gulung':'إندونيسيا',satay:'إندونيسيا',
    hoawshi:'مصر',kushari:'مصر',tameya:'مصر',mahshi:'مصر',molokhia:'مصر',kofta:'مصر',
    bobotie:'جنوب أفريقيا',braai:'جنوب أفريقيا','pap-chakalaka':'جنوب أفريقيا','bunny-chow':'جنوب أفريقيا',sosatie:'جنوب أفريقيا','milk-tart':'جنوب أفريقيا',
    shebakia:'المغرب',tajine:'المغرب',couscous:'المغرب',bastilla:'المغرب',harira:'المغرب',msemen:'المغرب','bissara':'المغرب',zaalouk:'المغرب',
    'neapolitan-pizza':'إيطاليا',carbonara:'إيطاليا',lasagna:'إيطاليا',risotto:'إيطاليا','penne-arrabbiata':'إيطاليا','chicken-parmigiana':'إيطاليا',
    fondue:'سويسرا',raclette:'سويسرا','swiss-chocolate':'سويسرا',rosti:'سويسرا','bircher-muesli':'سويسرا','zurcher-geschnetzeltes':'سويسرا',
    hangikjot:'آيسلندا',vinarterta:'آيسلندا',plokkfiskur:'آيسلندا','seafood-soup':'آيسلندا',ponnukokur:'آيسلندا','skyr-cheesecake':'آيسلندا',
    'bandeja-paisa':'كولومبيا',arepa:'كولومبيا',sancocho:'كولومبيا',empanadas:'كولومبيا',patacones:'كولومبيا',ajiaco:'كولومبيا',
    feijoada:'البرازيل',churrasco:'البرازيل','pao-de-queijo':'البرازيل',moqueca:'البرازيل',acaraje:'البرازيل',pudim:'البرازيل',
    ceviche:'بيرو','lomo-saltado':'بيرو','aji-de-gallina':'بيرو','papa-huancaina':'بيرو',anticuchos:'بيرو',picarones:'بيرو','causa-rellena':'بيرو','leche-de-tigre':'بيرو',
    tacos:'المكسيك',burrito:'المكسيك',quesadilla:'المكسيك',enchilada:'المكسيك',guacamole:'المكسيك',churros:'المكسيك',pozole:'المكسيك',tamales:'المكسيك',mole:'المكسيك',
    burger:'الولايات المتحدة','american-pizza':'الولايات المتحدة','hot-dog':'الولايات المتحدة','fried-chicken':'الولايات المتحدة',pancakes:'الولايات المتحدة',donuts:'الولايات المتحدة',
    poutine:'كندا','maple-pancakes':'كندا','smoked-meat':'كندا',tourtiere:'كندا','lobster-canada':'كندا',beavertails:'كندا',
    'peking-duck':'الصين',dumplings:'الصين','chinese-noodles':'الصين','fried-rice':'الصين','dim-sum':'الصين','kung-pao-chicken':'الصين',
    biryani:'كينيا','butter-chicken':'الهند',samosa:'كينيا',naan:'الهند','masala-dosa':'الهند','gulab-jamun':'الهند',
    'pad-thai':'تايلاند','tom-yum':'تايلاند','mango-sticky-rice':'تايلاند','green-curry':'تايلاند','thai-fried-rice':'تايلاند',
    'nasi-lemak':'ماليزيا','malaysia-satay':'ماليزيا','roti-canai':'ماليزيا',laksa:'ماليزيا',
    'chicken-rice':'سنغافورة','chilli-crab':'سنغافورة','singapore-laksa':'سنغافورة','singapore-satay':'سنغافورة','kaya-toast':'سنغافورة','ice-kachang':'سنغافورة',
    adobo:'الفلبين',sinigang:'الفلبين',sisig:'الفلبين',pancit:'الفلبين','halo-halo':'الفلبين',lumpia:'الفلبين',
    'pho-chicken':'فيتنام','banh-mi':'فيتنام','spring-rolls':'فيتنام','com-ga':'فيتنام','bun-tom':'فيتنام','che-chuoi':'فيتنام',
    'grilled-fish-uae':'المالديف',khabees:'الإمارات',balaleet:'قطر',
    'iskender-kebab':'تركيا',manti:'تركيا',doner:'تركيا',pide:'تركيا',borek:'تركيا','turkish-kunafa':'تركيا',
    garudhiya:'المالديف','mas-huni':'المالديف',rihaakuru:'المالديف','seafood-rice':'المالديف','coconut-pudding':'المالديف',
    'kottu-roti':'سريلانكا','sri-lankan-biryani':'سريلانكا',hoppers:'سريلانكا','fish-curry':'سريلانكا',watalappam:'سريلانكا',
    brik:'تونس',lablabi:'تونس','tunisian-grills':'تونس','tunisian-tajine':'تونس',makroudh:'تونس',
    pilau:'كينيا','nyama-choma':'كينيا',chapati:'كينيا',mandazi:'كينيا',
    'pilau-rice':'تنزانيا',mishkaki:'تنزانيا',ugali:'تنزانيا','grilled-fish-tz':'تنزانيا','samosa-tz':'تنزانيا','mandazi-tz':'تنزانيا',
    paella:'إسبانيا',gazpacho:'إسبانيا',tortilla:'إسبانيا',churros_esp:'إسبانيا',croquetas:'إسبانيا',
    croissant:'فرنسا',ratatouille:'فرنسا','coq-au-vin':'فرنسا',crepes:'فرنسا','french-onion-soup':'فرنسا',
    moussaka:'اليونان',souvlaki:'اليونان',tzatziki:'اليونان',spanakopita:'اليونان',baklava:'اليونان',
    hummus:'لبنان',tabbouleh:'لبنان',kibbeh:'لبنان',fattoush:'لبنان',manakish:'لبنان',
    'ghormeh-sabzi':'إيران','fesenjan':'إيران','ash-reshteh':'إيران','tahdig':'إيران','chelo-kabab':'إيران',
    'nihari':'باكستان',haleem:'باكستان','chapli-kebab':'باكستان','karahi':'باكستان','biryani-pk':'باكستان',
    bibimbap:'كوريا الجنوبية',kimchi:'كوريا الجنوبية',bulgogi:'كوريا الجنوبية',tteokbokki:'كوريا الجنوبية',ramyeon:'كوريا الجنوبية',jajangmyeon:'كوريا الجنوبية',
    injera:'إثيوبيا',tibs:'إثيوبيا','doro-wat':'إثيوبيا',
    'jollof-rice':'نيجيريا',egusi:'نيجيريا',suya:'نيجيريا',
    'asado':'الأرجنتين','empanadas-arg':'الأرجنتين','dulce-de-leche':'الأرجنتين',
    borscht:'روسيا',pelmeni:'روسيا',stroganoff:'روسيا',
    schnitzel:'ألمانيا',bratwurst:'ألمانيا',pretzel:'ألمانيا',
    'chakchouka':'الجزائر','rechta':'الجزائر',
    asida:'ليبيا',sharba:'ليبيا',
    'ful-sudani':'السودان',kisra:'السودان',
    saltah:'اليمن',fahsa:'اليمن',mandi:'اليمن',
    quzi:'العراق',dolma:'العراق',masgouf:'العراق',
    'kibbeh-sy':'سوريا',muhamara:'سوريا','fattet-hummus':'سوريا',
    mansaf:'الأردن',maqluba:'الأردن',
    musakhan:'فلسطين','knafeh':'فلسطين',
};

async function renderFavorites() {
    const user = JSON.parse(localStorage.getItem("safraUser"));
    if (!user) return;

    let saved = {};
    try {
        const response = await fetch(`https://sofrh-1.onrender.com/favorites`, { headers: sfAuthHeaders() });
        const data = await response.json();
        saved = data.favorites || {};
    } catch (err) {
        saved = JSON.parse(localStorage.getItem("safraFavorites") || "{}");
    }

    const hiddenNames = new Set();
    const eventCountryMap = {};
    try {
        const [statusRes, planRes, evRes] = await Promise.all([
            fetch('https://sofrh-1.onrender.com/countries/status'),
            fetch('/plan/plan.js'),
            fetch('/events')
        ]);
        const statusList = statusRes.ok ? await statusRes.json() : [];
        const planText = planRes.ok ? await planRes.text() : '';
        const arrMatch = planText.match(/const\s+countries\s*=\s*(\[[\s\S]*?\]);/);
        const planCountries = arrMatch ? JSON.parse(arrMatch[1]) : [];
        _planCountries = planCountries;
        const hiddenIds = new Set(statusList.filter(s => s.status !== 'active').map(s => s.id));
        planCountries.filter(pc => hiddenIds.has(pc.id)).forEach(pc => hiddenNames.add(pc.nameAr));
        if (evRes.ok) {
            const evHtml = await evRes.text();
            const evDoc = new DOMParser().parseFromString(evHtml, 'text/html');
            evDoc.querySelectorAll('.event-card').forEach(card => {
                const btn = card.querySelector('.event-item');
                const country = btn?.getAttribute('data-country') || '';
                if (card.id && country) eventCountryMap[card.id] = country;
            });
        }
    } catch (_) {}

    function isHiddenItem(key, item) {
        if (!hiddenNames.size) return false;
        if (key === 'recipe') {
            const country = _recipeCountry[item.id] || '';
            return country ? hiddenNames.has(country) : false;
        }
        if (key === 'event') {
            const country = eventCountryMap[item.id] || '';
            return country ? [...hiddenNames].some(n => country.includes(n)) : false;
        }
        return false;
    }

    const types = [
        { key: "plan", gridId: "favPlans", emptyId: "emptyPlans" },
        { key: "plan", gridId: "favAiPlans", emptyId: "emptyAiPlans", ai: true },
        { key: "country", gridId: "favCountries", emptyId: "emptyCountries" },
        { key: "city", gridId: "favCities", emptyId: "emptyCity" },
        { key: "event", gridId: "favEvents", emptyId: "emptyEvents" },
        { key: "recipe", gridId: "favRecipes", emptyId: "emptyRecipes" },
    ];

    types.forEach(({ key, gridId, emptyId, ai }) => {
        const grid = document.getElementById(gridId);
        const empty = document.getElementById(emptyId);
        if (!grid) return;
        let items = saved[key] || [];
        // خطط الذكاء الاصطناعي (ai-<رقم>) لها قسمها الخاص "خطتي Ai"
        if (key === "plan") items = items.filter(item => !!ai === isAiPlanId(item.id));
        grid.innerHTML = "";
        if (items.length === 0) { empty.style.display = "block"; return; }
        empty.style.display = "none";
        // أيقونات سفرة (نفس اللي في profile.html)
        const IC = {
            money: '<svg class="sf-ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M8.5 10.5H39.5C42.5 10.5 45 13 45 16V32C45 35 42.5 37.5 39.5 37.5H8.5C5.5 37.5 3 35 3 32V16C3 13 5.5 10.5 8.5 10.5ZM24 14.6 14.6 24 24 33.4 33.4 24ZM8.4 24C8.4 25.2 9.4 26.2 10.6 26.2C11.8 26.2 12.8 25.2 12.8 24C12.8 22.8 11.8 21.8 10.6 21.8C9.4 21.8 8.4 22.8 8.4 24ZM35.2 24C35.2 25.2 36.2 26.2 37.4 26.2C38.6 26.2 39.6 25.2 39.6 24C39.6 22.8 38.6 21.8 37.4 21.8C36.2 21.8 35.2 22.8 35.2 24Z"/><path class="dot" d="M24 18 30 24 24 30 18 24 24 18Z"/></svg>',
            days: '<svg class="sf-ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M42 20.7V38C42 41.3 39.3 44 36 44H12C8.7 44 6 41.3 6 38V20.7ZM12 9H13.5V5.5Q13.5 5.1 13.7 4.7Q13.8 4.4 14.1 4.1Q14.4 3.8 14.7 3.7Q15.1 3.5 15.5 3.5Q15.9 3.5 16.3 3.7Q16.6 3.8 16.9 4.1Q17.2 4.4 17.3 4.7Q17.5 5.1 17.5 5.5V9H30.5V5.5Q30.5 5.1 30.7 4.7Q30.8 4.4 31.1 4.1Q31.4 3.8 31.7 3.7Q32.1 3.5 32.5 3.5Q32.9 3.5 33.3 3.7Q33.6 3.8 33.9 4.1Q34.2 4.4 34.3 4.7Q34.5 5.1 34.5 5.5V9H36C39.3 9 42 11.7 42 15V18.1H6V15C6 11.7 8.7 9 12 9ZM24 23.2 15.6 31.6 24 40 32.4 31.6Z"/><path class="dot" d="M24 26.2 29.4 31.6 24 37 18.6 31.6 24 26.2Z"/></svg>',
            trash: '<svg class="sf-ic" viewBox="0 0 48 48" aria-hidden="true"><path d="M10 17.5H38L36 40C35.8 42.3 33.9 44 31.6 44H16.4C14.1 44 12.2 42.3 12 40ZM8.8 10.4H39.2C40.5 10.4 41.5 11.4 41.5 12.7C41.5 14 40.5 15 39.2 15H8.8C7.5 15 6.5 14 6.5 12.7C6.5 11.4 7.5 10.4 8.8 10.4ZM21 24Q21 23.7 20.9 23.5Q20.8 23.2 20.6 23Q20.4 22.8 20.1 22.7Q19.9 22.6 19.6 22.6Q19.3 22.6 19.1 22.7Q18.8 22.8 18.6 23Q18.4 23.2 18.3 23.5Q18.2 23.7 18.2 24V37Q18.2 37.3 18.3 37.5Q18.4 37.8 18.6 38Q18.8 38.2 19.1 38.3Q19.3 38.4 19.6 38.4Q19.9 38.4 20.1 38.3Q20.4 38.2 20.6 38Q20.8 37.8 20.9 37.5Q21 37.3 21 37ZM29.8 24Q29.8 23.7 29.7 23.5Q29.6 23.2 29.4 23Q29.2 22.8 28.9 22.7Q28.7 22.6 28.4 22.6Q28.1 22.6 27.9 22.7Q27.6 22.8 27.4 23Q27.2 23.2 27.1 23.5Q27 23.7 27 24V37Q27 37.3 27.1 37.5Q27.2 37.8 27.4 38Q27.6 38.2 27.9 38.3Q28.1 38.4 28.4 38.4Q28.7 38.4 28.9 38.3Q29.2 38.2 29.4 38Q29.6 37.8 29.7 37.5Q29.8 37.3 29.8 37Z"/><path class="dot" d="M24 2.4 27.6 6 24 9.6 20.4 6 24 2.4Z"/></svg>',
        };
        items.forEach(item => {
            const hidden = isHiddenItem(key, item);
            const card = document.createElement("div");
            card.className = key === "plan" ? "fav-card fav-card-plan" : "fav-card";
            if (hidden) { card.style.opacity = '0.5'; card.style.cursor = 'default'; }
            const link = typeLinks[key] ? typeLinks[key](item) : '#';

            let infoHtml = `<span>${item.name}</span>`;
            if (key === "plan") {
                let [countryName, budget, days] = item.name.split(" – ");
                if (ai && countryName) countryName = countryName.replace(/^[\s✨]+/, "");
                infoHtml = `
                    <span class="plan-country">${countryName || item.name}</span>
                    ${budget ? `<span class="plan-meta">${IC.money}${budget}</span>` : ""}
                    ${days ? `<span class="plan-meta">${IC.days}${days}</span>` : ""}`;
            } else if (hidden) {
                infoHtml = `<span>${item.name}</span><span style="font-size:0.65rem;background:#d2a673;color:#fff;padding:2px 6px;border-radius:8px;margin-inline-start:6px">قريباً</span>`;
            }

            card.innerHTML = `
                <img src="${item.img}" alt="${item.name}">
                <div class="fav-card-info">
                    <div class="fav-card-text">${infoHtml}</div>
                    <button class="fav-remove" data-type="${key}" data-id="${item.id}" title="حذف" aria-label="حذف">${IC.trash}</button>
                </div>
            `;
            card.addEventListener("click", (e) => {
                if (e.target.closest(".fav-remove")) return;
                if (hidden) {
                    if (typeof showToast === 'function') showToast('هذا المحتوى غير متاح حالياً', 'info');
                    return;
                }
                if (ai) { openAiPlanHere(item.id); return; }
                // الأكلة والفعالية ينفتح كرتها هنا بالملف الشخصي بدون ما ننتقل لصفحتها
                if ((key === "recipe" || key === "event") && window.sfAiPlan) { sfAiPlan.openDetail(key, item.id); return; }
                if (key === "city" && window.sfAiPlan) { sfAiPlan.openCity(item.id, getCountryLink(item.id.split('_')[0])); return; }
                window.location.href = link;
            });
            card.querySelector(".fav-remove").addEventListener("click", (e) => {
                e.stopPropagation();
                showConfirm(`هل تريد إزالة "${item.name}" من المفضلة؟`, () => removeItem(key, item.id));
            });
            grid.appendChild(card);
        });
    });
}

// خطة الذكاء الاصطناعي تنفتح هنا بالملف الشخصي (من ai_plans) بدون ما ننتقل لصفحة خطتي
function isAiPlanId(id) { return /^ai-\d+$/.test(String(id || "")); }
let _planCountries = [];
// نفس مسار صفحة الدولة اللي تستخدمه صفحة خطتي (عشان روابط المدن والخرائط تطلع نفسها)
function aiPlanCountryPath(countryId) {
    const c = _planCountries.find(x => x.id === countryId);
    if (!c || !c.continent) return getCountryLink(countryId);
    const fileId = ({ morocco: 'moroco' })[c.id] || c.id;
    return `/countries/${String(c.continent).replace(/_/g, '-')}/${fileId}`;
}
async function openAiPlanHere(itemId) {
    const planId = String(itemId).slice(3);
    if (!window.sfAiPlan) { window.location.href = `/plan?ai=${planId}`; return; }
    const plan = await sfAiPlan.openSaved(planId, aiPlanCountryPath);
    if (plan && document.getElementById("aiPlanModal")) sfAiPlan.show(plan, { onSaved: () => renderFavorites() });   // اسم الخطة ممكن يتغير بعد التعديل
}

// حذف من المفضلة
async function removeItem(type, id) {
    const user = JSON.parse(localStorage.getItem("safraUser"));
    if (!user) return;
    try {
        await fetch('https://sofrh-1.onrender.com/favorites/remove', {
            method: 'DELETE',
            headers: sfAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ email: user.email, type, id })
        });
    } catch (err) {
        showToast("فشل الحذف", "error");
    }
    renderFavorites();
}

// حفظ المعلومات الشخصية
const settingsForm = document.getElementById("settingsForm");
if (settingsForm) {
    settingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("settingsName").value;
        const email = document.getElementById("settingsEmail").value;
        const phone = document.getElementById("settingsPhone").value;
        try {
            const response = await fetch("https://sofrh-1.onrender.com/update-profile", {
                method: "POST",
                headers: sfAuthHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ name, email, phone })
            });
            const data = await response.json();
            if (response.ok) {
                const user = JSON.parse(localStorage.getItem("safraUser"));
                user.name = name; user.email = email; user.phone = phone;
                localStorage.setItem("safraUser", JSON.stringify(user));
                document.getElementById("profileName").textContent = name;
                document.getElementById("profileEmail").textContent = email;
                showToast("تم حفظ التغييرات ✨", "success");
            } else showToast("خطأ: " + data.detail, "error");
        } catch (err) { showToast("السيرفر طافي!", "error"); }
    });
}

// تغيير كلمة المرور
const changePasswordBtn = document.getElementById("changePasswordBtn");
if (changePasswordBtn) {
    changePasswordBtn.addEventListener("click", async () => {
        const currentPassword = document.getElementById("currentPassword").value;
        const newPassword = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const user = JSON.parse(localStorage.getItem("safraUser"));
        if (passByCode) { savePasswordByCode(newPassword, confirmPassword); return; }
        if (newPassword !== confirmPassword) { showToast("كلمة المرور الجديدة مو متطابقة!", "error"); return; }
        try {
            const response = await fetch("https://sofrh-1.onrender.com/change-password", {
                method: "POST",
                headers: sfAuthHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ currentPassword, newPassword, email: user.email })
            });
            const data = await response.json();
            if (response.ok) {
                if (data.token) localStorage.setItem('safraToken', data.token); // كلمة المرور تغيّرت → التوكن القديم بطل
                showToast("تم تغيير كلمة المرور ✨", "success");
                document.getElementById("currentPassword").value = "";
                document.getElementById("newPassword").value = "";
                document.getElementById("confirmPassword").value = "";
            } else showToast("خطأ: " + data.detail, "error");
        } catch (err) { showToast("السيرفر طافي!", "error"); }
    });
}

// كلمة المرور برمز على الإيميل: لحسابات قوقل (ما عندهم كلمة مرور أصلاً) ولمن نسيها
var passByCode = false;
var passCodeTimer = null;
const passByCodeBtn = document.getElementById("passByCodeBtn");
const accountEmail = () => (JSON.parse(localStorage.getItem("safraUser") || "null") || {}).email || "";

function setPassMode(byCode) {
    passByCode = byCode;
    document.getElementById("passCodeGroup").hidden = !byCode;
    document.getElementById("currentPassGroup").hidden = byCode;
    document.getElementById("passCode").value = "";
    if (byCode) return;
    clearInterval(passCodeTimer);
    passByCodeBtn.disabled = false;
    passByCodeBtn.textContent = "سجلت بقوقل أو نسيت كلمة المرور؟ أرسل لي رمز";
}

function passCodeWait(sec) {
    clearInterval(passCodeTimer);
    const tick = () => {
        passByCodeBtn.disabled = sec > 0;
        passByCodeBtn.textContent = sec > 0 ? `أرسل رمز جديد بعد ${sec} ثانية` : "ما وصلك؟ أرسل رمز جديد";
        if (sec-- <= 0) clearInterval(passCodeTimer);
    };
    tick();
    passCodeTimer = setInterval(tick, 1000);
}

async function sendPassCode() {
    const email = accountEmail();
    if (!email) { showToast("سجّل دخولك أول", "error"); return; }
    const old = passByCodeBtn.textContent;
    passByCodeBtn.disabled = true;
    passByCodeBtn.textContent = "جاري الإرسال…";
    try {
        const r = await sfPost("/api/send-otp", { email, purpose: "reset" });
        if (!r.ok) throw new Error(r.data.detail || "ما قدرنا نرسل الرمز");
        setPassMode(true);
        document.getElementById("passCodeNote").textContent = `أرسلنا رمز من 6 أرقام على ${email}، وشيّك على البريد غير المرغوب`;
        passCodeWait(r.data.resend_after || 60);
        document.getElementById("passCode").focus();
    } catch (err) {
        passByCodeBtn.disabled = false;
        passByCodeBtn.textContent = old;
        showToast(err instanceof TypeError ? "فشل الاتصال بالسيرفر" : err.message, "error");
    }
}

async function savePasswordByCode(pw, pw2) {
    const email = accountEmail();
    const code = document.getElementById("passCode").value.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
    if (!/^\d{6}$/.test(code)) { showToast("اكتب الرمز، 6 أرقام", "error"); return; }
    if (!Object.values(passRulesOk(pw)).every(Boolean)) { showToast("كلمة المرور لازم 8 خانات وفيها حرف كبير وصغير ورقم", "error"); return; }
    if (pw !== pw2) { showToast("كلمة المرور الجديدة مو متطابقة!", "error"); return; }
    changePasswordBtn.disabled = true;
    try {
        for (const [path, body] of [
            ["/api/verify-otp", { email, code, purpose: "reset" }],
            ["/reset-password", { email, new_password: pw }],
        ]) {
            const r = await sfPost(path, body);
            if (!r.ok) throw new Error(r.data.detail || "صار خطأ، حاول مرة ثانية");
        }
        // تغيّرت كلمة المرور → التوكن القديم بطل، ناخذ واحد جديد عشان ما يطلع من حسابه
        const login = await sfPost("/login", { email, password: pw }).catch(() => ({}));
        if (login.ok) sfSetToken(login.data.token);
        ["currentPassword", "newPassword", "confirmPassword"].forEach(id => { document.getElementById(id).value = ""; });
        setPassMode(false);
        showToast("تم حفظ كلمة المرور", "success");
    } catch (err) {
        showToast(err instanceof TypeError ? "فشل الاتصال بالسيرفر" : err.message, "error");
    } finally {
        changePasswordBtn.disabled = false;
    }
}

if (passByCodeBtn) passByCodeBtn.addEventListener("click", sendPassCode);
document.getElementById("deleteNeedsPassBtn")?.addEventListener("click", () => {
    document.getElementById("passByCodeBtn").closest(".settings-group").scrollIntoView({ behavior: "smooth", block: "center" });
    if (!passByCode && !passByCodeBtn.disabled) sendPassCode();
});

// حذف الحساب
const deleteAccountBtn = document.getElementById("deleteAccountBtn");
if (deleteAccountBtn) {
    deleteAccountBtn.addEventListener("click", async () => {
        const user = JSON.parse(localStorage.getItem("safraUser") || "null");
        if (!user || !user.email) { showToast("سجّل دخولك أول", "error"); return; }
        const passInput = document.getElementById("deletePassword");
        const password = passInput ? passInput.value : "";
        if (!password) { showToast("اكتب كلمة المرور عشان نتأكد إنه أنت", "error"); if (passInput) passInput.focus(); return; }
        if (!confirm("متأكد تبي تحذف حسابك؟ بيتحذف حسابك ومفضلتك نهائياً وما تقدر ترجعه.")) return;
        deleteAccountBtn.disabled = true;
        try {
            const response = await fetch("https://sofrh-1.onrender.com/delete-account", {
                method: "POST",
                headers: sfAuthHeaders({ "Content-Type": "application/json" }),
                body: JSON.stringify({ password })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                showToast("خطأ: " + (data.detail || "تعذر حذف الحساب"), "error");
                deleteAccountBtn.disabled = false;
                return;
            }
            sfClearSession();
            localStorage.removeItem("safraRememberEmail");
            showToast("تم حذف حسابك", "success");
            setTimeout(() => { window.location.href = "/"; }, 1200);
        } catch (err) {
            showToast("السيرفر طافي!", "error");
            deleteAccountBtn.disabled = false;
        }
    });
}

renderFavorites();
