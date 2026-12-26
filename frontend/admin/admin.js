const API = 'https://sofrh-1.onrender.com';

let adminEmail   = '';
let allCountries = [];
let statuses     = {};   // { countryId: "active"|"coming_soon"|"in_development" }
let activeContinent = 'all';
let continentOverrides = {};  // { countryId: "asia"|"europe"|... } — يُكتب من الأدمن

// ── التحقق من الأدمن ─────────────────────────────────────────────────────────
async function checkAdmin() {
    const user = JSON.parse(localStorage.getItem('safraUser') || 'null');
    if (!user?.email) return redirect();

    adminEmail = user.email;

    try {
        const res = await fetch(`${API}/admin/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: adminEmail })
        });
        if (!res.ok) return redirect();
        await loadPanel();
    } catch {
        redirect();
    }
}

function redirect() {
    document.getElementById('loading-screen').style.display = 'none';
    document.getElementById('denied-screen').style.display = 'flex';
    setTimeout(() => { window.location.href = '/'; }, 2000);
}

// ── تحميل البيانات ────────────────────────────────────────────────────────────
async function loadPanel() {
    try {
        const planRes  = await fetch('/plan/plan.js');
        const planText = await planRes.text();
        const match    = planText.match(/const\s+countries\s*=\s*(\[[\s\S]*?\]);/);
        if (!match) throw new Error('plan.js parse error');
        allCountries = JSON.parse(match[1]);

        // جيب الحالة والصور معاً من المصدر الموحد
        const stRes = await fetch(`${API}/countries/status`);
        const stList = stRes.ok ? await stRes.json() : [];
        stList.forEach(item => {
            statuses[item.id]   = item.status;
            if (item.continent) continentOverrides[item.id] = item.continent.replace(/-/g,'_');
        });

        try {
            const lsOv = JSON.parse(localStorage.getItem('sfr_cont_v1') || '{}');
            Object.entries(lsOv).forEach(([k,v]) => { continentOverrides[k] = v.replace(/-/g,'_'); });
        } catch(_) {}

        renderTable(getFiltered());
        updateStats();
        loadAdminList();
        initEditor();
        initAddContent();
        loadSiteImages();
        loadAppConfig();

    } catch (e) {
        showToast('خطأ في تحميل البيانات', 'error');
    } finally {
        document.getElementById('loading-screen').style.display = 'none';
        document.getElementById('admin-panel').style.display   = 'block';
        document.getElementById('admin-email').textContent      = adminEmail;
    }
}

// ── حساب حالة الدولة ─────────────────────────────────────────────────────────
function getStatus(country) {
    if (statuses.hasOwnProperty(country.id)) return statuses[country.id];
    return country.ready === false ? 'coming_soon' : 'active';
}

// ── الجدول ───────────────────────────────────────────────────────────────────
const continentNames = {
    asia: 'آسيا', africa: 'أفريقيا', europe: 'أوروبا',
    north_america: 'أمريكا الشمالية', south_america: 'أمريكا الجنوبية',
    oceania: 'أوقيانوسيا'
};

const STATUS_LABELS = {
    active:         '✅ متاح',
    coming_soon:    '🕐 قريباً',
    in_development: '🔧 قيد التطوير'
};

function renderTable(list) {
    const tbody = document.querySelector('#countries-table tbody');
    tbody.innerHTML = '';

    list.forEach(c => {
        const st      = getStatus(c);
        const tr = document.createElement('tr');
        tr.dataset.id = c.id;
        tr.innerHTML = `
            <td>${c.nameAr || '—'}</td>
            <td style="direction:ltr;text-align:right">${c.nameEn || c.id}</td>
            <td>${buildContinentSelect(c.id, continentOverrides[c.id] || c.continent)}</td>
            <td><span class="status-badge status-${st}">${STATUS_LABELS[st] || st}</span></td>
            <td class="action-cell">
                <button class="status-btn ${st === 'active'         ? 'active-btn'  : ''}" onclick="setStatus('${c.id}','active',this)">✅ متاح</button>
                <button class="status-btn ${st === 'coming_soon'    ? 'active-btn'  : ''}" onclick="setStatus('${c.id}','coming_soon',this)">🕐 قريباً</button>
                <button class="status-btn ${st === 'in_development' ? 'active-btn'  : ''}" onclick="setStatus('${c.id}','in_development',this)">🔧 تطوير</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// ── قائمة القارة المنسدلة ─────────────────────────────────────────────────────
const CONTINENT_OPTIONS = [
    { value: 'asia',          label: 'آسيا' },
    { value: 'africa',        label: 'أفريقيا' },
    { value: 'europe',        label: 'أوروبا' },
    { value: 'north_america', label: 'أمريكا الشمالية' },
    { value: 'south_america', label: 'أمريكا الجنوبية' },
    { value: 'oceania',       label: 'أوقيانوسيا' }
];

function buildContinentSelect(id, current) {
    const opts = CONTINENT_OPTIONS.map(o =>
        `<option value="${o.value}"${o.value === current ? ' selected' : ''}>${o.label}</option>`
    ).join('');
    return `<select class="continent-select" onchange="setContinent('${id}',this.value,this)">${opts}</select>`;
}

async function setContinent(countryId, newContinent, selectEl) {
    selectEl.disabled = true;
    try {
        const res = await fetch(`${API}/admin/set-country-status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: countryId, continent: newContinent, status: statuses[countryId] || 'active', email: adminEmail })
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            if (res.status !== 422 && res.status !== 400) {
                throw new Error(err.detail || 'خطأ في الحفظ');
            }
        }
    } catch (e) {
        if (!e.message.includes('خطأ في الحفظ')) {
            /* silent — API لا يدعم continent بعد، نكمل بالحفظ المحلي */
        } else {
            showToast(e.message, 'error');
            selectEl.disabled = false;
            return;
        }
    }

    continentOverrides[countryId] = newContinent;
    try {
        const saved = JSON.parse(localStorage.getItem('sfr_cont_v1') || '{}');
        saved[countryId] = newContinent.replace(/-/g,'_');
        localStorage.setItem('sfr_cont_v1', JSON.stringify(saved));
    } catch(_) {}

    showToast(`تم تغيير القارة — ${countryId}`, 'success');
    renderTable(getFiltered());
}

// ── تغيير حالة الدولة ────────────────────────────────────────────────────────
async function setStatus(countryId, newStatus, btn) {
    const allBtns = btn.closest('.action-cell').querySelectorAll('.status-btn');
    allBtns.forEach(b => b.disabled = true);

    try {
        const res = await fetch(`${API}/admin/set-country-status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: countryId, status: newStatus, email: adminEmail })
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.detail || 'خطأ');
        }

        statuses[countryId] = newStatus;

        // حدّث الأزرار
        allBtns.forEach(b => b.classList.remove('active-btn'));
        btn.classList.add('active-btn');

        // حدّث الـ badge في نفس الصف
        const badge = btn.closest('tr').querySelector('.status-badge');
        badge.className = `status-badge status-${newStatus}`;
        badge.textContent = STATUS_LABELS[newStatus];

        updateStats();
        showToast(`${STATUS_LABELS[newStatus]} — ${countryId}`, 'success');

    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        allBtns.forEach(b => b.disabled = false);
    }
}


// ── Stats bar ─────────────────────────────────────────────────────────────────
function updateStats() {
    const total  = allCountries.length;
    const active = allCountries.filter(c => getStatus(c) === 'active').length;
    const soon   = allCountries.filter(c => getStatus(c) === 'coming_soon').length;
    const dev    = allCountries.filter(c => getStatus(c) === 'in_development').length;
    document.getElementById('stat-total').textContent  = total;
    document.getElementById('stat-ready').textContent  = active;
    document.getElementById('stat-hidden').textContent = soon + dev;
}

// ── فلتر + بحث ────────────────────────────────────────────────────────────────
function getFiltered() {
    const q      = document.getElementById('search-input').value.trim().toLowerCase();
    const filter = document.getElementById('filter-select').value;

    return allCountries.filter(c => {
        const nameMatch     = (c.nameAr || '').includes(q) || (c.nameEn || c.id).toLowerCase().includes(q);
        const statusMatch   = filter === 'all' || getStatus(c) === filter;
        const continentMatch = activeContinent === 'all' || (continentOverrides[c.id] || c.continent) === activeContinent;
        return nameMatch && statusMatch && continentMatch;
    });
}

document.getElementById('search-input').addEventListener('input', () => renderTable(getFiltered()));
document.getElementById('filter-select').addEventListener('change', () => renderTable(getFiltered()));

// ── فلتر القارات ─────────────────────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeContinent = btn.dataset.continent;
        renderTable(getFiltered());
    });
});

// ── قائمة الأدمنز ─────────────────────────────────────────────────────────────
async function loadAdminList() {
    try {
        const res = await fetch(`${API}/admin/admins?admin_email=${encodeURIComponent(adminEmail)}`);
        if (!res.ok) return;
        const data = await res.json();
        renderAdminList(data.admins || []);
    } catch (_) {}
}

function renderAdminList(admins) {
    const list = document.getElementById('admins-list');
    if (!list) return;
    list.innerHTML = '';
    admins.forEach(a => {
        const row = document.createElement('div');
        row.className = 'admin-row';
        row.innerHTML = `
            <span class="admin-email-text">${escHtml(a.email)}</span>
            <span class="admin-name-text">${escHtml(a.username || '')}</span>
            <button class="remove-admin-btn" data-email="${escHtml(a.email)}" onclick="removeAdmin(this.dataset.email, this)">إزالة</button>
        `;
        list.appendChild(row);
    });
}

// ── منح صلاحية الأدمن ────────────────────────────────────────────────────────
async function grantAdmin() {
    const input = document.getElementById('admin-email-input');
    const btn   = document.getElementById('set-admin-btn');
    const email = input.value.trim();
    if (!email) { showToast('أدخل الإيميل أولاً', 'error'); return; }

    btn.disabled = true;
    btn.textContent = '…';

    try {
        const res = await fetch(`${API}/admin/set-admin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, admin_email: adminEmail })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'خطأ');
        showToast(`تم منح الصلاحية لـ ${email}`, 'success');
        input.value = '';
        await loadAdminList();
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'إضافة أدمن';
    }
}

// ── إزالة صلاحية الأدمن ──────────────────────────────────────────────────────
async function removeAdmin(email, btn) {
    showConfirm(`هل تريد إزالة صلاحية الأدمن عن ${email}؟`, async () => {
        btn.disabled = true;
        try {
            const res = await fetch(`${API}/admin/remove-admin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, admin_email: adminEmail })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || 'خطأ');
            showToast(`تم إزالة صلاحية ${email}`, 'success');
            await loadAdminList();
        } catch (e) {
            showToast(e.message, 'error');
            btn.disabled = false;
        }
    });
}

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', checkAdmin);

// ═══════════════════════════════════════════════════════════════════════════
// ✏️  CONTENT EDITOR
// ═══════════════════════════════════════════════════════════════════════════

let editorData = { countries: [], events: [], recipes: [], cities: [] };
let editingItem = null;   // { type, id, data }
let editorLoaded = { countries: false, events: false, recipes: false, cities: false };

// ── تبويبات المحرر ────────────────────────────────────────────────────────
document.querySelectorAll('.editor-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.editor-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.editor-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.editorTab;
        document.getElementById('editor-' + tab).classList.add('active');
        if (!editorLoaded[tab]) loadEditorTab(tab);
    });
});

// ── تحميل بيانات كل تبويب ────────────────────────────────────────────────
async function loadEditorTab(tab) {
    editorLoaded[tab] = true;
    try {
        if (tab === 'countries') {
            // من allCountries الموجودة بالفعل
            editorData.countries = allCountries.map(c => ({
                id:      c.id,
                name:    c.nameAr || c.id,
                nameEn:  c.nameEn || '',
                img:     c.img || '',
                link:    `/countries/${c.continent}/${c.id}`
            }));
            renderEditorList('countries');

        } else if (tab === 'events') {
            const html = await (await fetch('/events')).text();
            const doc  = new DOMParser().parseFromString(html, 'text/html');
            editorData.events = [...doc.querySelectorAll('.event-item')].map(btn => ({
                id:          btn.closest('.event-card')?.id || '',
                name:        btn.dataset.title || '',
                img:         btn.dataset.img   || '',
                country:     btn.dataset.country || '',
                date:        btn.dataset.date   || '',
                desc:        btn.dataset.desc   || '',
                location:    btn.dataset.location || '',
                duration:    btn.dataset.duration || '',
                weather:     btn.dataset.weather  || '',
                airport:     btn.dataset.airport  || '',
                activities:  btn.dataset.activities || '',
                hotelPrice:  btn.dataset.hotelPrice || '',
                total:       btn.dataset.total  || ''
            })).filter(e => e.id);
            renderEditorList('events');

        } else if (tab === 'recipes') {
            const html = await (await fetch('/recipes')).text();
            const doc  = new DOMParser().parseFromString(html, 'text/html');
            editorData.recipes = [...doc.querySelectorAll('.foods-card')].map(card => {
                const btn = card.querySelector('.recipes-item');
                return {
                    id:          card.id || '',
                    name:        btn?.dataset.title || '',
                    img:         btn?.dataset.img   || '',
                    country:     card.dataset.country || '',
                    ingredients: btn?.dataset.ingredients || '',
                    spices:      btn?.dataset.spices || '',
                    sauces:      btn?.dataset.sauces || '',
                    steps:       btn?.dataset.steps  || ''
                };
            }).filter(r => r.id);
            renderEditorList('recipes');

        } else if (tab === 'cities') {
            // جيب المدن من كل صفحات الدول
            const cities = [];
            for (const c of allCountries) {
                if (c.ready === false) continue;
                try {
                    const url  = `/countries/${c.continent}/${c.id}`;
                    const html = await (await fetch(url)).text();
                    const doc  = new DOMParser().parseFromString(html, 'text/html');
                    doc.querySelectorAll('.cite').forEach(cite => {
                        cities.push({
                            id:          `${c.id}__${(cite.dataset.name||'').replace(/\s+/g,'_')}`,
                            name:        cite.dataset.name     || '',
                            country:     c.nameAr || c.id,
                            countryId:   c.id,
                            continent:   c.continent,
                            img:         cite.dataset.img      || '',
                            desc:        cite.dataset.desc     || '',
                            historic:    cite.dataset.historic || '',
                            restaurants: cite.dataset.restaurants || '',
                            cafes:       cite.dataset.cafes    || '',
                            events:      cite.dataset.events   || ''
                        });
                    });
                } catch (_) {}
            }
            editorData.cities = cities;
            renderEditorList('cities');
        }
    } catch (e) {
        document.getElementById('list-' + tab).innerHTML =
            `<div class="editor-loading" style="color:red">خطأ في التحميل: ${e.message}</div>`;
    }
}

// تحميل مدن كل الدول بشكل أسرع (يشتغل في الخلفية بعد تحميل اللوحة)
async function preloadCities() {
    if (editorLoaded.cities) return;
    editorLoaded.cities = true;
    const cities = [];
    const proms = allCountries.filter(c => c.ready !== false).map(async c => {
        try {
            const url  = `/countries/${c.continent}/${c.id}`;
            const html = await (await fetch(url)).text();
            const doc  = new DOMParser().parseFromString(html, 'text/html');
            doc.querySelectorAll('.cite').forEach(cite => {
                cities.push({
                    id:          `${c.id}__${(cite.dataset.name||'').replace(/\s+/g,'_')}`,
                    name:        cite.dataset.name     || '',
                    country:     c.nameAr || c.id,
                    countryId:   c.id,
                    continent:   c.continent,
                    img:         cite.dataset.img      || '',
                    desc:        cite.dataset.desc     || '',
                    historic:    cite.dataset.historic || '',
                    restaurants: cite.dataset.restaurants || '',
                    cafes:       cite.dataset.cafes    || '',
                    events:      cite.dataset.events   || ''
                });
            });
        } catch (_) {}
    });
    await Promise.allSettled(proms);
    editorData.cities = cities;
    if (document.getElementById('editor-cities').classList.contains('active')) {
        renderEditorList('cities');
    }
}

// ── رسم قائمة الكروت ─────────────────────────────────────────────────────
const EDITOR_DISPLAY = {
    countries: item => `${item.name} <small style="color:var(--muted)">${item.nameEn}</small>`,
    events:    item => `${item.name} <small style="color:var(--muted)">${item.country}</small>`,
    recipes:   item => `${item.name} <small style="color:var(--muted)">${item.country}</small>`,
    cities:    item => `${item.name} <small style="color:var(--muted)">${item.country}</small>`
};

let cardOverrides = null;
const ovrApplied = {};
const OVR_TYPE = { countries: 'country', events: 'event', recipes: 'recipe', cities: 'city' };
fetch(`${API}/card-overrides`).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => {
    cardOverrides = d || {};
    Object.keys(OVR_TYPE).forEach(t => {
        if (typeof editorData !== 'undefined' && editorData[t] && editorData[t].length && document.getElementById('list-' + t)) renderEditorList(t);
    });
});

function applyEditorOverrides(type) {
    if (!cardOverrides || ovrApplied[type] || !editorData[type] || !editorData[type].length) return;
    const map = cardOverrides[OVR_TYPE[type]] || {};
    editorData[type].forEach(item => { if (map[item.id]) Object.assign(item, map[item.id]); });
    ovrApplied[type] = true;
}

function renderEditorList(type) {
    applyEditorOverrides(type);
    const container = document.getElementById('list-' + type);
    const q = (document.getElementById('search-editor-' + type)?.value || '').trim().toLowerCase();
    const list = editorData[type].filter(item =>
        (item.name || '').toLowerCase().includes(q) ||
        (item.nameEn || '').toLowerCase().includes(q) ||
        (item.country || '').includes(q)
    );

    if (!list.length) {
        container.innerHTML = '<div class="editor-loading">لا توجد نتائج</div>';
        return;
    }

    container.innerHTML = list.map((item, idx) => `
        <div class="editor-item" data-type="${type}" data-idx="${editorData[type].indexOf(item)}">
            ${item.img ? `<img src="${resolveImg(item.img)}" class="editor-item-img" onerror="this.style.display='none'">` : '<div class="editor-item-img-placeholder">📷</div>'}
            <span class="editor-item-name">${EDITOR_DISPLAY[type](item)}</span>
            <button class="edit-item-btn" onclick="openEditModal('${type}', ${editorData[type].indexOf(item)})">تعديل ✏️</button>
        </div>
    `).join('');
}

function filterEditorList(type) { renderEditorList(type); }

// ── فتح Modal التعديل ─────────────────────────────────────────────────────
const FIELD_DEFS = {
    countries: [
        { key: 'name',   label: 'الاسم العربي',  type: 'text' },
        { key: 'nameEn', label: 'الاسم الإنجليزي', type: 'text' },
        { key: 'img',    label: 'رابط الصورة',    type: 'url' },
        { key: 'link',   label: 'رابط الصفحة',    type: 'text' }
    ],
    events: [
        { key: 'name',        label: 'الاسم',         type: 'text' },
        { key: 'img',         label: 'رابط الصورة',   type: 'url' },
        { key: 'desc',        label: 'الوصف',         type: 'textarea' },
        { key: 'date',        label: 'التاريخ',        type: 'text' },
        { key: 'location',    label: 'الموقع',         type: 'text' },
        { key: 'duration',    label: 'المدة',          type: 'text' },
        { key: 'weather',     label: 'الطقس',          type: 'text' },
        { key: 'airport',     label: 'المطار',         type: 'text' },
        { key: 'activities',  label: 'الأنشطة (pipe-separated)', type: 'textarea' },
        { key: 'hotelPrice',  label: 'سعر الفنادق',   type: 'text' },
        { key: 'total',       label: 'التكلفة الكلية', type: 'text' }
    ],
    recipes: [
        { key: 'name',        label: 'الاسم',          type: 'text' },
        { key: 'img',         label: 'رابط الصورة',    type: 'url' },
        { key: 'country',     label: 'الدولة',         type: 'text' },
        { key: 'ingredients', label: 'المكونات (name|qty|unit|...)', type: 'textarea' },
        { key: 'spices',      label: 'البهارات (name|qty|unit|...)', type: 'textarea' },
        { key: 'sauces',      label: 'الصوصات',        type: 'textarea' },
        { key: 'steps',       label: 'الخطوات (pipe-separated)', type: 'textarea' }
    ],
    cities: [
        { key: 'name',        label: 'الاسم',                   type: 'text' },
        { key: 'img',         label: 'رابط الصورة',             type: 'url' },
        { key: 'desc',        label: 'الوصف',                   type: 'textarea' },
        { key: 'historic',    label: 'المعالم التاريخية (pipe)', type: 'textarea' },
        { key: 'restaurants', label: 'المطاعم (pipe)',           type: 'textarea' },
        { key: 'cafes',       label: 'المقاهي (pipe)',           type: 'textarea' },
        { key: 'events',      label: 'الفعاليات (pipe)',         type: 'textarea' }
    ]
};

function openEditModal(type, idx) {
    const item    = editorData[type][idx];
    const fields  = FIELD_DEFS[type];
    const titles  = { countries: 'دولة', events: 'فعالية', recipes: 'وصفة', cities: 'مدينة' };

    editingItem = { type, idx, item };

    document.getElementById('edit-modal-title').textContent = `✏️ تعديل ${titles[type]}: ${item.name || item.id}`;

    document.getElementById('edit-modal-fields').innerHTML = fields.map(f => `
        <div class="modal-field">
            <label class="modal-label">${f.label}</label>
            ${f.type === 'textarea'
                ? `<textarea class="modal-input" id="field-${f.key}" rows="3">${escHtml(item[f.key] || '')}</textarea>`
                : `<input class="modal-input" type="text" id="field-${f.key}" value="${escHtml(item[f.key] || '')}">`
            }
            ${f.type === 'url' ? `<div id="prev-${f.key}" style="margin-top:6px"></div>` : ''}
        </div>
    `).join('');

    fields.filter(f => f.type === 'url').forEach(f => {
        const input = document.getElementById('field-' + f.key);
        const prev  = document.getElementById('prev-'  + f.key);
        if (!input || !prev) return;
        function updatePrev() {
            const val = input.value.trim();
            if (!val) { prev.innerHTML = ''; return; }
            const src = resolveImg(val);
            prev.innerHTML = '<img src="' + src + '" style="max-height:80px;border-radius:8px;object-fit:cover"><span class="img-prev-err" style="display:none;color:#efhttps://res.cloudinary.com/dqe6mmkzz/image/upload/v1792337725/wadi_hadramut.jpg;font-size:13px;margin-top:4px;display:block">تعذّر تحميل الصورة</span>';
            prev.querySelector('img').addEventListener('error', () => {
                prev.querySelector('img').style.display = 'none';
                prev.querySelector('.img-prev-err').style.display = 'block';
            });
        }
        updatePrev();
        input.addEventListener('input', updatePrev);
    });

    document.getElementById('edit-modal').style.display = 'flex';
}

function closeEditModal() {
    document.getElementById('edit-modal').style.display = 'none';
    editingItem = null;
}

// ينظّف أي نص قبل ما ينحط داخل HTML (يمنع XSS من أسماء وإيميلات المستخدمين)
function escHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// ── حفظ التعديل ─────────────────────────────────────────────────────────────
async function saveEdit() {
    if (!editingItem) return;
    const { type, idx, item } = editingItem;
    const fields = FIELD_DEFS[type];
    const saveBtn = document.querySelector('.save-edit-btn');
    saveBtn.disabled = true;
    saveBtn.textContent = '…';

    // اجمع القيم المعدّلة
    const updatedFields = {};
    fields.forEach(f => {
        const el = document.getElementById('field-' + f.key);
        if (el) updatedFields[f.key] = el.value.trim();
    });

    try {
        const res = await fetch(`${API}/admin/update-card`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type:         ({ countries: 'country', events: 'event', recipes: 'recipe', cities: 'city' })[type] || type,
                id:           item.id,
                country_id:   item.countryId || '',
                continent:    item.continent || '',
                fields:       updatedFields,
                admin_email:  adminEmail
            })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'خطأ في الحفظ');

        // حدّث البيانات المحلية
        Object.assign(editorData[type][idx], updatedFields);
        renderEditorList(type);
        closeEditModal();
        showToast(`تم حفظ ${item.name || item.id}`, 'success');

    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 حفظ التعديل';
    }
}

// ── تحميل المدن في الخلفية بعد تحميل اللوحة ─────────────────────────────
// يُستدعى من loadPanel بعد تحميل allCountries
function initEditor() {
    // تحميل الدول فوراً (بيانات موجودة)
    editorLoaded.countries = true;
    editorData.countries = allCountries.map(c => ({
        id: c.id, name: c.nameAr || c.id, nameEn: c.nameEn || '',
        img: c.img || '', link: `/countries/${c.continent}/${c.id}`
    }));
    renderEditorList('countries');
}

// ── قسم المستخدمين ─────────────────────────────────────────────────────────
let allUsers = [];          // البيانات الكاملة من السيرفر
let usersLoaded = false;

async function loadUsers() {
    if (usersLoaded) return;
    try {
        const res = await fetch(`${API}/admin/users?admin_email=${encodeURIComponent(adminEmail)}`);
        if (!res.ok) throw new Error('فشل تحميل المستخدمين');
        const data = await res.json();

        allUsers = data.users || [];
        document.getElementById('users-total').textContent  = data.total  ?? '—';
        document.getElementById('users-online').textContent = data.online ?? '—';
        usersLoaded = true;
        renderUsersTable(allUsers);
    } catch (e) {
        console.error(e);
        showToast(e.message, 'error');
    }
}

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('ar-SA', { year:'numeric', month:'short', day:'numeric' });
}

function timeAgo(iso) {
    if (!iso) return 'لم يتصل بعد';
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60)  return 'الآن';
    if (diff < 3600) return `${Math.floor(diff/60)} د`;
    if (diff < 86400) return `${Math.floor(diff/3600)} س`;
    return `${Math.floor(diff/86400)} يوم`;
}

function renderUsersTable(users) {
    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;
    if (!users.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;opacity:.5">لا يوجد مستخدمون</td></tr>';
        return;
    }
    tbody.innerHTML = users.map(u => `
        <tr>
            <td>
                ${escHtml(u.username || '—')}
                ${u.is_admin ? '<span class="user-admin-badge">🛡️ أدمن</span>' : ''}
            </td>
            <td dir="ltr" style="font-size:.82rem">${escHtml(u.email)}</td>
            <td>${formatDate(u.created_at)}</td>
            <td>${timeAgo(u.last_seen)}</td>
            <td style="text-align:center">${Number(u.fav_count) || 0}</td>
            <td>
                <span class="online-badge ${u.is_online ? 'online' : 'offline'}">
                    ${u.is_online ? '🟢 أونلاين' : '⚫ غير متصل'}
                </span>
            </td>
        </tr>
    `).join('');
}

function filterUsers() {
    const q      = (document.getElementById('search-users')?.value || '').trim().toLowerCase();
    const filter = document.getElementById('users-filter')?.value || 'all';

    let list = allUsers;
    if (filter === 'online') list = list.filter(u => u.is_online);
    if (filter === 'admin')  list = list.filter(u => u.is_admin);
    if (q) {
        list = list.filter(u =>
            (u.username || '').toLowerCase().includes(q) ||
            (u.email    || '').toLowerCase().includes(q)
        );
    }
    renderUsersTable(list);
}

// ── ربط تبويب المستخدمين بالتحميل ─────────────────────────────────────────
// نستمع على القسم نفسه: عند أول ظهور نحمّل البيانات
document.addEventListener('DOMContentLoaded', () => {
    // نراقب section قسم المستخدمين عبر IntersectionObserver
    const section = document.querySelector('#users-tbody')?.closest('section');
    if (!section) return;
    const obs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            loadUsers();
            obs.disconnect();
        }
    }, { threshold: 0.1 });
    obs.observe(section);
});


// ═══════════════════════════════════════════════════════════════════════════
// 🖼️  صور الرئيسية (site_images)
// ═══════════════════════════════════════════════════════════════════════════

const SITE_IMAGE_LABELS = {
    home_countries: '🌍 قسم الدول',
    home_events:    '🎪 قسم الفعاليات',
    home_recipes:   '🍽️ قسم الوصفات',
    home_plan:      '🗺️ قسم الخطة'
};

let siteImages = {};   // { key: image_url | null }
let siteImagesLoaded = false;

async function loadSiteImages() {
    if (siteImagesLoaded) return;
    siteImagesLoaded = true;
    try {
        const res = await fetch(`${API}/site-images`);
        if (!res.ok) throw new Error('فشل تحميل صور الرئيسية');
        siteImages = await res.json();
        renderSiteImages();
    } catch (e) {
        const grid = document.getElementById('siteImagesGrid');
        if (grid) grid.innerHTML = `<div class="editor-loading" style="color:red">${e.message}</div>`;
    }
}

function renderSiteImages() {
    const grid = document.getElementById('siteImagesGrid');
    if (!grid) return;
    grid.innerHTML = Object.entries(SITE_IMAGE_LABELS).map(([key, label]) => {
        const url = siteImages[key] || '';
        return `
        <div class="si-card" data-key="${key}">
            <div class="si-card-header">
                <span class="si-label">${label}</span>
                ${url ? `<img class="si-preview" src="${url}" alt="${label}" onerror="this.style.display='none'">` : '<div class="si-preview-placeholder">لا توجد صورة</div>'}
            </div>
            <div class="si-card-body">
                <input class="si-url-input" type="url" placeholder="https://..." dir="ltr" value="${url}" data-key="${key}" />
                <div class="si-card-btns">
                    <button class="img-save-btn si-save-btn" onclick="saveSiteImage('${key}',this)">حفظ</button>
                    <button class="img-restore-btn si-restore-btn" onclick="restoreSiteImage('${key}',this)">استرجاع الأصلية</button>
                </div>
            </div>
        </div>`;
    }).join('');
}

async function saveSiteImage(key, btn) {
    const card  = btn.closest('.si-card');
    const input = card.querySelector('.si-url-input');
    const url   = input.value.trim();

    if (url && !url.startsWith('https://')) {
        showToast('الرابط يجب أن يبدأ بـ https://', 'error');
        return;
    }

    const allBtns = card.querySelectorAll('.si-save-btn, .si-restore-btn');
    allBtns.forEach(b => b.disabled = true);

    try {
        const res = await fetch(`${API}/admin/set-site-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, image_url: url || null, email: adminEmail })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'خطأ');

        siteImages[key] = url || null;

        // حدّث المعاينة فوراً
        const prevEl = card.querySelector('.si-preview, .si-preview-placeholder');
        if (url) {
            if (prevEl) prevEl.outerHTML = `<img class="si-preview" src="${url}" alt="" onerror="this.style.display='none'">`;
        } else {
            if (prevEl) prevEl.outerHTML = '<div class="si-preview-placeholder">لا توجد صورة</div>';
        }

        showToast(url ? `تم حفظ صورة ${key}` : `تم استرجاع الأصلية — ${key}`, 'success');
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        allBtns.forEach(b => b.disabled = false);
    }
}

async function restoreSiteImage(key, btn) {
    const card  = btn.closest('.si-card');
    const input = card.querySelector('.si-url-input');
    input.value = '';
    await saveSiteImage(key, btn);
}

// ══════════════════════════════════════════════════════════════════
// ➕  إضافة محتوى جديد
// ══════════════════════════════════════════════════════════════════

let acType = 'city';

function initAddContent() {
    const sel = document.getElementById('ac-country');
    if (!sel || sel.options.length > 1) return;
    sel.innerHTML = '<option value="">— اختر دولة —</option>' +
        allCountries
            .filter(c => c.ready !== false)
            .sort((a, b) => (a.nameAr || '').localeCompare(b.nameAr || '', 'ar'))
            .map(c => `<option value="${c.id}">${c.nameAr || c.id} – ${c.nameEn || ''}</option>`)
            .join('');
    renderAcAdded();
}

function switchAddType(type) {
    acType = type;
    document.querySelectorAll('.ac-type-btn').forEach(b => b.classList.toggle('active', b.dataset.type === type));
    ['city', 'event', 'recipe'].forEach(t => {
        const el = document.getElementById('ac-fields-' + t);
        if (el) el.style.display = t === type ? '' : 'none';
    });
    updateAcPreview();
}

function acVal(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
}

function updateAcPreview() {
    const prev = document.getElementById('ac-preview');
    if (!prev) return;

    const imgPrevMap = { city: 'ac-city-img-prev', event: 'ac-event-img-prev', recipe: 'ac-recipe-img-prev' };
    const imgIdMap   = { city: 'ac-city-img',      event: 'ac-event-img',      recipe: 'ac-recipe-img'      };
    const imgUrl  = acVal(imgIdMap[acType]);
    const prevDiv = document.getElementById(imgPrevMap[acType]);
    if (prevDiv) {
        prevDiv.innerHTML = imgUrl
            ? `<img src="${imgUrl}" style="max-height:70px;border-radius:8px;margin-top:6px;object-fit:cover" onerror="this.style.opacity=.3">`
            : '';
    }

    if (acType === 'city') {
        const name = acVal('ac-city-name') || 'اسم المدينة';
        const desc = acVal('ac-city-desc') || 'وصف المدينة يظهر هنا';
        prev.innerHTML = `
            <div class="cite" style="pointer-events:none;max-width:200px">
                ${imgUrl ? `<img src="${imgUrl}" alt="${name}" class="cite-img" onerror="this.style.opacity=.3">` : '<div class="cite-img" style="background:#e0d8f0;display:flex;align-items:center;justify-content:center;font-size:2rem">🏙️</div>'}
                <span class="name">${name}</span>
                <p class="info">${desc.slice(0, 60)}</p>
                <button class="cite-btn" style="pointer-events:none">تفاصيل</button>
            </div>`;
    } else if (acType === 'event') {
        const name = acVal('ac-event-name') || 'اسم الفعالية';
        const date = acVal('ac-event-date') || '—';
        prev.innerHTML = `
            <div class="event-card" style="pointer-events:none;max-width:320px">
                <button class="event-item" style="pointer-events:none">
                    <div class="event-head">
                        ${imgUrl ? `<img src="${imgUrl}" alt="${name}" onerror="this.style.opacity=.3">` : '<div style="width:72px;height:72px;background:#e0d8f0;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:2rem">🎪</div>'}
                        <div class="event-info">
                            <span class="event-name">${name}</span>
                            <div class="event-meta"><span class="event-tag">📅 ${date}</span></div>
                        </div>
                    </div>
                    <span class="arrow">التفاصيل ⌄</span>
                </button>
            </div>`;
    } else {
        const name = acVal('ac-recipe-name') || 'اسم الوصفة';
        prev.innerHTML = `
            <div class="foods-card" style="pointer-events:none;max-width:200px">
                <button class="recipes-item" style="pointer-events:none">
                    <div class="recipes-head">
                        ${imgUrl ? `<img src="${imgUrl}" alt="${name}" onerror="this.style.opacity=.3">` : '<div style="width:72px;height:72px;background:#e0d8f0;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:2rem">🍽️</div>'}
                        <span>${name}</span>
                    </div>
                    <span class="arrow">الوصفة ⌄</span>
                </button>
            </div>`;
    }
}

async function submitAddContent() {
    const countryId = acVal('ac-country');
    if (!countryId) { showToast('اختر دولة أولاً', 'error'); return; }

    const btn = document.querySelector('.ac-save-btn');
    btn.disabled = true; btn.textContent = '…';

    let endpoint, payload;

    if (acType === 'city') {
        const name = acVal('ac-city-name');
        if (!name) { showToast('أدخل اسم المدينة', 'error'); btn.disabled = false; btn.textContent = '➕ حفظ وإضافة'; return; }
        const enPart = name.includes('–') ? name.split('–')[1].trim().toLowerCase().replace(/\s+/g, '_') : name.toLowerCase().replace(/\s+/g, '_');
        endpoint = `${API}/admin/add-city`;
        payload = {
            admin_email: adminEmail,
            country_slug: countryId,
            name,
            slug: `${countryId}_${enPart}`,
            image_url: acVal('ac-city-img'),
            description: acVal('ac-city-desc'),
            historic: acVal('ac-city-historic'),
            restaurants: acVal('ac-city-restaurants'),
            cafes: acVal('ac-city-cafes'),
            events_list: acVal('ac-city-activities')
        };
    } else if (acType === 'event') {
        const name = acVal('ac-event-name');
        if (!name) { showToast('أدخل اسم الفعالية', 'error'); btn.disabled = false; btn.textContent = '➕ حفظ وإضافة'; return; }
        endpoint = `${API}/admin/add-event`;
        payload = {
            admin_email: adminEmail,
            country_slug: countryId,
            title: name,
            category: acVal('ac-event-category'),
            description: acVal('ac-event-desc'),
            date_info: acVal('ac-event-date'),
            image_url: acVal('ac-event-img'),
            duration: acVal('ac-event-duration'),
            weather: acVal('ac-event-weather'),
            airport: acVal('ac-event-airport'),
            activities: acVal('ac-event-activities'),
            hotel_price: acVal('ac-event-hotel'),
            total_cost: acVal('ac-event-total')
        };
    } else {
        const name = acVal('ac-recipe-name');
        if (!name) { showToast('أدخل اسم الوصفة', 'error'); btn.disabled = false; btn.textContent = '➕ حفظ وإضافة'; return; }
        endpoint = `${API}/admin/add-recipe`;
        payload = {
            admin_email: adminEmail,
            country_slug: countryId,
            title: name,
            category: acVal('ac-recipe-category'),
            image_url: acVal('ac-recipe-img'),
            ingredients: acVal('ac-recipe-ingredients'),
            spices: acVal('ac-recipe-spices'),
            sauces: acVal('ac-recipe-sauces'),
            steps: acVal('ac-recipe-steps')
        };
    }

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (res.status === 404 || res.status === 405 || res.status === 422) {
            _acSetUnavailable();
        } else if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.detail || 'خطأ في الحفظ');
        } else {
            const data = await res.json();
            showToast('تمت الإضافة بنجاح', 'success');
            _saveAcItem({ type: acType, id: data.id || Date.now(), country: countryId, name: payload.title || payload.name, timestamp: Date.now() });
            renderAcAdded();
        }
    } catch (e) {
        const isMissing = e.message.includes('fetch') || e.message.includes('Failed');
        if (isMissing) {
            _acSetUnavailable();
        } else {
            showToast(e.message, 'error');
        }
    } finally {
        btn.disabled = false; btn.textContent = '➕ حفظ وإضافة';
    }
}

function _acSetUnavailable() {
    const n = document.getElementById('ac-unavailable-notice');
    if (n) n.style.display = '';
    const btn = document.querySelector('.ac-save-btn');
    if (btn) btn.disabled = true;
}

function _saveAcItem(item) {
    try {
        const list = JSON.parse(localStorage.getItem('sfr_added_content') || '[]');
        list.unshift(item);
        localStorage.setItem('sfr_added_content', JSON.stringify(list.slice(0, 100)));
    } catch (_) {}
}

function renderAcAdded() {
    try {
        const list = JSON.parse(localStorage.getItem('sfr_added_content') || '[]');
        const wrap = document.getElementById('ac-added-wrap');
        const cont = document.getElementById('ac-added-list');
        if (!wrap || !cont) return;
        if (!list.length) { wrap.style.display = 'none'; return; }
        wrap.style.display = '';
        const icons = { city: '🏙️', event: '🎪', recipe: '🍽️' };
        cont.innerHTML = list.map(item => `
            <div class="ac-added-item">
                <span class="ac-added-type">${icons[item.type] || '📦'} ${item.type}</span>
                <span class="ac-added-name">${escHtml(item.name || '—')}</span>
                <span class="ac-added-country">${item.country || ''}</span>
                <button class="ac-delete-btn" onclick="deleteAcItem('${item.id}', '${item.type}')">🗑️</button>
            </div>`).join('');
    } catch (_) {}
}

async function deleteAcItem(id, type) {
    if (!confirm('تأكيد الحذف من الموقع؟')) return;
    try {
        const res = await fetch(`${API}/admin/delete-${type}?id=${id}&admin_email=${encodeURIComponent(adminEmail)}`, { method: 'DELETE' });
        if (res.status === 404 || res.status === 405) {
            showToast('الحذف غير متاح حالياً، بانتظار تجهيز الخادم', 'error');
        } else if (!res.ok) {
            throw new Error('فشل الحذف');
        } else {
            showToast('تم الحذف', 'success');
        }
    } catch (e) {
        const isMissing = e.message.includes('fetch') || e.message.includes('Failed');
        showToast(isMissing ? 'الحذف غير متاح حالياً، بانتظار تجهيز الخادم' : e.message, 'error');
    }
    try {
        const list = JSON.parse(localStorage.getItem('sfr_added_content') || '[]').filter(i => String(i.id) !== String(id));
        localStorage.setItem('sfr_added_content', JSON.stringify(list));
        renderAcAdded();
    } catch (_) {}
}


// ── التحكم بالتطبيق ──────────────────────────────────────────────────────────
let appConfig = null;

function appEl(id) { return document.getElementById(id); }

async function loadAppConfig() {
    try {
        const res = await fetch(`${API}/app-config`);
        if (!res.ok) throw new Error();
        appConfig = await res.json();
        renderAppConfig();
    } catch {
        showToast('تعذر تحميل إعدادات التطبيق', 'error');
    }
}

function renderAppConfig() {
    const c = appConfig;
    if (!c) return;
    appEl('app-banner-enabled').checked = !!c.banner.enabled;
    appEl('app-banner-title').value = c.banner.title || '';
    appEl('app-banner-text').value = c.banner.text || '';
    appEl('app-banner-image').value = c.banner.image || '';
    appEl('app-banner-tab').value = String(c.banner.tab ?? -1);

    const options = allCountries
        .slice()
        .sort((a, b) => (a.nameAr || '').localeCompare(b.nameAr || '', 'ar'))
        .map(country => {
            const opt = document.createElement('option');
            opt.value = country.id;
            opt.textContent = country.nameAr || country.id;
            return opt;
        });
    for (let i = 0; i < 4; i++) {
        const sel = appEl(`app-featured-${i}`);
        sel.replaceChildren(...options.map(o => o.cloneNode(true)));
        sel.value = (c.featured || [])[i] || '';
    }

    ['countries', 'events', 'recipes', 'plan'].forEach(key => {
        appEl(`app-sec-${key}`).checked = c.sections[key] !== false;
    });

    appEl('app-maint-enabled').checked = !!c.maintenance.enabled;
    appEl('app-maint-message').value = c.maintenance.message || '';
    appEl('app-min-version').value = c.update.min_version || '1.0.0';
    appEl('app-ios-url').value = c.update.ios_url || '';
    appEl('app-android-url').value = c.update.android_url || '';
}

async function saveAppConfig() {
    const image = appEl('app-banner-image').value.trim();
    if (image && !image.startsWith('https://')) {
        showToast('رابط الصورة لازم يبدأ بـ https://', 'error');
        return;
    }
    const version = appEl('app-min-version').value.trim() || '1.0.0';
    if (!/^\d+(\.\d+){0,2}$/.test(version)) {
        showToast('اكتب النسخة كذا: 1.0.0', 'error');
        return;
    }
    const maintenanceOn = appEl('app-maint-enabled').checked;
    if (maintenanceOn && !(appConfig?.maintenance?.enabled)) {
        if (!confirm('متأكد تبي تقفل التطبيق للصيانة؟ كل المستخدمين ما بيقدرون يستخدمونه لين تطفيها.')) return;
    }

    const config = {
        banner: {
            enabled: appEl('app-banner-enabled').checked,
            title: appEl('app-banner-title').value.trim(),
            text: appEl('app-banner-text').value.trim(),
            image,
            tab: Number(appEl('app-banner-tab').value),
        },
        featured: [0, 1, 2, 3].map(i => appEl(`app-featured-${i}`).value).filter(Boolean),
        sections: {
            countries: appEl('app-sec-countries').checked,
            events: appEl('app-sec-events').checked,
            recipes: appEl('app-sec-recipes').checked,
            plan: appEl('app-sec-plan').checked,
        },
        maintenance: {
            enabled: maintenanceOn,
            message: appEl('app-maint-message').value.trim(),
        },
        update: {
            min_version: version,
            ios_url: appEl('app-ios-url').value.trim(),
            android_url: appEl('app-android-url').value.trim(),
        },
    };

    const btn = appEl('app-save-btn');
    btn.disabled = true;
    try {
        const res = await fetch(`${API}/admin/app-config`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ admin_email: adminEmail, config }),
        });
        if (res.status === 404) throw new Error('السيرفر ما تحدّث للحين، ارفع الباك إند على راندر');
        if (!res.ok) throw new Error('فشل الحفظ');
        appConfig = await res.json();
        renderAppConfig();
        showToast('تم حفظ إعدادات التطبيق', 'success');
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        btn.disabled = false;
    }
}

async function sendAppNotification() {
    const title = appEl('app-push-title').value.trim();
    const body = appEl('app-push-body').value.trim();
    if (!title || !body) {
        showToast('اكتب عنوان الإشعار ونصه', 'error');
        return;
    }
    if (!confirm(`يرسل لكل مستخدمي التطبيق:\n\n${title}\n${body}\n\nمتأكد؟`)) return;

    const btn = appEl('app-push-btn');
    btn.disabled = true;
    try {
        const res = await fetch(`${API}/admin/app-notification`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                admin_email: adminEmail,
                title,
                body,
                tab: Number(appEl('app-push-tab').value),
            }),
        });
        if (res.status === 404) throw new Error('الإشعارات ما تفعّلت في السيرفر للحين');
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(typeof err.detail === 'string' ? err.detail : 'ما انرسل الإشعار');
        }
        appEl('app-push-title').value = '';
        appEl('app-push-body').value = '';
        showToast('انرسل الإشعار', 'success');
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        btn.disabled = false;
    }
}
