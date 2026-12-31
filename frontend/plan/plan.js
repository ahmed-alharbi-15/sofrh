const planUser = JSON.parse(localStorage.getItem('safraUser'));
if (!planUser) {
    window.location.href = '/login';
}

document.addEventListener("DOMContentLoaded", () => {

        // ===== أسماء القارات بالعربي (للعرض) =====
        const continentNames = {
                asia: "آسيا",
                europe: "أوروبا",
                africa: "أفريقيا",
                north_america: "أمريكا الشمالية",
                south_america: "أمريكا الجنوبية",
                oceania: "أوقيانوسيا",
        };

        function getCountryLink(country) {
                const continent = String(country.continent).replace(/_/g, '-');
                const fileId = ({ morocco: 'moroco' })[country.id] || country.id;
                return `https://www.sofraah.com/countries/${continent}/${fileId}`;
        }

        // ===== بيانات الدول (١٦١ دولة تغطي كل قارات العالم) =====
        // dailyCost: متوسط تكلفة الفرد باليوم بالريال (إقامة + أكل + تنقل + أنشطة)، غير شامل تذاكر الطيران
        // الأرقام مبنية على متوسطات بيانات سفر حقيقية منشورة (مثل Budget Your Trip) ومحوّلة لتقريب بالريال السعودي
        // ملاحظة: تم استبعاد عدد قليل من الدول التي تشهد حالياً نزاعات مسلحة فعلية لعدم وجود بنية سياحية آمنة فيها
        // عدّل القيم والصور لاحقاً حسب بياناتك الفعلية — مسار الصور img/{id}.jpg
        // meta: وصف مخفي ما يظهر للمستخدم، يستخدمه الكود للفلترة والترتيب فقط
        //   fit: مناسبة الدولة لكل نوع رحلة 0-3 (honeymoon / family / youth)
        //   strength: قوة الدولة في كل فعالية 0-3 (beaches, sea, mountains, safari, amusement, resorts, museums, landmarks)
        //   tier: فئة الميزانية من dailyCost (economy ≤180، mid ≤350، premium ≤600، luxury أعلى)
        //   halal: سهولة الأكل الحلال 0-3 · region: منطقة للتنويع · months: أفضل شهور الزيارة · themes: طابع الرحلة
        //   tripTypes و activities تحت مشتقة من meta (نوع الرحلة: honeymoon/family ≥2، youth ≥1 — الفعالية ≥2)
        const countries =
                [
                        {
                                "id": "uae",
                                "nameAr": "الامارات",
                                "nameEn": "UAE",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/UAE.jpg",
                                "dailyCost": 490,
                                "durationMin": 3,
                                "durationMax": 7,
                                "tripTypes": [
                                        "family",
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "amusement",
                                        "resorts",
                                        "landmarks",
                                        "sea",
                                        "museums"
                                ],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 1, "amusement": 3, "resorts": 3, "museums": 2, "landmarks": 3}, "tier": "premium", "halal": 3, "region": "gulf", "months": [11,12,1,2,3], "themes": ["city", "shopping", "desert", "luxury"]}
                        },
                        {
                                "id": "qatar",
                                "nameAr": "قطر",
                                "nameEn": "Qatar",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Qatar.jpg",
                                "dailyCost": 450,
                                "durationMin": 3,
                                "durationMax": 6,
                                "tripTypes": [
                                        "family",
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "museums",
                                        "landmarks",
                                        "resorts",
                                        "amusement"
                                ],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 2, "family": 3, "youth": 2}, "strength": {"beaches": 2, "sea": 1, "mountains": 0, "safari": 0, "amusement": 2, "resorts": 3, "museums": 3, "landmarks": 2}, "tier": "premium", "halal": 3, "region": "gulf", "months": [11,12,1,2,3], "themes": ["city", "shopping", "culture", "desert"]}
                        },
                        {
                                "id": "kuwait",
                                "nameAr": "الكويت",
                                "nameEn": "Kuwait",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Kuwait.jpg",
                                "dailyCost": 340,
                                "durationMin": 2,
                                "durationMax": 5,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "amusement",
                                        "museums"
                                ],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 2}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 2, "resorts": 1, "museums": 2, "landmarks": 2}, "tier": "mid", "halal": 3, "region": "gulf", "months": [11,12,1,2,3], "themes": ["city", "shopping", "food"]}
                        },
                        {
                                "id": "bahrain",                                "nameAr": "البحرين",
                                "nameEn": "Bahrain",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1792854507/bahrain.jpg",
                                "dailyCost": 320,
                                "durationMin": 2,
                                "durationMax": 4,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "amusement",
                                        "sea",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 2}, "strength": {"beaches": 2, "sea": 2, "mountains": 0, "safari": 0, "amusement": 2, "resorts": 2, "museums": 2, "landmarks": 2}, "tier": "mid", "halal": 3, "region": "gulf", "months": [11,12,1,2,3], "themes": ["city", "culture", "food"]}
                        },
                        {
                                "id": "oman",                                "nameAr": "عمان",
                                "nameEn": "Oman",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/oman-logo.jpg",
                                "dailyCost": 280,
                                "durationMin": 4,
                                "durationMax": 8,
                                "tripTypes": [
                                        "family",
                                        "youth",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "mountains",
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "أكتوبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 3, "safari": 1, "amusement": 0, "resorts": 3, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "gulf", "months": [10,11,12,1,2,3,4], "themes": ["nature", "desert", "relax", "diving", "adventure"]}
                        },
                        {
                                "id": "saudi",
                                "nameAr": "السعودية",
                                "nameEn": "Saudi Arabia",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Riyadh_Skyline.jpg",
                                "dailyCost": 300,
                                "durationMin": 3,
                                "durationMax": 7,
                                "tripTypes": [
                                        "family",
                                        "youth",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "landmarks",
                                        "mountains",
                                        "beaches",
                                        "resorts",
                                        "sea",
                                        "amusement",
                                        "museums"
                                ],
                                "bestTime": "أكتوبر - أبريل",
                                "meta": {"fit": {"honeymoon": 2, "family": 3, "youth": 3}, "strength": {"beaches": 2, "sea": 3, "mountains": 3, "safari": 1, "amusement": 2, "resorts": 2, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "gulf", "months": [10,11,12,1,2,3,4], "themes": ["religious", "culture", "desert", "nature", "diving"]}
                        },
                        {
                                "id": "jordan",                                "nameAr": "الأردن",
                                "nameEn": "Jordan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/jordan-logo.jpg",
                                "dailyCost": 360,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "family",
                                        "youth",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "landmarks",
                                        "mountains",
                                        "sea",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 2, "family": 3, "youth": 3}, "strength": {"beaches": 1, "sea": 2, "mountains": 2, "safari": 1, "amusement": 0, "resorts": 2, "museums": 2, "landmarks": 3}, "tier": "premium", "halal": 3, "region": "levant", "months": [3,4,5,9,10,11], "themes": ["culture", "desert", "adventure"]}
                        },
                        {
                                "id": "lebanon",
                                "nameAr": "لبنان",
                                "nameEn": "Lebanon",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/lebanon-logo.jpg",
                                "dailyCost": 250,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "beaches",
                                        "sea",
                                        "museums"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "levant", "months": [4,5,6,9,10], "themes": ["food", "culture", "nature"]}
                        },
                        {
                                "id": "turkey",
                                "nameAr": "تركيا",
                                "nameEn": "Turkey",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Turkey.jpg",
                                "dailyCost": 250,
                                "durationMin": 7,
                                "durationMax": 14,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "mountains",
                                        "landmarks",
                                        "museums",
                                        "amusement",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 2, "family": 3, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 2, "safari": 0, "amusement": 2, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "turkey_caucasus", "months": [4,5,6,9,10], "themes": ["culture", "shopping", "food", "city"]}
                        },
                        {
                                "id": "maldives",
                                "nameAr": "المالديف",
                                "nameEn": "Maldives",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Maldives.jpg",
                                "dailyCost": 1120,
                                "durationMin": 5,
                                "durationMax": 10,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 0}, "tier": "luxury", "halal": 2, "region": "indian_ocean", "months": [11,12,1,2,3,4], "themes": ["islands", "relax", "diving", "luxury"]}
                        },
                        {
                                "id": "srilanka",
                                "nameAr": "سريلانكا",
                                "nameEn": "Sri Lanka",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1792854609/srilanka.avif",
                                "dailyCost": 200,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": ["family", "youth"],
                                "activities": [
                                        "safari",
                                        "mountains",
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 2, "safari": 3, "amusement": 0, "resorts": 2, "museums": 1, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "south_asia", "months": [12,1,2,3,4], "themes": ["nature", "culture", "wildlife"]}
                        },
                        {
                                "id": "china",
                                "nameAr": "الصين",
                                "nameEn": "China",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/China.jpg",
                                "dailyCost": 300,
                                "durationMin": 8,
                                "durationMax": 15,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "museums",
                                        "landmarks",
                                        "amusement",
                                        "mountains"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 1, "amusement": 3, "resorts": 1, "museums": 3, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "east_asia", "months": [4,5,9,10], "themes": ["culture", "city", "food", "shopping"]}
                        },
                        {
                                "id": "korea",
                                "nameAr": "كوريا الجنوبية",
                                "nameEn": "South Korea",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1788074378/South_Korea.jpg",
                                "dailyCost": 420,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "amusement",
                                        "museums",
                                        "landmarks",
                                        "mountains"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 2, "family": 3, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 2, "safari": 0, "amusement": 3, "resorts": 1, "museums": 2, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "east_asia", "months": [4,5,6,9,10,11], "themes": ["city", "shopping", "culture", "food"]}
                        },
                        {
                                "id": "japan",
                                "nameAr": "اليابان",
                                "nameEn": "Japan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/japan-logo.jpg",
                                "dailyCost": 460,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "amusement",
                                        "mountains",
                                        "resorts"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 3, "safari": 0, "amusement": 3, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "premium", "halal": 1, "region": "east_asia", "months": [3,4,5,10,11], "themes": ["culture", "city", "food", "shopping", "snow"]}
                        },
                        {
                                "id": "thailand",
                                "nameAr": "تايلاند",
                                "nameEn": "Thailand",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Thailand.jpg",
                                "dailyCost": 210,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "amusement",
                                        "mountains",
                                        "resorts"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 2, "safari": 1, "amusement": 2, "resorts": 3, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 2, "region": "southeast_asia", "months": [11,12,1,2,3], "themes": ["islands", "food", "shopping", "relax", "diving"]}
                        },
                        {
                                "id": "vietnam",
                                "nameAr": "فيتنام",
                                "nameEn": "Vietnam",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Vietnam.jpg",
                                "dailyCost": 225,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "mountains",
                                        "landmarks",
                                        "resorts"
                                ],
                                "bestTime": "فبراير - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 3, "mountains": 3, "safari": 0, "amusement": 1, "resorts": 2, "museums": 1, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "southeast_asia", "months": [2,3,4,8,9,10], "themes": ["nature", "food", "culture"]}
                        },
                        {
                                "id": "indonesia",
                                "nameAr": "اندونيسيا",
                                "nameEn": "Indonesia",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Indonesia_logo.png",
                                "dailyCost": 210,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth",
                                        "honeymoon",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "mountains",
                                        "landmarks",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - أكتوبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 3, "safari": 1, "amusement": 1, "resorts": 3, "museums": 1, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "southeast_asia", "months": [4,5,6,7,8,9,10], "themes": ["islands", "nature", "relax", "diving"]}
                        },
                        {
                                "id": "malaysia",
                                "nameAr": "ماليزيا",
                                "nameEn": "Malaysia",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Malaysia.jpg",
                                "dailyCost": 230,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "amusement",
                                        "sea",
                                        "mountains",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "يونيو - أغسطس",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 2, "safari": 1, "amusement": 3, "resorts": 3, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "southeast_asia", "months": [3,4,5,6,7,8,9,10], "themes": ["nature", "shopping", "city", "islands", "food"]}
                        },
                        {
                                "id": "singapore",
                                "nameAr": "سنغافورة",
                                "nameEn": "Singapore",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Singapore.jpg",
                                "dailyCost": 580,
                                "durationMin": 3,
                                "durationMax": 5,
                                "tripTypes": ["family", "youth"],
                                "activities": [
                                        "amusement",
                                        "landmarks",
                                        "museums",
                                        "resorts"
                                ],
                                "bestTime": "فبراير - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 3, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "premium", "halal": 2, "region": "southeast_asia", "months": [2,3,4,7,8,9], "themes": ["city", "shopping", "food"]}
                        },
                        {
                                "id": "philippines",
                                "nameAr": "الفلبين",
                                "nameEn": "Philippines",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Philippines.jpg",
                                "dailyCost": 230,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "mountains",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - مايو",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "southeast_asia", "months": [12,1,2,3,4,5], "themes": ["islands", "diving", "nature"]}
                        },
                        {
                                "id": "india",
                                "nameAr": "الهند",
                                "nameEn": "India",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/India.jpg",
                                "dailyCost": 150,
                                "durationMin": 8,
                                "durationMax": 15,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "mountains",
                                        "beaches",
                                        "safari",
                                        "resorts"
                                ],
                                "bestTime": "أكتوبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 1, "mountains": 3, "safari": 3, "amusement": 1, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "economy", "halal": 2, "region": "south_asia", "months": [10,11,12,1,2,3], "themes": ["culture", "food", "religious", "nature"]}
                        },
                        {
                                "id": "nepal",                                "nameAr": "نيبال",
                                "nameEn": "Nepal",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/nepal-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "safari"
                                ],
                                "bestTime": "أكتوبر - نوفمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 2, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 1, "region": "south_asia", "months": [3,4,5,10,11], "themes": ["adventure", "nature", "snow"]}
                        },
                        {
                                "id": "cambodia",
                                "nameAr": "كمبوديا",
                                "nameEn": "Cambodia",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/cambodia-logo.jpg",
                                "dailyCost": 190,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 1, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "southeast_asia", "months": [11,12,1,2,3], "themes": ["culture"]}
                        },
                        {
                                "id": "laos",
                                "nameAr": "لاوس",
                                "nameEn": "Laos",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/laos-logo.jpg",
                                "dailyCost": 90,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 1, "region": "southeast_asia", "months": [11,12,1,2,3], "themes": ["nature", "culture"]}
                        },
                                                {
                                "id": "taiwan",
                                "ready": false,
                                "nameAr": "تايوان",
                                "nameEn": "Taiwan",
                                "continent": "asia",
                                "img": "/img/coming-soon.jpg",
                                "dailyCost": 300,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "amusement",
                                        "museums"
                                ],
                                "bestTime": "أكتوبر - ديسمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 3, "safari": 0, "amusement": 2, "resorts": 0, "museums": 2, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "east_asia", "months": [10,11,12,1,2,3,4], "themes": ["food", "city", "nature"]}
                        },
                        {
                                "id": "georgia",                                "nameAr": "جورجيا",
                                "nameEn": "Georgia",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1795041018/georgia.webp",
                                "dailyCost": 135,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 3, "safari": 0, "amusement": 1, "resorts": 2, "museums": 2, "landmarks": 2}, "tier": "economy", "halal": 1, "region": "turkey_caucasus", "months": [5,6,7,8,9,10], "themes": ["nature", "food", "snow"]}
                        },
                        {
                                "id": "armenia",
                                "nameAr": "أرمينيا",
                                "nameEn": "Armenia",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/armenia-logo.jpg",
                                "dailyCost": 135,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 2, "landmarks": 3}, "tier": "economy", "halal": 1, "region": "turkey_caucasus", "months": [5,6,7,8,9,10], "themes": ["culture", "nature"]}
                        },
                        {
                                "id": "azerbaijan",
                                "nameAr": "أذربيجان",
                                "nameEn": "Azerbaijan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1792602450/baku.jpg",
                                "dailyCost": 190,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 2, "family": 3, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 3, "safari": 0, "amusement": 1, "resorts": 2, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "turkey_caucasus", "months": [4,5,6,9,10], "themes": ["city", "nature", "culture", "snow"]}
                        },
                        {
                                "id": "kazakhstan",
                                "nameAr": "كازاخستان",
                                "nameEn": "Kazakhstan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/kazakhstan-logo.jpg",
                                "dailyCost": 90,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 1, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 2, "region": "central_asia", "months": [5,6,7,8,9], "themes": ["nature", "snow", "city"]}
                        },
                        {
                                "id": "iran",
                                "nameAr": "إيران",
                                "nameEn": "Iran",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/iran-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "mountains"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 1, "sea": 1, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 3, "landmarks": 3}, "tier": "economy", "halal": 3, "region": "west_asia", "months": [3,4,5,9,10,11], "themes": ["culture", "religious"]}
                        },
                        {
                                "id": "pakistan",
                                "nameAr": "باكستان",
                                "nameEn": "Pakistan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/pakistan-logo.jpg",
                                "dailyCost": 110,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 3, "region": "south_asia", "months": [4,5,6,7,8,9,10], "themes": ["nature", "adventure", "religious"]}
                        },
                        {
                                "id": "bangladesh",
                                "nameAr": "بنغلاديش",
                                "nameEn": "Bangladesh",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/bangladesh-logo.jpg",
                                "dailyCost": 110,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "أكتوبر - مارس",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 3, "region": "south_asia", "months": [11,12,1,2], "themes": ["nature"]}
                        },
                        {
                                "id": "bhutan",
                                "nameAr": "بوتان",
                                "nameEn": "Bhutan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/bhutan-logo.jpg",
                                "dailyCost": 700,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 3}, "tier": "luxury", "halal": 0, "region": "south_asia", "months": [3,4,5,10,11], "themes": ["nature", "culture"]}
                        },
                        {
                                "id": "myanmar",
                                "nameAr": "ميانمار",
                                "nameEn": "Myanmar",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/myanmar-logo.jpg",
                                "dailyCost": 140,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 1, "sea": 1, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 3}, "tier": "economy", "halal": 1, "region": "southeast_asia", "months": [11,12,1,2], "themes": ["culture"]}
                        },
                        {
                                "id": "brunei",
                                "nameAr": "بروناي",
                                "nameEn": "Brunei",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/brunei-logo.jpg",
                                "dailyCost": 350,
                                "durationMin": 3,
                                "durationMax": 5,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مارس - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 1, "amusement": 1, "resorts": 1, "museums": 2, "landmarks": 2}, "tier": "mid", "halal": 3, "region": "southeast_asia", "months": [1,2,3,4,5], "themes": ["religious", "culture", "nature"]}
                        },
                        {
                                "id": "mongolia",
                                "nameAr": "منغوليا",
                                "nameEn": "Mongolia",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/mongolia-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "safari"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 2, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "economy", "halal": 1, "region": "central_asia", "months": [6,7,8], "themes": ["adventure", "nature"]}
                        },
                        {
                                "id": "uzbekistan",
                                                                "nameAr": "أوزبكستان",
                                "nameEn": "Uzbekistan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/uzbekistan-logo.jpg",
                                "dailyCost": 140,
                                "durationMin": 6,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 1, "museums": 3, "landmarks": 3}, "tier": "economy", "halal": 3, "region": "central_asia", "months": [4,5,9,10], "themes": ["culture", "religious", "food"]}
                        },
                        {
                                "id": "kyrgyzstan",
                                "nameAr": "قيرغيزستان",
                                "nameEn": "Kyrgyzstan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/kyrgyzstan-logo.jpg",
                                "dailyCost": 120,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "central_asia", "months": [6,7,8,9], "themes": ["adventure", "nature"]}
                        },
                        {
                                "id": "tajikistan",
                                "nameAr": "طاجيكستان",
                                "nameEn": "Tajikistan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/tajikistan-logo.jpg",
                                "dailyCost": 110,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "central_asia", "months": [6,7,8,9], "themes": ["adventure", "nature"]}
                        },
                        {
                                "id": "turkmenistan",
                                                                "nameAr": "تركمانستان",
                                "nameEn": "Turkmenistan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/turkmenistan-logo.jpg",
                                "dailyCost": 250,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 3, "region": "central_asia", "months": [4,5,9,10], "themes": ["culture", "desert"]}
                        },
                        {
                                "id": "timorleste",
                                "nameAr": "تيمور الشرقية",
                                "nameEn": "Timor-Leste",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/timorleste-logo.jpg",
                                "dailyCost": 170,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - نوفمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 2, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "economy", "halal": 1, "region": "southeast_asia", "months": [5,6,7,8,9,10,11], "themes": ["diving", "nature"]}
                        },
                        {
                                "id": "egypt",
                                "nameAr": "مصر",
                                "nameEn": "Egypt",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/egypt-logo.jpeg",
                                "dailyCost": 170,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "family",
                                        "youth",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "sea",
                                        "beaches",
                                        "resorts"
                                ],
                                "bestTime": "أكتوبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 1, "amusement": 1, "resorts": 3, "museums": 3, "landmarks": 3}, "tier": "economy", "halal": 3, "region": "north_africa", "months": [10,11,12,1,2,3,4], "themes": ["culture", "diving", "relax", "religious"]}
                        },
                        {
                                "id": "morocco",
                                "nameAr": "المغرب",
                                "nameEn": "Morocco",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/moroco-logo.jpg",
                                "dailyCost": 210,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "landmarks",
                                        "mountains",
                                        "beaches",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 2, "sea": 1, "mountains": 3, "safari": 1, "amusement": 0, "resorts": 2, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "north_africa", "months": [3,4,5,9,10,11], "themes": ["culture", "food", "desert", "shopping"]}
                        },
                        {
                                "id": "tunisia",
                                "nameAr": "تونس",
                                "nameEn": "Tunisia",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/tunisia-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": ["family", "youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 2, "museums": 2, "landmarks": 2}, "tier": "economy", "halal": 3, "region": "north_africa", "months": [4,5,6,9,10], "themes": ["relax", "culture", "desert"]}
                        },
                        {
                                "id": "kenya",
                                "nameAr": "كينيا",
                                "nameEn": "Kenya",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Kenya.jpg",
                                "dailyCost": 460,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "safari",
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "يونيو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 1, "safari": 3, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "east_africa", "months": [1,2,7,8,9,10], "themes": ["wildlife", "adventure"]}
                        },
                        {
                                "id": "rwanda",
                                "nameAr": "رواندا",
                                "nameEn": "Rwanda",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/rwanda-logo.jpg",
                                "dailyCost": 750,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari",
                                        "mountains"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 3, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 1}, "tier": "luxury", "halal": 1, "region": "east_africa", "months": [6,7,8,9,12,1,2], "themes": ["wildlife", "nature"]}
                        },
                        {
                                "id": "southafrica",
                                "nameAr": "جنوب افريقيا",
                                "nameEn": "South Africa",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1788074377/south-_africa.jpg",
                                "dailyCost": 300,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "safari",
                                        "landmarks",
                                        "mountains",
                                        "beaches",
                                        "sea",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 3, "safari": 3, "amusement": 1, "resorts": 2, "museums": 2, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "southern_africa", "months": [9,10,11,12,1,2,3,4], "themes": ["wildlife", "nature", "city", "food"]}
                        },
                        {
                                "id": "tanzania",
                                "nameAr": "تنزانيا",
                                "nameEn": "Tanzania",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Tanzania.jpg",
                                "dailyCost": 620,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "safari",
                                        "beaches",
                                        "sea",
                                        "mountains",
                                        "resorts"
                                ],
                                "bestTime": "يونيو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 2, "safari": 3, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 1}, "tier": "luxury", "halal": 2, "region": "east_africa", "months": [1,2,6,7,8,9,10], "themes": ["wildlife", "islands", "relax"]}
                        },
                        {
                                "id": "ethiopia",
                                "nameAr": "اثيوبيا",
                                "nameEn": "Ethiopia",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/ethiopia-logo.jpg",
                                "dailyCost": 95,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "أكتوبر - يناير",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 1, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 3}, "tier": "economy", "halal": 2, "region": "horn_africa", "months": [10,11,12,1,2,3], "themes": ["culture", "adventure"]}
                        },
                        {
                                "id": "namibia",
                                "nameAr": "ناميبيا",
                                "nameEn": "Namibia",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/namibia-logo.jpg",
                                "dailyCost": 350,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari",
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 1, "mountains": 2, "safari": 3, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 2}, "tier": "mid", "halal": 0, "region": "southern_africa", "months": [5,6,7,8,9,10], "themes": ["desert", "wildlife", "adventure"]}
                        },
                        {
                                "id": "uganda",
                                "nameAr": "اوغندا",
                                "nameEn": "Uganda",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/uganda-logo.jpg",
                                "dailyCost": 560,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari",
                                        "mountains"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 3, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "east_africa", "months": [6,7,8,9,12,1,2], "themes": ["wildlife", "adventure"]}
                        },
                        {
                                "id": "seychelles",
                                "nameAr": "سيشل",
                                "nameEn": "Seychelles",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/seychelles-logo.jpg",
                                "dailyCost": 850,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - مايو",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 0}, "tier": "luxury", "halal": 1, "region": "indian_ocean", "months": [4,5,10,11], "themes": ["islands", "relax", "diving", "luxury"]}
                        },
                        {
                                "id": "mauritius",
                                "nameAr": "موريشيوس",
                                "nameEn": "Mauritius",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/mauritius-logo.jpg",
                                "dailyCost": 500,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "مايو - ديسمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 2}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 1, "resorts": 3, "museums": 1, "landmarks": 1}, "tier": "premium", "halal": 2, "region": "indian_ocean", "months": [5,6,7,8,9,10,11,12], "themes": ["islands", "relax"]}
                        },
                        {
                                "id": "algeria",
                                "nameAr": "الجزائر",
                                "nameEn": "Algeria",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/algeria-logo.jpg",
                                "dailyCost": 170,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks",
                                        "mountains"
                                ],
                                "bestTime": "مارس - مايو",
                                "meta": {"fit": {"honeymoon": 0, "family": 2, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 3}, "tier": "economy", "halal": 3, "region": "north_africa", "months": [3,4,5,10,11], "themes": ["desert", "culture"]}
                        },
                        {
                                "id": "nigeria",
                                "nameAr": "نيجيريا",
                                "nameEn": "Nigeria",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/nigeria-logo.jpg",
                                "dailyCost": 230,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "mid", "halal": 2, "region": "west_africa", "months": [11,12,1,2], "themes": ["city"]}
                        },
                        {
                                "id": "ghana",
                                "nameAr": "غانا",
                                "nameEn": "Ghana",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/ghana-logo.jpg",
                                "dailyCost": 200,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks"
                                ],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 2, "sea": 1, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 2, "region": "west_africa", "months": [11,12,1,2,3], "themes": ["culture"]}
                        },
                        {
                                "id": "senegal",
                                "nameAr": "السنغال",
                                "nameEn": "Senegal",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/senegal-logo.jpg",
                                "dailyCost": 220,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks"
                                ],
                                "bestTime": "نوفمبر - مايو",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 2, "sea": 1, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 3, "region": "west_africa", "months": [11,12,1,2,3,4,5], "themes": ["culture"]}
                        },
                        {
                                "id": "ivorycoast",
                                "nameAr": "ساحل العاج",
                                "nameEn": "Ivory Coast",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/ivorycoast-logo.jpg",
                                "dailyCost": 240,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 2, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 2, "region": "west_africa", "months": [11,12,1,2,3], "themes": []}
                        },
                        {
                                "id": "cameroon",
                                "nameAr": "الكاميرون",
                                "nameEn": "Cameroon",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/cameroon-logo.jpg",
                                "dailyCost": 230,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "safari"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 1, "sea": 0, "mountains": 2, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 2, "region": "central_africa", "months": [11,12,1,2], "themes": ["nature"]}
                        },
                        {
                                "id": "gabon",
                                "nameAr": "الغابون",
                                "nameEn": "Gabon",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/gabon-logo.jpg",
                                "dailyCost": 400,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 1, "sea": 1, "mountains": 1, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "central_africa", "months": [6,7,8,9], "themes": ["wildlife"]}
                        },
                        {
                                "id": "congo",
                                "nameAr": "الكونغو",
                                "nameEn": "Republic of Congo",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/congo-logo.jpg",
                                "dailyCost": 380,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "central_africa", "months": [6,7,8,9], "themes": ["wildlife"]}
                        },
                        {
                                "id": "zambia",
                                "nameAr": "زامبيا",
                                "nameEn": "Zambia",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/zambia-logo.jpg",
                                "dailyCost": 480,
                                "durationMin": 6,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 3, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9,10], "themes": ["wildlife", "adventure"]}
                        },
                        {
                                "id": "zimbabwe",
                                "nameAr": "زيمبابوي",
                                "nameEn": "Zimbabwe",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/zimbabwe-logo.jpg",
                                "dailyCost": 420,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 3, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9,10], "themes": ["wildlife"]}
                        },
                        {
                                "id": "botswana",
                                "nameAr": "بوتسوانا",
                                "nameEn": "Botswana",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/botswana-logo.avif",
                                "dailyCost": 650,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "safari",
                                        "resorts"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 3, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 0}, "tier": "luxury", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9,10], "themes": ["wildlife", "luxury"]}
                        },
                        {
                                "id": "mozambique",
                                "nameAr": "موزمبيق",
                                "nameEn": "Mozambique",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/mozambique-logo.avif",
                                "dailyCost": 350,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "مايو - نوفمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9,10,11], "themes": ["islands", "diving"]}
                        },
                        {
                                "id": "malawi",
                                "nameAr": "مالاوي",
                                "nameEn": "Malawi",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/malawi-logo.avif",
                                "dailyCost": 250,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 1, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9,10], "themes": ["nature"]}
                        },
                        {
                                "id": "madagascar",
                                "nameAr": "مدغشقر",
                                "nameEn": "Madagascar",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/madagascar-logo.webp",
                                "dailyCost": 280,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "safari",
                                        "sea"
                                ],
                                "bestTime": "أبريل - نوفمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 1, "safari": 2, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "indian_ocean", "months": [4,5,6,7,8,9,10,11], "themes": ["nature", "wildlife"]}
                        },
                        {
                                "id": "comoros",
                                
                                "nameAr": "جزر القمر",
                                "nameEn": "Comoros",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/comoros-logo.jpg",
                                "dailyCost": 300,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - نوفمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 0, "youth": 2}, "strength": {"beaches": 2, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 3, "region": "indian_ocean", "months": [5,6,7,8,9,10], "themes": ["islands"]}
                        },
                        {
                                "id": "capeverde",
                                "nameAr": " الراس الاخضر",
                                "nameEn": "Cape Verde",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/capeverde-logo.avif",
                                "dailyCost": 350,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "نوفمبر - يونيو",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 2}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 0, "region": "west_africa", "months": [11,12,1,2,3,4,5,6], "themes": ["relax", "islands"]}
                        },
                        {
                                "id": "gambia",
                                "nameAr": "غامبيا",
                                "nameEn": "Gambia",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/gambia-logo.avif",
                                "dailyCost": 220,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches"
                                ],
                                "bestTime": "نوفمبر - مايو",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 2, "sea": 1, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 3, "region": "west_africa", "months": [11,12,1,2,3,4,5], "themes": ["relax"]}
                        },
                        {
                                "id": "benin",
                                "nameAr": "بنين",
                                "nameEn": "Benin",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/benin-logo.jpg",
                                "dailyCost": 200,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 1, "sea": 0, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 2, "region": "west_africa", "months": [11,12,1,2,3], "themes": ["culture"]}
                        },
                        {
                                "id": "togo",
                                "nameAr": "توغو",
                                "nameEn": "Togo",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/togo-logo.webp",
                                "dailyCost": 200,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 1, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 2, "region": "west_africa", "months": [11,12,1,2,3], "themes": []}
                        },
                        {
                                "id": "djibouti",
                                "nameAr": "جيبوتي",
                                "nameEn": "Djibouti",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/djibouti-logo.jpg",
                                "dailyCost": 300,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "sea"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 1, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 3, "region": "horn_africa", "months": [11,12,1,2], "themes": ["diving", "desert"]}
                        },
                        {
                                "id": "angola",
                                "nameAr": "انغولا",
                                "nameEn": "Angola",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/angola-logo.jpg",
                                "dailyCost": 450,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 2, "sea": 1, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "mauritania",
                                "nameAr": "موريتانيا",
                                "nameEn": "Mauritania",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/mauritania-logo.jpg",
                                "dailyCost": 230,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "نوفمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 1, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 2}, "tier": "mid", "halal": 3, "region": "north_africa", "months": [11,12,1,2,3], "themes": ["desert"]}
                        },
                        {
                                "id": "guinea",
                                "nameAr": "غينيا",
                                "nameEn": "Guinea",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/guinea-logo.jpg",
                                "dailyCost": 230,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 1, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 3, "region": "west_africa", "months": [11,12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "iceland",
                                "nameAr": "ايسلندا",
                                "nameEn": "Iceland",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/icelanda.jpg",
                                "dailyCost": 750,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "يونيو - أغسطس",
                                "meta": {"fit": {"honeymoon": 3, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 1, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "luxury", "halal": 0, "region": "northern_europe", "months": [6,7,8], "themes": ["nature", "adventure", "snow"]}
                        },
                        {
                                "id": "uk",

                                "nameAr": "بريطانيا",
                                "nameEn": "United Kingdom",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794956781/uk.jpg",
                                "dailyCost": 690,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "amusement"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 2, "resorts": 1, "museums": 3, "landmarks": 3}, "tier": "luxury", "halal": 2, "region": "western_europe", "months": [5,6,7,8,9], "themes": ["city", "shopping", "culture"]}
                        },
                        {
                                "id": "france",
                                "nameAr": "فرنسا",
                                "nameEn": "France",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794778648/france.jpg",
                                "dailyCost": 550,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "family",
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "beaches",
                                        "sea",
                                        "mountains",
                                        "amusement",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 2, "safari": 0, "amusement": 3, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [4,5,6,9,10], "themes": ["city", "culture", "food", "shopping"]}
                        },
                        {
                                "id": "italy",
                                "nameAr": "ايطاليا",
                                "nameEn": "Italy",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1788072054/italy_logo.webp",
                                "dailyCost": 660,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "beaches",
                                        "sea",
                                        "mountains",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 2, "safari": 0, "amusement": 1, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "luxury", "halal": 1, "region": "southern_europe", "months": [4,5,6,9,10], "themes": ["culture", "food"]}
                        },
                        {
                                "id": "spain",
                                "nameAr": "إسبانيا",
                                "nameEn": "Spain",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794006911/spain.jpg",
                                "dailyCost": 420,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "museums",
                                        "sea",
                                        "mountains",
                                        "amusement",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 2, "safari": 0, "amusement": 2, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "premium", "halal": 1, "region": "southern_europe", "months": [4,5,6,9,10], "themes": ["culture", "food", "relax"]}
                        },
                        {
                                "id": "germany",
                                "nameAr": "ألمانيا",
                                "nameEn": "Germany",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794788940/germany.jpg",
                                "dailyCost": 460,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "mountains",
                                        "amusement"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 0, "amusement": 2, "resorts": 1, "museums": 3, "landmarks": 3}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [5,6,7,8,9], "themes": ["city", "culture"]}
                        },
                        {
                                "id": "switzerland",
                                "nameAr": "سويسرا",
                                "nameEn": "Switzerland",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1788074385/Switzerland_logo.jpg",
                                "dailyCost": 850,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 1, "resorts": 2, "museums": 2, "landmarks": 2}, "tier": "luxury", "halal": 1, "region": "western_europe", "months": [6,7,8,9,12,1,2,3], "themes": ["nature", "snow", "luxury"]}
                        },
                        {
                                "id": "greece",
                                "nameAr": "اليونان",
                                "nameEn": "Greece",
                                "continent": "europe",
                                "img": "/img/greece-santorini.jpg",
                                "dailyCost": 380,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "honeymoon",
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "premium", "halal": 1, "region": "southern_europe", "months": [5,6,9,10], "themes": ["islands", "culture", "relax"]}
                        },
                        {
                                "id": "portugal",
                                "nameAr": "البرتغال",
                                "nameEn": "Portugal",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794075734/portugal.jpg",
                                "dailyCost": 350,
                                "durationMin": 6,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "sea",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 1, "resorts": 2, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "southern_europe", "months": [4,5,6,9,10], "themes": ["relax", "food", "culture"]}
                        },
                        {
                                "id": "netherlands",
                                "nameAr": "هولندا",
                                "nameEn": "Netherlands",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1795134765/netherlands.jpg",
                                "dailyCost": 560,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": ["family", "youth"],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "amusement"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 2, "resorts": 0, "museums": 3, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [4,5,9], "themes": ["city", "culture"]}
                        },
                        {
                                "id": "austria",
                                "nameAr": "النمسا",
                                "nameEn": "Austria",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1795129995/austria.jpg",
                                "dailyCost": 480,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "family",
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 1, "resorts": 2, "museums": 3, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [6,7,8,9,12,1,2,3], "themes": ["nature", "snow", "culture"]}
                        },
                        {
                                "id": "czechrepublic",
                                "nameAr": "التشيك",
                                "nameEn": "Czech Republic",
                                "continent": "europe",
                                "img": "/img/czechrepublic-charles-bridge.jpg",
                                "dailyCost": 300,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 1, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "central_europe", "months": [4,5,6,9,10], "themes": ["city", "culture"]}
                        },
                        {
                                "id": "hungary",
                                "nameAr": "المجر",
                                "nameEn": "Hungary",
                                "continent": "europe",
                                "img": "/img/hungary-parliament.jpg",
                                "dailyCost": 270,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 2, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "central_europe", "months": [4,5,6,9,10], "themes": ["city", "culture"]}
                        },
                        {
                                "id": "poland",
                                "nameAr": "بولندا",
                                "nameEn": "Poland",
                                "continent": "europe",
                                "img": "/img/poland-cloth-hall.jpg",
                                "dailyCost": 280,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "mountains"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 1, "sea": 0, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "central_europe", "months": [5,6,7,8,9], "themes": ["city", "culture"]}
                        },
                        {
                                "id": "croatia",
                                "nameAr": "كرواتيا",
                                "nameEn": "Croatia",
                                "continent": "europe",
                                "img": "/img/croatia-dubrovnik.jpg",
                                "dailyCost": 350,
                                "durationMin": 6,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "honeymoon",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 2, "museums": 1, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "balkans", "months": [5,6,9], "themes": ["islands", "relax", "culture"]}
                        },
                        {
                                "id": "norway",
                                "nameAr": "النرويج",
                                "nameEn": "Norway",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1795085323/norway.jpg",
                                "dailyCost": 750,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "honeymoon",
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "يونيو - أغسطس",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 1, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "luxury", "halal": 1, "region": "northern_europe", "months": [6,7,8], "themes": ["nature", "snow"]}
                        },
                        {
                                "id": "sweden",
                                "nameAr": "السويد",
                                "nameEn": "Sweden",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794618293/sweden.jpg",
                                "dailyCost": 580,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "mountains",
                                        "museums"
                                ],
                                "bestTime": "مايو - أغسطس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 1, "mountains": 2, "safari": 0, "amusement": 1, "resorts": 0, "museums": 2, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "northern_europe", "months": [6,7,8], "themes": ["nature", "city"]}
                        },
                        {
                                "id": "denmark",
                                "nameAr": "الدنمارك",
                                "nameEn": "Denmark",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794204623/denmark.jpg",
                                "dailyCost": 580,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums",
                                        "amusement"
                                ],
                                "bestTime": "مايو - أغسطس",
                                "meta": {"fit": {"honeymoon": 1, "family": 3, "youth": 2}, "strength": {"beaches": 0, "sea": 1, "mountains": 0, "safari": 0, "amusement": 2, "resorts": 0, "museums": 2, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "northern_europe", "months": [6,7,8], "themes": ["city"]}
                        },
                        {
                                "id": "finland",
                                "nameAr": "فنلندا",
                                "nameEn": "Finland",
                                "continent": "europe",
                                "img": "/img/finland-rovaniemi.jpg",
                                "dailyCost": 500,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "ديسمبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 0, "amusement": 1, "resorts": 1, "museums": 1, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "northern_europe", "months": [12,1,2,3,6,7,8], "themes": ["snow", "nature"]}
                        },
                        {
                                "id": "ireland",
                                "nameAr": "أيرلندا",
                                "nameEn": "Ireland",
                                "continent": "europe",
                                "img": "/img/ireland-moher.jpg",
                                "dailyCost": 560,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "mountains",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 1, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [5,6,7,8,9], "themes": ["nature"]}
                        },
                        {
                                "id": "russia",

                                "nameAr": "روسيا",
                                "nameEn": "Russia",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794353012/russia.jpg",
                                "dailyCost": 300,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 1, "resorts": 1, "museums": 3, "landmarks": 3}, "tier": "mid", "halal": 2, "region": "eastern_europe", "months": [5,6,7,8,9], "themes": ["culture", "city", "snow"]}
                        },
                        {
                                "id": "ukraine",

                                "nameAr": "أوكرانيا",
                                "nameEn": "Ukraine",
                                "continent": "europe",
                                "img": "/img/ukraine-kyiv.jpg",
                                "dailyCost": 90,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 2}, "tier": "economy", "halal": 1, "region": "eastern_europe", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "serbia",
                                "nameAr": "صربيا",
                                "nameEn": "Serbia",
                                "continent": "europe",
                                "img": "/img/serbia-novi-sad.jpg",
                                "dailyCost": 170,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "أبريل - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 2}, "tier": "economy", "halal": 2, "region": "balkans", "months": [5,6,7,8,9], "themes": ["city"]}
                        },
                        {
                                "id": "belgium",
                                "nameAr": "بلجيكا",
                                "nameEn": "Belgium",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794128700/belgium.jpg",
                                "dailyCost": 520,
                                "durationMin": 4,
                                "durationMax": 6,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "أبريل - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 1, "resorts": 0, "museums": 2, "landmarks": 3}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [5,6,7,8,9], "themes": ["city", "food"]}
                        },
                        {
                                "id": "luxembourg",
                                "nameAr": "لوكسمبورغ",
                                "nameEn": "Luxembourg",
                                "continent": "europe",
                                "img": "/img/luxembourg-city.jpg",
                                "dailyCost": 600,
                                "durationMin": 2,
                                "durationMax": 4,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "أبريل - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "monaco",

                                "nameAr": "موناكو",
                                "nameEn": "Monaco",
                                "continent": "europe",
                                "img": "/img/monaco-la-condamine.jpg",
                                "dailyCost": 950,
                                "durationMin": 2,
                                "durationMax": 4,
                                "tripTypes": [
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "resorts",
                                        "sea"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 1, "youth": 1}, "strength": {"beaches": 2, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 3, "museums": 1, "landmarks": 2}, "tier": "luxury", "halal": 1, "region": "southern_europe", "months": [5,6,7,8,9], "themes": ["luxury"]}
                        },
                        {
                                "id": "andorra",
                                "nameAr": "أندورا",
                                "nameEn": "Andorra",
                                "continent": "europe",
                                "img": "/img/andorra-la-vella.jpg",
                                "dailyCost": 400,
                                "durationMin": 3,
                                "durationMax": 6,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "ديسمبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "southern_europe", "months": [12,1,2,3,6,7,8], "themes": ["snow", "shopping"]}
                        },
                        {
                                "id": "liechtenstein",
                                "nameAr": "ليختنشتاين",
                                "nameEn": "Liechtenstein",
                                "continent": "europe",
                                "img": "/img/liechtenstein-vaduz-castle.jpg",
                                "dailyCost": 550,
                                "durationMin": 2,
                                "durationMax": 4,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "western_europe", "months": [6,7,8,9], "themes": []}
                        },
                        {
                                "id": "malta",
                                "nameAr": "مالطا",
                                "nameEn": "Malta",
                                "continent": "europe",
                                "img": "/img/malta-valletta.jpg",
                                "dailyCost": 380,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth",
                                        "honeymoon",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 2, "museums": 2, "landmarks": 3}, "tier": "premium", "halal": 1, "region": "southern_europe", "months": [5,6,9,10], "themes": ["diving", "culture"]}
                        },
                        {
                                "id": "cyprus",
                                "nameAr": "قبرص",
                                "nameEn": "Cyprus",
                                "continent": "europe",
                                "img": "/img/cyprus-kyrenia-castle.jpg",
                                "dailyCost": 360,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "family",
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 2}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 1, "resorts": 2, "museums": 1, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "southern_europe", "months": [4,5,6,9,10], "themes": ["relax"]}
                        },
                        {
                                "id": "slovenia",
                                "nameAr": "سلوفينيا",
                                "nameEn": "Slovenia",
                                "continent": "europe",
                                "img": "/img/slovenia-bled-island.jpg",
                                "dailyCost": 330,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "family",
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "central_europe", "months": [5,6,7,8,9], "themes": ["nature"]}
                        },
                        {
                                "id": "slovakia",
                                "nameAr": "سلوفاكيا",
                                "nameEn": "Slovakia",
                                "continent": "europe",
                                "img": "/img/slovakia-bratislava-castle.jpg",
                                "dailyCost": 260,
                                "durationMin": 4,
                                "durationMax": 6,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "central_europe", "months": [5,6,7,8,9,12,1,2], "themes": ["nature", "snow"]}
                        },
                        {
                                "id": "romania",
                                "nameAr": "رومانيا",
                                "nameEn": "Romania",
                                "continent": "europe",
                                "img": "/img/romania-peles-castle.jpg",
                                "dailyCost": 220,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "eastern_europe", "months": [5,6,7,8,9], "themes": ["nature", "culture"]}
                        },
                        {
                                "id": "bulgaria",
                                "nameAr": "بلغاريا",
                                "nameEn": "Bulgaria",
                                "continent": "europe",
                                "img": "/img/bulgaria-plovdiv-oldtown.jpg",
                                "dailyCost": 190,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "mountains",
                                        "sea",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 2, "region": "balkans", "months": [6,7,8,9,12,1,2], "themes": ["relax", "snow"]}
                        },
                        {
                                "id": "albania",
                                "nameAr": "ألبانيا",
                                "nameEn": "Albania",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794070002/albania.jpg",
                                "dailyCost": 170,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "beaches",
                                        "mountains",
                                        "sea",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 3, "region": "balkans", "months": [6,7,8,9], "themes": ["relax", "nature"]}
                        },
                        {
                                "id": "bosnia",
                                "nameAr": "البوسنة",
                                "nameEn": "Bosnia and Herzegovina",
                                "continent": "europe",
                                "img": "/img/bosnia-stari-most.jpg",
                                "dailyCost": 180,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth",
                                        "honeymoon",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 2, "family": 3, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 3, "region": "balkans", "months": [5,6,7,8,9], "themes": ["nature", "culture"]}
                        },
                        {
                                "id": "montenegro",
                                "nameAr": "الجبل الأسود",
                                "nameEn": "Montenegro",
                                "continent": "europe",
                                "img": "/img/montenegro-kotor.jpg",
                                "dailyCost": 250,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth",
                                        "honeymoon",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "mountains",
                                        "sea",
                                        "resorts",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 2}, "tier": "mid", "halal": 2, "region": "balkans", "months": [5,6,7,8,9], "themes": ["nature", "relax"]}
                        },
                        {
                                "id": "northmacedonia",
                                "nameAr": "مقدونيا الشمالية",
                                "nameEn": "North Macedonia",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794953252/northmacedonia.jpg",
                                "dailyCost": 170,
                                "durationMin": 4,
                                "durationMax": 6,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 2, "region": "balkans", "months": [5,6,7,8,9], "themes": ["nature"]}
                        },
                        {
                                "id": "moldova",
                                "nameAr": "مولدوفا",
                                "nameEn": "Moldova",
                                "continent": "europe",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1794995802/moldova.jpg",
                                "dailyCost": 150,
                                "durationMin": 3,
                                "durationMax": 5,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "economy", "halal": 1, "region": "eastern_europe", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "belarus",
                                "nameAr": "بيلاروسيا",
                                "nameEn": "Belarus",
                                "continent": "europe",
                                "img": "/img/belarus-mir-castle.jpg",
                                "dailyCost": 150,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 1, "region": "eastern_europe", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "lithuania",
                                "nameAr": "ليتوانيا",
                                "nameEn": "Lithuania",
                                "continent": "europe",
                                "img": "/img/lithuania-trakai-castle.jpg",
                                "dailyCost": 260,
                                "durationMin": 4,
                                "durationMax": 6,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "northern_europe", "months": [5,6,7,8,9], "themes": ["city"]}
                        },
                        {
                                "id": "latvia",
                                "nameAr": "لاتفيا",
                                "nameEn": "Latvia",
                                "continent": "europe",
                                "img": "/img/latvia-riga-oldtown.jpg",
                                "dailyCost": 260,
                                "durationMin": 4,
                                "durationMax": 6,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "northern_europe", "months": [5,6,7,8,9], "themes": ["city"]}
                        },
                        {
                                "id": "estonia",
                                "nameAr": "إستونيا",
                                "nameEn": "Estonia",
                                "continent": "europe",
                                "img": "/img/estonia-tallinn.jpg",
                                "dailyCost": 290,
                                "durationMin": 4,
                                "durationMax": 6,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "northern_europe", "months": [5,6,7,8,9], "themes": ["city"]}
                        },
                        {
                                "id": "sanmarino",

                                "nameAr": "سان مارينو",
                                "nameEn": "San Marino",
                                "continent": "europe",
                                "img": "/img/sanmarino-three-towers.jpg",
                                "dailyCost": 350,
                                "durationMin": 2,
                                "durationMax": 3,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "أبريل - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "southern_europe", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "kosovo",
                                "nameAr": "كوسوفو",
                                "nameEn": "Kosovo",
                                "continent": "europe",
                                "img": "/img/kosovo-prizren.jpg",
                                "dailyCost": 150,
                                "durationMin": 3,
                                "durationMax": 5,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "balkans", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "usa",
                                "nameAr": "امريكا",
                                "nameEn": "USA",
                                "continent": "north_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/USA.png",
                                "dailyCost": 940,
                                "durationMin": 8,
                                "durationMax": 15,
                                "tripTypes": [
                                        "family",
                                        "youth",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "landmarks",
                                        "amusement",
                                        "museums",
                                        "mountains",
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 3, "safari": 1, "amusement": 3, "resorts": 2, "museums": 3, "landmarks": 3}, "tier": "luxury", "halal": 2, "region": "north_america", "months": [4,5,6,9,10], "themes": ["city", "shopping", "nature"]}
                        },
                        {
                                "id": "canada",
                                "nameAr": "كندا",
                                "nameEn": "Canada",
                                "continent": "north_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Canada_logo.jpg",
                                "dailyCost": 620,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "family",
                                        "youth",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "museums",
                                        "resorts"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 0, "sea": 1, "mountains": 3, "safari": 1, "amusement": 1, "resorts": 2, "museums": 2, "landmarks": 2}, "tier": "luxury", "halal": 2, "region": "north_america", "months": [6,7,8,9,12,1,2], "themes": ["nature", "snow", "city"]}
                        },
                        {
                                "id": "mexico",
                                "nameAr": "المكسيك",
                                "nameEn": "Mexico",
                                "continent": "north_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/mexico_logo.jpg",
                                "dailyCost": 260,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "landmarks",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 1, "resorts": 3, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "central_america", "months": [11,12,1,2,3,4], "themes": ["relax", "culture", "food"]}
                        },
                        {
                                "id": "costarica",
                                                                "nameAr": "كوستاريكا",
                                "nameEn": "Costa Rica",
                                "continent": "north_america",
                                "img": "/img/costarica-arenal.jpg",
                                "dailyCost": 340,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "safari",
                                        "beaches",
                                        "mountains",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 2, "safari": 3, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 1, "region": "central_america", "months": [12,1,2,3,4], "themes": ["nature", "adventure", "wildlife"]}
                        },
                        {
                                "id": "panama",
                                "nameAr": "بنما",
                                "nameEn": "Panama",
                                "continent": "north_america",
                                "img": "/img/panama-panama-city.jpg",
                                "dailyCost": 300,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "mountains",
                                        "landmarks",
                                        "sea"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 2, "safari": 1, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "central_america", "months": [12,1,2,3,4], "themes": ["nature", "city"]}
                        },
                        {
                                "id": "cuba",
                                "nameAr": "كوبا",
                                "nameEn": "Cuba",
                                "continent": "north_america",
                                "img": "/img/cuba-havana-tour.jpg",
                                "dailyCost": 260,
                                "durationMin": 6,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "sea"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "caribbean", "months": [11,12,1,2,3,4], "themes": ["culture"]}
                        },
                        {
                                "id": "dominican",
                                "nameAr": "جمهورية الدومينيكان",
                                "nameEn": "Dominican Republic",
                                "continent": "north_america",
                                "img": "/img/dominican-samana.jpg",
                                "dailyCost": 300,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 2}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["relax"]}
                        },
                        {
                                "id": "jamaica",
                                "nameAr": "جامايكا",
                                "nameEn": "Jamaica",
                                "continent": "north_america",
                                "img": "/img/jamaica-ocho-rios.jpg",
                                "dailyCost": 380,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["relax"]}
                        },
                        {
                                "id": "guatemala",
                                                                "nameAr": "غواتيمالا",
                                "nameEn": "Guatemala",
                                "continent": "north_america",
                                "img": "/img/guatemala-antigua.jpg",
                                "dailyCost": 230,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "central_america", "months": [11,12,1,2,3,4], "themes": ["culture", "nature"]}
                        },
                        {
                                "id": "honduras",
                                                                "nameAr": "هندوراس",
                                "nameEn": "Honduras",
                                "continent": "north_america",
                                "img": "/img/honduras-roatan.jpg",
                                "dailyCost": 220,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 2, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "central_america", "months": [2,3,4,5], "themes": ["diving"]}
                        },
                        {
                                "id": "elsalvador",
                                                                "nameAr": "السلفادور",
                                "nameEn": "El Salvador",
                                "continent": "north_america",
                                "img": "/img/elsalvador-sansalvador.jpg",
                                "dailyCost": 220,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "mountains"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 2, "sea": 1, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "central_america", "months": [11,12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "nicaragua",
                                                                "nameAr": "نيكاراغوا",
                                "nameEn": "Nicaragua",
                                "continent": "north_america",
                                "img": "/img/nicaragua-granada.jpg",
                                "dailyCost": 210,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "mountains"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 3}, "strength": {"beaches": 2, "sea": 1, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "central_america", "months": [11,12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "belize",
                                "nameAr": "بليز",
                                "nameEn": "Belize",
                                "continent": "north_america",
                                "img": "/img/belize-blue-hole.jpg",
                                "dailyCost": 350,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts",
                                        "landmarks"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 2, "sea": 3, "mountains": 1, "safari": 1, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "central_america", "months": [12,1,2,3,4], "themes": ["diving"]}
                        },
                        {
                                "id": "bahamas",
                                "nameAr": "الباهاما",
                                "nameEn": "Bahamas",
                                "continent": "north_america",
                                "img": "/img/bahamas-exuma.jpg",
                                "dailyCost": 550,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["islands", "relax", "luxury"]}
                        },
                        {
                                "id": "trinidad",
                                "nameAr": "ترينيداد وتوباغو",
                                "nameEn": "Trinidad and Tobago",
                                "continent": "north_america",
                                "img": "/img/trinidad-tobago.jpg",
                                "dailyCost": 350,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "يناير - مايو",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 2, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 2, "region": "caribbean", "months": [1,2,3,4,5], "themes": []}
                        },
                        {
                                "id": "barbados",
                                "nameAr": "بربادوس",
                                "nameEn": "Barbados",
                                "continent": "north_america",
                                "img": "/img/barbados-bathsheba.jpg",
                                "dailyCost": 500,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["islands", "relax"]}
                        },
                        {
                                "id": "puertorico",
                                "nameAr": "بورتوريكو",
                                "nameEn": "Puerto Rico",
                                "continent": "north_america",
                                "img": "/img/puertorico-san-juan-forts.jpg",
                                "dailyCost": 420,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts",
                                        "landmarks"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 2, "museums": 1, "landmarks": 2}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "brazil",
                                "nameAr": "البرازيل",
                                "nameEn": "Brazil",
                                "continent": "south_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Brazil.png",
                                "dailyCost": 300,
                                "durationMin": 8,
                                "durationMax": 14,
                                "tripTypes": ["youth", "family"],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "mountains",
                                        "sea",
                                        "safari",
                                        "resorts"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 3}, "strength": {"beaches": 3, "sea": 2, "mountains": 2, "safari": 2, "amusement": 1, "resorts": 2, "museums": 1, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "south_america", "months": [4,5,6,9,10,11], "themes": ["nature", "city", "culture"]}
                        },
                        {
                                "id": "argentina",
                                "nameAr": "الأرجنتين",
                                "nameEn": "Argentina",
                                "continent": "south_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Argentina.png",
                                "dailyCost": 315,
                                "durationMin": 8,
                                "durationMax": 14,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "أكتوبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 1, "amusement": 0, "resorts": 1, "museums": 2, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "south_america", "months": [10,11,12,1,2,3,4], "themes": ["nature", "food", "adventure"]}
                        },
                        {
                                "id": "peru",
                                "nameAr": "بيرو",
                                "nameEn": "Peru",
                                "continent": "south_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Peru.png",
                                "dailyCost": 230,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 1, "region": "south_america", "months": [5,6,7,8,9], "themes": ["culture", "adventure"]}
                        },
                        {
                                "id": "chile",
                                "nameAr": "تشيلي",
                                "nameEn": "Chile",
                                "continent": "south_america",
                                "img": "/img/chile-torres-del-paine.jpg",
                                "dailyCost": 350,
                                "durationMin": 7,
                                "durationMax": 12,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "أكتوبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 0, "sea": 1, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "south_america", "months": [10,11,12,1,2,3,4], "themes": ["nature", "adventure"]}
                        },
                        {
                                "id": "colombia",
                                "nameAr": "كولومبيا",
                                "nameEn": "Colombia",
                                "continent": "south_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Colombia.png",
                                "dailyCost": 215,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "mountains",
                                        "landmarks",
                                        "sea"
                                ],
                                "bestTime": "ديسمبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 2, "sea": 2, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "south_america", "months": [12,1,2,3,7,8], "themes": ["nature", "culture"]}
                        },
                        {
                                "id": "ecuador",
                                "nameAr": "الإكوادور",
                                "nameEn": "Ecuador",
                                "continent": "south_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Ecuador.png",
                                "dailyCost": 215,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "safari",
                                        "landmarks"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 3, "safari": 3, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "south_america", "months": [6,7,8,9], "themes": ["wildlife", "nature"]}
                        },
                        {
                                "id": "bolivia",
                                "nameAr": "بوليفيا",
                                "nameEn": "Bolivia",
                                "continent": "south_america",
                                "img": "/img/bolivia-salt-flat.jpg",
                                "dailyCost": 180,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 3}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 1, "region": "south_america", "months": [5,6,7,8,9,10], "themes": ["adventure"]}
                        },
                        {
                                "id": "paraguay",                                "nameAr": "باراغواي",
                                "nameEn": "Paraguay",
                                "continent": "south_america",
                                "img": "/img/paraguay-jesuit-missions.jpg",
                                "dailyCost": 190,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "south_america", "months": [5,6,7,8,9], "themes": []}
                        },
                        {
                                "id": "uruguay",
                                "nameAr": "أوروغواي",
                                "nameEn": "Uruguay",
                                "continent": "south_america",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Uruguay.png",
                                "dailyCost": 350,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks"
                                ],
                                "bestTime": "ديسمبر - مارس",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 2}, "strength": {"beaches": 2, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "mid", "halal": 1, "region": "south_america", "months": [12,1,2,3], "themes": ["relax"]}
                        },
                        {
                                "id": "guyana",                                "nameAr": "غيانا",
                                "nameEn": "Guyana",
                                "continent": "south_america",
                                "img": "/img/guyana-kaieteur-falls.jpg",
                                "dailyCost": 260,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "safari"
                                ],
                                "bestTime": "سبتمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 2, "region": "south_america", "months": [9,10,11], "themes": ["nature"]}
                        },
                        {
                                "id": "suriname",                                "nameAr": "سورينام",
                                "nameEn": "Suriname",
                                "continent": "south_america",
                                "img": "/img/suriname-paramaribo.jpg",
                                "dailyCost": 260,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari"
                                ],
                                "bestTime": "أغسطس - نوفمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 2, "region": "south_america", "months": [9,10,11], "themes": []}
                        },
                        {
                                "id": "australia",
                                                                "nameAr": "أستراليا",
                                "nameEn": "Australia",
                                "continent": "oceania",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Sydny.png",
                                "dailyCost": 710,
                                "durationMin": 10,
                                "durationMax": 18,
                                "tripTypes": [
                                        "youth",
                                        "family",
                                        "honeymoon"
                                ],
                                "activities": [
                                        "beaches",
                                        "landmarks",
                                        "safari",
                                        "sea",
                                        "mountains",
                                        "amusement",
                                        "resorts",
                                        "museums"
                                ],
                                "bestTime": "سبتمبر - نوفمبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 3}, "strength": {"beaches": 3, "sea": 3, "mountains": 2, "safari": 2, "amusement": 2, "resorts": 2, "museums": 2, "landmarks": 2}, "tier": "luxury", "halal": 2, "region": "australasia", "months": [9,10,11,3,4,5], "themes": ["nature", "city", "wildlife"]}
                        },
                        {
                                "id": "newzealand",
                                                                "nameAr": "نيوزيلندا",
                                "nameEn": "New Zealand",
                                "continent": "oceania",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/New-Zealand.png",
                                "dailyCost": 600,
                                "durationMin": 8,
                                "durationMax": 14,
                                "tripTypes": [
                                        "youth",
                                        "honeymoon",
                                        "family"
                                ],
                                "activities": [
                                        "mountains",
                                        "landmarks"
                                ],
                                "bestTime": "ديسمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 3, "family": 2, "youth": 3}, "strength": {"beaches": 1, "sea": 1, "mountains": 3, "safari": 0, "amusement": 1, "resorts": 1, "museums": 1, "landmarks": 2}, "tier": "premium", "halal": 2, "region": "australasia", "months": [12,1,2,3], "themes": ["nature", "adventure"]}
                        },
                        {
                                "id": "fiji",
                                                                "nameAr": "فيجي",
                                "nameEn": "Fiji",
                                "continent": "oceania",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/fiji.png",
                                "dailyCost": 500,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "honeymoon",
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 3, "youth": 2}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 2, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["islands", "relax"]}
                        },
                        {
                                "id": "papuanewguinea",
                                                                "nameAr": "بابوا غينيا الجديدة",
                                "nameEn": "Papua New Guinea",
                                "continent": "oceania",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/Papua-New-Guinea.png",
                                "dailyCost": 450,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "sea"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 1, "sea": 2, "mountains": 2, "safari": 1, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["adventure"]}
                        },
                        {
                                "id": "samoa",
                                "nameAr": "ساموا",
                                "nameEn": "Samoa",
                                "continent": "oceania",
                                "img": "/img/samoa-to-sua.jpg",
                                "dailyCost": 420,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 2}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["islands"]}
                        },
                        {
                                "id": "tonga",
                                "nameAr": "تونغا",
                                "nameEn": "Tonga",
                                "continent": "oceania",
                                "img": "/img/tonga-vavau.jpg",
                                "dailyCost": 420,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 2}, "strength": {"beaches": 3, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["islands"]}
                        },
                        {
                                "id": "vanuatu",
                                "nameAr": "فانواتو",
                                "nameEn": "Vanuatu",
                                "continent": "oceania",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/vanuatu.png",
                                "dailyCost": 450,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 2}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["islands", "diving"]}
                        },
                        {
                                "id": "solomonislands",
                                                                "nameAr": "جزر سليمان",
                                "nameEn": "Solomon Islands",
                                "continent": "oceania",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/solomonislands.png",
                                "dailyCost": 450,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 2, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["diving"]}
                        },
                        {
                                "id": "palau",
                                "nameAr": "بالاو",
                                "nameEn": "Palau",
                                "continent": "oceania",
                                "img": "/img/palau-rock-islands.jpg",
                                "dailyCost": 650,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 2}, "strength": {"beaches": 2, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 0}, "tier": "luxury", "halal": 1, "region": "pacific", "months": [11,12,1,2,3,4], "themes": ["diving"]}
                        },
                        {
                                "id": "cookislands",
                                "nameAr": "جزر كوك",
                                "nameEn": "Cook Islands",
                                "continent": "oceania",
                                "img": "/img/cookislands-aitutaki-lagoon.jpg",
                                "dailyCost": 600,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["islands"]}
                        },
                        {
                                "id": "frenchpolynesia",
                                "nameAr": "بولينيزيا الفرنسية",
                                "nameEn": "French Polynesia",
                                "continent": "oceania",
                                "img": "/img/frenchpolynesia-vaitape.jpg",
                                "dailyCost": 900,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 3, "family": 1, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 0}, "tier": "luxury", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["islands", "luxury"]}
                        },
                        {
                                "id": "afghanistan",
                                                                "nameAr": "أفغانستان",
                                "nameEn": "Afghanistan",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/afghanistan-logo.jpg",
                                "dailyCost": 90,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "central_asia", "months": [4,5,6,7,8,9,10], "themes": []}
                        },
                        {
                                "id": "burkinafaso",
                                "nameAr": "بوركينا فاسو",
                                "nameEn": "Burkina Faso",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/burkinafaso-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "west_africa", "months": [11,12,1,2], "themes": []}
                        },
                        {
                                "id": "centralafricanrepublic",
                                "nameAr": "افريقيا الوسطى",
                                "nameEn": "Central African Republic",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/centralafricanrepublic-logo.jpg",
                                "dailyCost": 200,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "ديسمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 2, "region": "central_africa", "months": [12,1,2,3], "themes": []}
                        },
                        {
                                "id": "chad",
                                "nameAr": "تشاد",
                                "nameEn": "Chad",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/chad-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 1, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "economy", "halal": 3, "region": "central_africa", "months": [11,12,1,2], "themes": []}
                        },
                        {
                                "id": "democraticrepubliccongo",
                                "nameAr": "الكونغو الديمقراطية",
                                "nameEn": "Democratic Republic of the Congo",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/democraticrepubliccongo-logo.jpg",
                                "dailyCost": 250,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 1, "region": "central_africa", "months": [6,7,8,9], "themes": []}
                        },
                        {
                                "id": "eritrea",
                                "nameAr": "ارتيريا",
                                "nameEn": "Eritrea",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/eritrea-logo.jpg",
                                "dailyCost": 200,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "أكتوبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 3, "region": "horn_africa", "months": [10,11,12,1,2,3], "themes": []}
                        },
                        {
                                "id": "haiti",
                                "nameAr": "هايتي",
                                "nameEn": "Haiti",
                                "continent": "north_america",
                                "img": "/img/haiti-citadelle.jpg",
                                "dailyCost": 200,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "ديسمبر - أبريل",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "iraq",
                                "nameAr": "العراق",
                                "nameEn": "Iraq",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/iraq-logo.jpg",
                                "dailyCost": 120,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth",
                                        "family"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مارس - مايو",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 2, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 3}, "tier": "economy", "halal": 3, "region": "west_asia", "months": [11,12,1,2,3], "themes": ["religious", "culture"]}
                        },
                        {
                                "id": "libya",
                                "nameAr": "ليبيا",
                                "nameEn": "Libya",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/libya-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "مارس - مايو",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 3, "region": "north_africa", "months": [10,11,12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "mali",
                                "nameAr": "مالي",
                                "nameEn": "Mali",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/mali-logo.jpg",
                                "dailyCost": 120,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "west_africa", "months": [11,12,1,2], "themes": []}
                        },
                        {
                                "id": "niger",
                                "nameAr": "النيجر",
                                "nameEn": "Niger",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/niger-logo.png",
                                "dailyCost": 120,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "west_africa", "months": [11,12,1,2], "themes": []}
                        },
                        {
                                "id": "northkorea",
                                "nameAr": "كوريا الشمالية",
                                "nameEn": "North Korea",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/northkorea-logo.jpg",
                                "dailyCost": 600,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "أبريل - أكتوبر",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 1}, "tier": "premium", "halal": 0, "region": "east_asia", "months": [4,5,6,7,8,9,10], "themes": []}
                        },
                        {
                                "id": "somalia",
                                "nameAr": "الصومال",
                                "nameEn": "Somalia",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/somalia-logo.jpg",
                                "dailyCost": 150,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "ديسمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "horn_africa", "months": [12,1,2,3], "themes": []}
                        },
                        {
                                "id": "southsudan",
                                "nameAr": "جنوب السودان",
                                "nameEn": "South Sudan",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/southsudan-logo.jpg",
                                "dailyCost": 250,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 2, "region": "east_africa", "months": [12,1,2,3], "themes": []}
                        },
                        {
                                "id": "sudan",
                                "nameAr": "السودان",
                                "nameEn": "Sudan",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/sudan-logo.jpg",
                                "dailyCost": 100,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - فبراير",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 1, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 3, "region": "north_africa", "months": [11,12,1,2], "themes": []}
                        },
                        {
                                "id": "syria",
                                "nameAr": "سوريا",
                                "nameEn": "Syria",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/syria-logo.jpg",
                                "dailyCost": 100,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مارس - مايو",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 3}, "tier": "economy", "halal": 3, "region": "levant", "months": [3,4,5,9,10,11], "themes": []}
                        },
                        {
                                "id": "venezuela",                                "nameAr": "فنزويلا",
                                "nameEn": "Venezuela",
                                "continent": "south_america",
                                "img": "/img/venezuela-angel-falls.jpg",
                                "dailyCost": 150,
                                "durationMin": 6,
                                "durationMax": 10,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 1, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "economy", "halal": 1, "region": "south_america", "months": [12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "yemen",
                                                                "nameAr": "اليمن",
                                "nameEn": "Yemen",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/v1791809313/yemen-logo.jpg",
                                "dailyCost": 90,
                                "durationMin": 5,
                                "durationMax": 9,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks"
                                ],
                                "bestTime": "أكتوبر - مارس",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 1, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 1, "landmarks": 2}, "tier": "economy", "halal": 3, "region": "gulf", "months": [10,11,12,1,2,3], "themes": []}
                        },
                        {
                                "id": "palestine",
                                "nameAr": "فلسطين",
                                "nameEn": "Palestine",
                                "continent": "asia",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/v1798160000/palestine-logo.jpg",
                                "dailyCost": 250,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "مارس - مايو",
                                "advisory": true,
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 1}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 2, "landmarks": 3}, "tier": "mid", "halal": 3, "region": "levant", "months": [3,4,5,9,10,11], "themes": ["religious", "culture"]}
                        },
                        {
                                "id": "vaticancity",
                                "nameAr": "الفاتيكان",
                                "nameEn": "Vatican City",
                                "continent": "europe",
                                "img": "/img/vaticancity-basilica.jpg",
                                "dailyCost": 700,
                                "durationMin": 1,
                                "durationMax": 2,
                                "tripTypes": [
                                        "family",
                                        "youth"
                                ],
                                "activities": [
                                        "landmarks",
                                        "museums"
                                ],
                                "bestTime": "أبريل - يونيو",
                                "meta": {"fit": {"honeymoon": 0, "family": 2, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 3, "landmarks": 3}, "tier": "luxury", "halal": 1, "region": "southern_europe", "months": [4,5,6,9,10], "themes": ["culture"]}
                        },
                        {
                                "id": "antiguabarbuda",
                                "nameAr": "أنتيغوا وباربودا",
                                "nameEn": "Antigua and Barbuda",
                                "continent": "north_america",
                                "img": "/img/antigua-englishharbour.jpg",
                                "dailyCost": 550,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["family", "youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["islands", "relax"]}
                        },
                        {
                                "id": "burundi",
                                "nameAr": "بوروندي",
                                "nameEn": "Burundi",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/burundi-logo.jpg",
                                "dailyCost": 180,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "يونيو - أغسطس",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 1, "safari": 1, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "economy", "halal": 1, "region": "east_africa", "months": [6,7,8,9], "themes": []}
                        },
                        {
                                "id": "dominica",
                                "nameAr": "دومينيكا",
                                "nameEn": "Dominica",
                                "continent": "north_america",
                                "img": "/img/dominica-trafalgar-falls.jpg",
                                "dailyCost": 400,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains",
                                        "sea"
                                ],
                                "bestTime": "ديسمبر - يونيو",
                                "meta": {"fit": {"honeymoon": 1, "family": 0, "youth": 3}, "strength": {"beaches": 1, "sea": 2, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [1,2,3,4,5], "themes": ["nature"]}
                        },
                        {
                                "id": "equatorialguinea",
                                "nameAr": "غينيا الاستوائية",
                                "nameEn": "Equatorial Guinea",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/equatorialguinea-logo.jpg",
                                "dailyCost": 450,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "ديسمبر - فبراير",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 0, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "central_africa", "months": [12,1,2], "themes": []}
                        },
                        {
                                "id": "eswatini",
                                "nameAr": "اسواتيني",
                                "nameEn": "Eswatini",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/eswatini-logo.jpg",
                                "dailyCost": 300,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "safari",
                                        "mountains"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 1, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 2, "safari": 2, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 1}, "tier": "mid", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9], "themes": ["wildlife"]}
                        },
                        {
                                "id": "grenada",
                                "nameAr": "غرينادا",
                                "nameEn": "Grenada",
                                "continent": "north_america",
                                "img": "/img/grenada-st-georges.jpg",
                                "dailyCost": 500,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["family", "youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 1}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [1,2,3,4,5], "themes": ["islands"]}
                        },
                        {
                                "id": "guineabissau",
                                "nameAr": "غينيا بيساو",
                                "nameEn": "Guinea-Bissau",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/guineabissau-logo.jpg",
                                "dailyCost": 250,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "ديسمبر - مايو",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 2, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 3, "region": "west_africa", "months": [11,12,1,2,3,4,5], "themes": ["islands"]}
                        },
                        {
                                "id": "kiribati",
                                "nameAr": "كيريباتي",
                                "nameEn": "Kiribati",
                                "continent": "oceania",
                                "img": "/img/kiribati-christmas-island.jpg",
                                "dailyCost": 450,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 2, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": []}
                        },
                        {
                                "id": "lesotho",
                                "nameAr": "ليسوتو",
                                "nameEn": "Lesotho",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/lesotho-logo.jpg",
                                "dailyCost": 250,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "mountains"
                                ],
                                "bestTime": "مايو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 0, "sea": 0, "mountains": 3, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 1, "region": "southern_africa", "months": [5,6,7,8,9], "themes": ["snow", "adventure"]}
                        },
                        {
                                "id": "liberia",
                                "nameAr": "ليبيريا",
                                "nameEn": "Liberia",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/liberia-logo.jpg",
                                "dailyCost": 280,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "نوفمبر - مارس",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 0, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 1, "region": "west_africa", "months": [11,12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "marshallislands",
                                "nameAr": "جزر مارشال",
                                "nameEn": "Marshall Islands",
                                "continent": "oceania",
                                "img": "/img/marshallislands-majuro.jpg",
                                "dailyCost": 500,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 2, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": []}
                        },
                        {
                                "id": "micronesia",
                                "nameAr": "ميكرونيزيا",
                                "nameEn": "Micronesia",
                                "continent": "oceania",
                                "img": "/img/micronesia-kosrae.jpg",
                                "dailyCost": 480,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 2, "sea": 3, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": ["diving"]}
                        },
                        {
                                "id": "nauru",
                                "nameAr": "ناورو",
                                "nameEn": "Nauru",
                                "continent": "oceania",
                                "img": "/img/nauru-anibare.jpg",
                                "dailyCost": 600,
                                "durationMin": 3,
                                "durationMax": 5,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 1, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": []}
                        },
                        {
                                "id": "stkittsnevis",
                                "nameAr": "سانت كيتس ونيفيس",
                                "nameEn": "Saint Kitts and Nevis",
                                "continent": "north_america",
                                "img": "/img/stkitts-nevis-peak.jpg",
                                "dailyCost": 550,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["family", "youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 2, "youth": 1}, "strength": {"beaches": 3, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 1}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["islands"]}
                        },
                        {
                                "id": "stlucia",
                                "nameAr": "سانت لوسيا",
                                "nameEn": "Saint Lucia",
                                "continent": "north_america",
                                "img": "/img/stlucia-pitons.jpg",
                                "dailyCost": 600,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "honeymoon",
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts",
                                        "mountains"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 3, "family": 1, "youth": 1}, "strength": {"beaches": 3, "sea": 3, "mountains": 2, "safari": 0, "amusement": 0, "resorts": 3, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["islands", "relax"]}
                        },
                        {
                                "id": "stvincentgrenadines",
                                "nameAr": "سانت فينسنت والغرينادين",
                                "nameEn": "Saint Vincent and the Grenadines",
                                "continent": "north_america",
                                "img": "/img/stvincent-bequia.jpg",
                                "dailyCost": 550,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": ["youth"],
                                "activities": [
                                        "beaches",
                                        "sea",
                                        "resorts"
                                ],
                                "bestTime": "ديسمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 1, "family": 1, "youth": 2}, "strength": {"beaches": 3, "sea": 3, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 2, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "caribbean", "months": [12,1,2,3,4], "themes": ["islands"]}
                        },
                        {
                                "id": "saotomeprincipe",
                                "nameAr": "ساو تومي وبرينسيب",
                                "nameEn": "Sao Tome and Principe",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/saotomeprincipe-logo.jpg",
                                "dailyCost": 400,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "يونيو - سبتمبر",
                                "meta": {"fit": {"honeymoon": 1, "family": 0, "youth": 2}, "strength": {"beaches": 2, "sea": 2, "mountains": 1, "safari": 0, "amusement": 0, "resorts": 1, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "central_africa", "months": [6,7,8,9], "themes": ["islands"]}
                        },
                        {
                                "id": "sierraleone",
                                "nameAr": "سيراليون",
                                "nameEn": "Sierra Leone",
                                "continent": "africa",
                                "img": "https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto/sierraleone-logo.jpg",
                                "dailyCost": 280,
                                "durationMin": 5,
                                "durationMax": 8,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches"
                                ],
                                "bestTime": "نوفمبر - أبريل",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 2}, "strength": {"beaches": 2, "sea": 1, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "mid", "halal": 3, "region": "west_africa", "months": [11,12,1,2,3,4], "themes": []}
                        },
                        {
                                "id": "tuvalu",
                                "nameAr": "توفالو",
                                "nameEn": "Tuvalu",
                                "continent": "oceania",
                                "img": "/img/tuvalu-funafuti.jpg",
                                "dailyCost": 500,
                                "durationMin": 4,
                                "durationMax": 7,
                                "tripTypes": [
                                        "youth"
                                ],
                                "activities": [
                                        "beaches",
                                        "sea"
                                ],
                                "bestTime": "مايو - أكتوبر",
                                "meta": {"fit": {"honeymoon": 0, "family": 0, "youth": 1}, "strength": {"beaches": 2, "sea": 2, "mountains": 0, "safari": 0, "amusement": 0, "resorts": 0, "museums": 0, "landmarks": 0}, "tier": "premium", "halal": 1, "region": "pacific", "months": [5,6,7,8,9,10], "themes": []}
                        }
                ];

        try {
                const _co = JSON.parse(localStorage.getItem('sfr_cont_v1') || '{}');
                if (Object.keys(_co).length) countries.forEach(c => { if (_co[c.id]) c._continent = _co[c.id]; });
        } catch(_) {}

        // ===== حالة المعالج =====
        const state = {
                step: 1,
                budget: 3000,
                tripType: null,
                people: 1,
                duration: 5,
                hotelStars: null,
                continent: null,   // null = كل العالم
                isRandom: false,
                isSkipAll: false,
                activities: [],
        };
        let liveStatuses = {};
        fetch('https://sofrh-1.onrender.com/country-states').then(r => r.ok ? r.json() : {}).then(d => { liveStatuses = d; }).catch(() => {});
        // حالة الدولة من الأدمن أولاً (نفس countries.js) — وإلا علامة ready في البيانات
        const statusId = id => ({ morocco: 'moroco' })[id] || id;
        function isActive(c) { const s = liveStatuses[statusId(c.id)]; if (s) return s === 'active'; return c.ready !== false; }

        const stepsMeta = [
                { ar: "نوع الرحلة", code: "TRIP TYPE" },
                { ar: "الميزانية", code: "BUDGET" },
                { ar: "المسافرين والمدة", code: "TRAVELERS" },
                { ar: "الفندق", code: "HOTEL" },
                { ar: "الوجهة", code: "DESTINATION" },
                { ar: "الفعاليات", code: "ACTIVITIES" },
        ];

        // ===== عناصر الصفحة =====
        const wizard = document.getElementById("wizard");
        const resultsSection = document.getElementById("resultsSection");
        const resultsGrid = document.getElementById("resultsGrid");
        const resultsTitle = document.getElementById("resultsTitle");
        const resultsSubtitle = document.getElementById("resultsSubtitle");
        const steps = document.querySelectorAll(".wizard-step");
        const prevBtn = document.getElementById("prevBtn");
        const nextBtn = document.getElementById("nextBtn");
        const restartBtn = document.getElementById("restartBtn");
        const rerollBtn = document.getElementById("rerollBtn");
        const stepCodeEl = document.getElementById("stepCode");
        const stepsFillEl = document.getElementById("stepsFill");
        const stubFields = document.getElementById("stubFields");
        const TOTAL_STEPS = steps.length;

        const budgetRange = document.getElementById("budgetRange");
        const budgetDisplay = document.getElementById("budgetDisplay");
        const peopleDisplay = document.getElementById("peopleDisplay");
        const increasePeople = document.getElementById("increasePeople");
        const decreasePeople = document.getElementById("decreasePeople");
        const durationDisplay = document.getElementById("durationDisplay");
        const increaseDuration = document.getElementById("increaseDuration");
        const decreaseDuration = document.getElementById("decreaseDuration");
        const randomBtn = document.getElementById("randomBtn");
        const skipAllBtn = document.getElementById("skipAllBtn");
        const resultsSearchWrap = document.getElementById("resultsSearchWrap");
        const resultsSearch = document.getElementById("resultsSearch");
        const resultsContiFilter = document.getElementById("resultsContiFilter");

        function formatNumber(n) {
                return n.toLocaleString("en-US");
        }

        function arabicDigits(n) {
                return n.toString().replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
        }

        // تطبيع الهمزة فوق/تحت الألف (أ، إ، آ) إلى ألف عادية — يخلي البحث يلقى
        // النتيجة سواء كتب الزائر الاسم بالهمزة أو بدونها، بدون ما نغيّر شكل
        // الاسم المعروض بالكرت (يضل مكتوب صح إملائياً)
        function normalizeArabic(str) {
                return str.replace(/[أإآ]/g, "ا");
        }

        function tripTypeArabicLabel(t) {
                if (t === "youth") return "شبابية";
                if (t === "family") return "عائلية";
                if (t === "honeymoon") return "شهر عسل";
                return "—";
        }

        function airportCode(nameEn) {
                return nameEn.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "—";
        }

        // ===== تحديث بطاقة الستب الحية =====
        function renderTicketStub() {
                if (!stubFields) return;
                const destLabel = state.isRandom
                        ? "عشوائي 🎲"
                        : (state.continent ? continentNames[state.continent] : "كل العالم");
                const activitiesLabel = state.activities.length
                        ? `${arabicDigits(state.activities.length)} مختارة`
                        : "—";

                stubFields.innerHTML = `
            <div class="stub-row"><span class="stub-k">BUDGET</span><span class="stub-v">${formatNumber(state.budget)} ﷼</span></div>
            <div class="stub-row"><span class="stub-k">CLASS</span><span class="stub-v">${tripTypeArabicLabel(state.tripType)}</span></div>
            <div class="stub-row"><span class="stub-k">PAX</span><span class="stub-v">${arabicDigits(state.people)}</span></div>
            <div class="stub-row"><span class="stub-k">NIGHTS</span><span class="stub-v">${arabicDigits(state.duration)}</span></div>
            <div class="stub-row"><span class="stub-k">HOTEL</span><span class="stub-v">${state.hotelStars ? "★".repeat(state.hotelStars) : "—"}</span></div>
            <div class="stub-row"><span class="stub-k">DEST</span><span class="stub-v">${destLabel}</span></div>
            <div class="stub-row"><span class="stub-k">ACTV</span><span class="stub-v">${activitiesLabel}</span></div>
        `;
        }

        // ===== حساب التكلفة (نفس المعادلة في التطبيق) =====
        // dailyCost = تكلفة الفرد باليوم (إقامة متوسطة + أكل + تنقل + أنشطة)، بدون الطيران
        // الفندق يرفع التكلفة، وكل مسافر إضافي يكلف أقل لأنهم يتشاركون الغرف
        const TYPE_MIN_BUDGET = { youth: 3000, family: 15000, honeymoon: 15000 };
        const TYPE_MIN_PEOPLE = { youth: 1, family: 2, honeymoon: 2 };
        const HOTEL_FACTOR = { 3: 1, 4: 1.35, 5: 1.9 };

        function tripCost(country, s = state) {
                const hotel = s.hotelStars ? HOTEL_FACTOR[s.hotelStars] : 1;
                const people = 1 + 0.7 * (s.people - 1);
                return Math.round(country.dailyCost * hotel * people * s.duration);
        }

        // الدول المناسبة لنوع الرحلة (شهر العسل: الدول المهيأة له فقط)
        function fitsTripType(country) {
                return !state.tripType || country.tripTypes.includes(state.tripType);
        }

        function minBudgetFor() {
                return TYPE_MIN_BUDGET[state.tripType] || 3000;
        }

        // ===== التحكم بالميزانية =====
        function updateBudgetTrack() {
                if (!budgetRange) return;
                const min = parseInt(budgetRange.min, 10);
                const max = parseInt(budgetRange.max, 10);
                const percent = ((state.budget - min) / (max - min)) * 100;
                // الصفحة من اليمين لليسار: التعبئة تبدأ من اليمين مع النقطة
                const dir = getComputedStyle(budgetRange).direction === "rtl" ? "to left" : "to right";
                budgetRange.style.background = `linear-gradient(${dir}, var(--caramel) 0%, var(--caramel) ${percent}%, var(--cream-soft) ${percent}%, var(--cream-soft) 100%)`;
        }

        function syncBudgetUI() {
                if (budgetRange) {
                        budgetRange.min = minBudgetFor();
                        budgetRange.value = state.budget;
                }
                if (budgetDisplay) budgetDisplay.textContent = formatNumber(state.budget);
                const minLabel = document.getElementById("budgetMinLabel");
                if (minLabel) minLabel.textContent = arabicDigits(formatNumber(minBudgetFor())) + " ريال";
                updateBudgetTrack();
        }

        budgetRange?.addEventListener("input", () => {
                state.budget = parseInt(budgetRange.value, 10);
                if (budgetDisplay) budgetDisplay.textContent = formatNumber(state.budget);
                updateBudgetTrack();
                renderTicketStub();
        });
        updateBudgetTrack();

        // ===== نوع الرحلة (أول خطوة) =====
        document.querySelectorAll(".trip-card").forEach((card) => {
                card.addEventListener("click", () => {
                        document.querySelectorAll(".trip-card").forEach((c) => c.classList.remove("active"));
                        card.classList.add("active");
                        state.tripType = card.dataset.type;

                        // كل نوع له أقل ميزانية وأقل عدد مسافرين
                        state.budget = Math.max(minBudgetFor(), state.budget);
                        const minPeople = TYPE_MIN_PEOPLE[state.tripType] || 1;
                        if (state.tripType === "honeymoon") state.people = 2;
                        else if (state.people < minPeople) state.people = minPeople;
                        if (peopleDisplay) {
                                peopleDisplay.value = state.people;
                                peopleDisplay.readOnly = state.tripType === "honeymoon"; // شهر العسل شخصين
                        }
                        syncBudgetUI();

                        updateNextButtonState();
                        renderTicketStub();
                });
        });

        // ===== عدد المسافرين =====
        increasePeople?.addEventListener("click", () => {
                if (state.tripType === "honeymoon") return; // شهر العسل شخصين
                if (state.people < 20) {
                        state.people++;
                        if (peopleDisplay) peopleDisplay.value = state.people;
                        renderTicketStub();
                }
        });
        decreasePeople?.addEventListener("click", () => {
                const minPeople = TYPE_MIN_PEOPLE[state.tripType] || 1;
                if (state.people > minPeople) {
                        state.people--;
                        if (peopleDisplay) peopleDisplay.value = state.people;
                        renderTicketStub();
                }
        });

        // ===== مدة الإقامة =====
        increaseDuration?.addEventListener("click", () => {
                if (state.duration < 30) {
                        state.duration++;
                        if (durationDisplay) durationDisplay.value = state.duration;
                        renderTicketStub();
                }
        });
        decreaseDuration?.addEventListener("click", () => {
                if (state.duration > 1) {
                        state.duration--;
                        if (durationDisplay) durationDisplay.value = state.duration;
                        renderTicketStub();
                }
        });

        // ===== كتابة الرقم مباشرة (المسافرين والأيام) =====
        // نقبل الأرقام العربية والإنجليزية، ولو الرقم برا الحدود نرجعه لأقرب رقم مسموح
        function bindCounterInput(input, key, limits) {
                if (!input) return;
                const read = () => parseInt(input.value
                        .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
                        .replace(/[^0-9]/g, ""), 10);
                input.addEventListener("focus", () => { if (!input.readOnly) input.select(); });
                input.addEventListener("input", () => {
                        const n = read();
                        const { min, max } = limits();
                        if (n >= min && n <= max) {
                                state[key] = n;
                                renderTicketStub();
                        }
                });
                input.addEventListener("change", () => {
                        const n = read();
                        const { min, max, unit } = limits();
                        if (!Number.isNaN(n)) {
                                state[key] = Math.min(max, Math.max(min, n));
                                if (n > max) showToast(`أقصى شي ${max} ${unit}`, "info");
                                else if (n < min) showToast(`أقل شي ${min} ${unit}`, "info");
                        }
                        input.value = state[key];
                        renderTicketStub();
                });
                input.addEventListener("keydown", (e) => {
                        if (e.key === "Enter") { e.preventDefault(); input.blur(); }
                });
        }
        bindCounterInput(peopleDisplay, "people", () => state.tripType === "honeymoon"
                ? { min: 2, max: 2, unit: "مسافرين" }
                : { min: TYPE_MIN_PEOPLE[state.tripType] || 1, max: 20, unit: "مسافر" });
        bindCounterInput(durationDisplay, "duration", () => ({ min: 1, max: 30, unit: "يوم" }));

        // ===== اختيار القارة =====
        document.querySelectorAll(".continent-chip").forEach((chip) => {
                chip.addEventListener("click", () => {
                        const already = chip.classList.contains("active");
                        document.querySelectorAll(".continent-chip").forEach((c) => c.classList.remove("active"));
                        // لا نشيل العشوائي هنا — القارة والعشوائي يعملان معاً

                        if (already) {
                                state.continent = null;
                        } else {
                                chip.classList.add("active");
                                state.continent = chip.dataset.continent;
                        }
                        renderTicketStub();
                });
        });

        // ===== زر العشوائي =====
        randomBtn?.addEventListener("click", () => {
                const wasActive = randomBtn.classList.contains("active");
                // لا نشيل القارة المختارة — تبقى لتضيّق نطاق العشوائي

                if (wasActive) {
                        randomBtn.classList.remove("active");
                        state.isRandom = false;
                } else {
                        randomBtn.classList.add("active");
                        state.isRandom = true;
                }
                renderTicketStub();
        });

        // ===== الفعاليات =====
        const ALL_ACTIVITIES = ['beaches', 'sea', 'safari', 'mountains', 'amusement', 'resorts', 'museums', 'landmarks'];

        document.querySelectorAll(".activity-chip").forEach((chip) => {
                chip.addEventListener("click", () => {
                        const act = chip.dataset.activity;
                        const allChip = document.querySelector('.activity-chip[data-activity="all"]');

                        if (act === "all") {
                                const wasActive = chip.classList.contains("active");
                                document.querySelectorAll(".activity-chip").forEach((c) => c.classList.remove("active"));
                                if (!wasActive) {
                                        chip.classList.add("active");
                                        document.querySelectorAll(".activity-chip:not([data-activity='all'])").forEach((c) => c.classList.add("active"));
                                        state.activities = [...ALL_ACTIVITIES];
                                } else {
                                        state.activities = [];
                                }
                        } else {
                                // إلغاء "الكل" عند اختيار فردي
                                if (allChip) allChip.classList.remove("active");
                                chip.classList.toggle("active");
                                if (state.activities.includes(act)) {
                                        state.activities = state.activities.filter((a) => a !== act);
                                } else {
                                        state.activities.push(act);
                                }
                                // لو اختار كل الفعاليات يدوياً — نفعّل زر "الكل" تلقائياً
                                if (ALL_ACTIVITIES.every((a) => state.activities.includes(a)) && allChip) {
                                        allChip.classList.add("active");
                                }
                        }

                        updateNextButtonState();
                        renderTicketStub();
                });
        });

        // ===== التنقل بين الخطوات =====
        function showStep(n) {
                steps.forEach((s) => s.classList.toggle("active", parseInt(s.dataset.step, 10) === n));
                if (stepCodeEl) {
                        const meta = stepsMeta[n - 1];
                        stepCodeEl.textContent = `STEP ${String(n).padStart(2, "0")}/0${TOTAL_STEPS} · ${meta.code}`;
                }
                if (stepsFillEl) stepsFillEl.style.width = `${(n / TOTAL_STEPS) * 100}%`;
                if (prevBtn) prevBtn.disabled = n === 1;
                if (nextBtn) nextBtn.textContent = n === TOTAL_STEPS ? "عرض النتائج" : "التالي";
                updateNextButtonState();
        }

        // ===== الفنادق =====
        document.querySelectorAll(".hotel-chip").forEach((chip) => {
                chip.addEventListener("click", () => {
                        const already = chip.classList.contains("active");
                        document.querySelectorAll(".hotel-chip").forEach((c) => c.classList.remove("active"));
                        if (already) {
                                state.hotelStars = null;
                        } else {
                                chip.classList.add("active");
                                state.hotelStars = parseInt(chip.dataset.stars, 10);
                        }
                        renderTicketStub();
                });
        });

        function updateNextButtonState() {
                if (!nextBtn) return;
                if (state.step === 1) {
                        nextBtn.disabled = !state.tripType;
                } else if (state.step === 6) {
                        nextBtn.disabled = state.activities.length === 0;
                } else {
                        nextBtn.disabled = false;
                }
        }

        nextBtn?.addEventListener("click", () => {
                if (state.step === TOTAL_STEPS) {
                        if (wizard) wizard.style.display = "none";
                        if (resultsSection) resultsSection.style.display = "block";
                        renderResults();
                        resultsSection?.scrollIntoView({ behavior: "smooth" });
                        return;
                }
                state.step++;
                showStep(state.step);
        });

        prevBtn?.addEventListener("click", () => {
                if (state.step > 1) {
                        state.step--;
                        showStep(state.step);
                }
        });

        skipAllBtn?.addEventListener("click", () => {
                state.isSkipAll = true;
                if (wizard) wizard.style.display = "none";
                if (resultsSection) resultsSection.style.display = "block";
                renderResults();
                resultsSection?.scrollIntoView({ behavior: "smooth" });
        });

        restartBtn?.addEventListener("click", () => {
                state.step = 1;
                state.budget = 3000;
                state.tripType = null;
                state.people = 1;
                state.duration = 5;
                state.continent = null;
                state.hotelStars = null;
                state.isRandom = false;
                state.isSkipAll = false;
                state.activities = [];

                syncBudgetUI();
                if (peopleDisplay) { peopleDisplay.value = "1"; peopleDisplay.readOnly = false; }
                if (durationDisplay) durationDisplay.value = "5";
                document.querySelectorAll(".trip-card").forEach((c) => c.classList.remove("active"));
                document.querySelectorAll(".hotel-chip").forEach((c) => c.classList.remove("active"));
                document.querySelectorAll(".continent-chip").forEach((c) => c.classList.remove("active"));
                randomBtn?.classList.remove("active");
                document.querySelectorAll(".activity-chip").forEach((c) => c.classList.remove("active"));

                if (resultsSection) resultsSection.style.display = "none";
                if (wizard) wizard.style.display = "block";
                showStep(1);
                renderTicketStub();
                wizard?.scrollIntoView({ behavior: "smooth" });
        });

        // ===== حساب نسبة التطابق من الوصف المخفي (meta) =====
        // meta.fit: مدى مناسبة الدولة لكل نوع رحلة (0-3)
        // meta.strength: قوة الدولة في كل فعالية (0-3) — مو بس موجود/مو موجود
        // الوزن: نوع الرحلة 35 + الفعاليات 45 + المدة 10 + الميزانية 6 + الموسم 4
        function calculateMatch(country) {
                const meta = country.meta;
                if (!meta) {
                        let s = country.tripTypes.includes(state.tripType) ? 35 : 5;
                        if (state.activities.length > 0) {
                                const matched = state.activities.filter((a) => country.activities.includes(a)).length;
                                s += Math.round((matched / state.activities.length) * 45);
                        }
                        return Math.min(100, s);
                }

                let score = 0;
                const fit = state.tripType ? (meta.fit[state.tripType] || 0) : 2;
                score += (fit / 3) * 35;

                if (state.activities.length > 0) {
                        const sum = state.activities.reduce((t, a) => t + (meta.strength[a] || 0), 0);
                        score += (sum / (state.activities.length * 3)) * 45;
                } else {
                        score += 22;
                }

                // المدة: لو أيامك داخل المدة المناسبة للدولة تاخذ النقاط كاملة
                const d = state.duration;
                const gap = d < country.durationMin ? country.durationMin - d : (d > country.durationMax ? d - country.durationMax : 0);
                score += Math.max(0, 10 - gap * 3);

                // الميزانية: نفضّل الدولة اللي تستغل ميزانيتك (مو دايم الأرخص)
                const ratio = tripCost(country) / Math.max(1, state.budget);
                score += ratio >= 0.35 ? 6 : (ratio / 0.35) * 6;

                // الموسم: الشهر الحالي ضمن أفضل وقت للزيارة
                if (meta.months && meta.months.includes(new Date().getMonth() + 1)) score += 4;

                // العائلة وشهر العسل: سهولة الأكل الحلال ترفع شوي
                if ((state.tripType === "family" || state.tripType === "honeymoon") && meta.halal >= 2) score += 2;

                return Math.min(100, Math.max(0, Math.round(score)));
        }

        // ===== ترتيب متنوع: ما تتكرر نفس المنطقة فوق، ولا تطلع نفس الدولة أول كل مرة =====
        function diversify(list) {
                let recent = [];
                try { recent = JSON.parse(localStorage.getItem("sofrhRecentTops") || "[]"); } catch (_) {}
                const pool = list.map((c) => ({ c, base: c.score + Math.random() * 6 - (recent.includes(c.id) ? 8 : 0) }));
                const regionCount = {};
                const out = [];
                while (pool.length) {
                        let best = 0, bestVal = -Infinity;
                        pool.forEach((p, i) => {
                                const r = (p.c.meta && p.c.meta.region) || p.c.continent;
                                const val = p.base - (regionCount[r] || 0) * 12;
                                if (val > bestVal) { bestVal = val; best = i; }
                        });
                        const picked = pool.splice(best, 1)[0].c;
                        const r = (picked.meta && picked.meta.region) || picked.continent;
                        regionCount[r] = (regionCount[r] || 0) + 1;
                        out.push(picked);
                }
                if (out[0]) {
                        recent = [out[0].id, ...recent.filter((id) => id !== out[0].id)].slice(0, 3);
                        localStorage.setItem("sofrhRecentTops", JSON.stringify(recent));
                }
                return out;
        }

        // ===== ملاحظة الميزانية =====
        function budgetNoteHtml(country) {
                const cost = tripCost(country);
                const left = state.budget - cost;
                return `
            <div class="bp-note ok">
                <span class="note-icon">✅</span>
                <span>التكلفة التقريبية ${formatNumber(cost)} ريال لـ${arabicDigits(state.people)} ${state.people === 1 ? "مسافر" : "مسافرين"} و${arabicDigits(state.duration)} ${state.duration === 1 ? "يوم" : "أيام"} (بدون الطيران)${left >= 500 ? `، ويبقى لك ${formatNumber(left)} ريال` : ""}.</span>
            </div>`;
        }

        // رسالة لطيفة لما تكون الاختيارات أكبر من الميزانية
        function impossibleHtml(pool) {
                const costs = pool.map((c) => tripCost(c));
                const need = costs.length ? Math.ceil(Math.min(...costs) / 500) * 500 : 0;
                return `
            <div class="no-results plan-impossible">
                <div style="font-size:42px;line-height:1.2">🌴</div>
                <h3 style="margin:8px 0 6px">في الجنة إن شاء الله 😄</h3>
                <p style="margin:0">ميزانيتك (${formatNumber(state.budget)} ريال) ما تكفي ${arabicDigits(state.duration)} ${state.duration === 1 ? "يوم" : "أيام"}${state.hotelStars ? ` في فندق ${arabicDigits(state.hotelStars)} نجوم` : ""} لـ${arabicDigits(state.people)} ${state.people === 1 ? "مسافر" : "مسافرين"}.</p>
                ${need ? `<p style="margin:6px 0 0">أقل ميزانية تقريبية لهالخيارات: <strong>${formatNumber(need)} ريال</strong>. جرّب تقلل الأيام أو نجوم الفندق، أو تزود الميزانية.</p>` : ""}
            </div>`;
        }

        // ===== كرت بطاقة الصعود =====
        const BURJ_CODE = "SOFRAH10"; // كود خصم Burj
        // الجوال يروح لصفحة التحميل، والكمبيوتر يروح للموقع
        const BURJ_IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
                || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
        const BURJ_URL = BURJ_IS_MOBILE ? "https://useburj.com/get" : "https://useburj.com/ar";
        function cardTemplate(country, index, isFeaturedSingle, skipMode) {
                const featuredClass = (!skipMode && (index === 0 || isFeaturedSingle)) ? " featured" : "";
                const tag = skipMode
                        ? ""
                        : ((index === 0 && !isFeaturedSingle)
                                ? '<span class="bp-tag">الأنسب لرحلتك ⭐</span>'
                                : (isFeaturedSingle ? '<span class="bp-tag">اختيارك العشوائي 🎲</span>' : ""));
                const seatNum = `${arabicDigits(index + 1).padStart(2, "٠")}A`;

                const fieldsHtml = skipMode
                        ? `
                    <div class="bp-field"><span class="bp-k">DURATION</span><span class="bp-v">${arabicDigits(country.durationMin)}–${arabicDigits(country.durationMax)} يوم</span></div>
                    <div class="bp-field"><span class="bp-k">BUDGET</span><span class="bp-v">${formatNumber(country.dailyCost * country.durationMin)}–${formatNumber(country.dailyCost * country.durationMax)} ﷼</span></div>
                    <div class="bp-field"><span class="bp-k">BOARDING</span><span class="bp-v">${country.bestTime}</span></div>`
                        : `
                    <div class="bp-field"><span class="bp-k">MATCH</span><span class="bp-v">${country.score}%</span></div>
                    <div class="bp-field"><span class="bp-k">CLASS</span><span class="bp-v">${tripTypeArabicLabel(state.tripType)}</span></div>
                    <div class="bp-field"><span class="bp-k">BOARDING</span><span class="bp-v">${country.bestTime}</span></div>`;

                const noteHtml = skipMode ? "" : budgetNoteHtml(country);
                // سطر شراكة Burj — يظهر في كل التذاكر (نتائج الخطة + تصفح كل الدول)
                const burjHtml = `
                <div class="bp-burj">
                    <img src="/img/burj-logo.png" alt="Burj" width="28" height="26">
                    <a class="bp-burj-text" href="${BURJ_URL}" target="_blank" rel="noopener sponsored">جهّز شريحتك قبل الرحلة ←</a>
                    <span class="bp-burj-code" dir="ltr">${BURJ_CODE}</span>
                    <button type="button" class="bp-burj-copy">نسخ</button>
                </div>`;
                const advisoryBadge = country.advisory
                        ? `<button type="button" class="bp-advisory" data-id="${country.id}" aria-haspopup="dialog">⚠️ راجع تنبيهات السفر</button>`
                        : "";
                const readyBadge = !isActive(country)
                        ? '<span class="bp-not-ready">🚧 قريباً</span>'
                        // «متاح» = صفحة الدولة جاهزة. ما نعرضها مع التنبيه عشان ما تنفهم إن السفر لها متاح
                        : country.advisory ? "" : '<span class="bp-ready">✅ متاح</span>';

                // زر حفظ الخطة — يظهر فقط في نتائج الخطة الحقيقية (مو في وضع تصفح كل الدول)
                const saveBtnHtml = skipMode
                        ? ""
                        : `
                <button type="button" class="bp-save-plan"
                        data-id="${country.id}"
                        data-name="${country.nameAr}"
                        data-img="${country.img}">💾 احفظ هذه الخطة</button>`;
                const aiBtnHtml = !isActive(country)
                        ? ""
                        : `
                <button type="button" class="bp-ai-plan"
                        data-id="${country.id}"
                        data-name="${country.nameAr}">✨ خطط لي بالذكاء الاصطناعي</button>`;

                return `
        <div class="bp-card${featuredClass}">
            <div class="bp-main">
                <div class="bp-photo">
                    <img src="${country.img}" alt="${country.nameAr}">
                    ${advisoryBadge}
                    ${readyBadge}
                    ${tag}
                </div>
                <div class="bp-route">
                    <span>RUH</span><span class="bp-arrow">✈</span><span>${airportCode(country.nameEn)}</span>
                </div>
                <h3 class="bp-title">${country.nameAr}<small>${country.nameEn}</small></h3>
                <div class="bp-fields">${fieldsHtml}
                </div>
                ${noteHtml}
                ${burjHtml}
                ${saveBtnHtml}
                ${aiBtnHtml}
            </div>
            <div class="bp-perf" aria-hidden="true"></div>
            <div class="bp-stub">
                <div>
                    <span class="bp-seat-label">SEAT</span>
                    <span class="bp-seat-num">${seatNum}</span>
                </div>
                <div class="bp-barcode" aria-hidden="true"></div>
                <a href="${getCountryLink(country)}" class="bp-link">افتح ←</a>
            </div>
        </div>`;
        }
        // ===== حفظ الخطة في المفضلة =====
        // planId  = id الدولة + تاريخ اليوم
        // planName = اسم الدولة + الميزانية + عدد الأيام
        resultsGrid?.addEventListener("click", (e) => {
                const copyBtn = e.target.closest(".bp-burj-copy");
                if (copyBtn) {
                        const done = () => {
                                copyBtn.textContent = "تم النسخ ✓";
                                copyBtn.classList.add("copied");
                                setTimeout(() => { copyBtn.textContent = "نسخ"; copyBtn.classList.remove("copied"); }, 2000);
                        };
                        if (navigator.clipboard) navigator.clipboard.writeText(BURJ_CODE).then(done, done);
                        else done();
                        return;
                }
                const btn = e.target.closest(".bp-save-plan");
                if (!btn) return;

                const countryId = btn.dataset.id;
                const countryName = btn.dataset.name;
                const countryImg = btn.dataset.img;

                const today = new Date().toISOString().slice(0, 10);
                const planId = `${countryId}-${today}`;
                const dayWord = state.duration === 1 ? "يوم" : "أيام";
                const planName = `${countryName} – ${formatNumber(state.budget)} ريال – ${arabicDigits(state.duration)} ${dayWord}`;

                saveItem("plan", planId, planName, countryImg);
        });

        // ===== خطة الرحلة بالذكاء الاصطناعي =====
        // الباك اند هو اللي يتأكد إن الدولة مفتوحة (الدول المقفلة ما توصل لـ Gemini أبداً)
        // المدن والأكلات والفعاليات ناخذها من صفحة الدولة نفسها، عشان كل رابط في الخطة يودي لصفحة موجودة
        const AI_API = "https://sofrh-1.onrender.com";
        const AI_PLAN_API = AI_API + "/api/plan";
        const AI_LAST_KEY = "sfr_ai_plan_last";        // آخر خطة (عشان ما تضيع لو طلع من الصفحة)
        const AI_LAST_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
        const escHtml = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

        // مسار صفحة الدولة داخل الموقع (بدون الدومين، عشان fetch يكون من نفس الموقع)
        function countryPath(ctry) {
                try { return new URL(getCountryLink(ctry)).pathname; } catch (_) { return "/countries"; }
        }

        function aiStore(plan) {
                try {
                        if (plan) localStorage.setItem(AI_LAST_KEY, JSON.stringify(plan));
                        else localStorage.removeItem(AI_LAST_KEY);
                } catch (_) {}
        }
        function aiLoadStored() {
                try {
                        const p = JSON.parse(localStorage.getItem(AI_LAST_KEY) || "null");
                        if (!p || !p.data || !Array.isArray(p.data.days)) return null;
                        if (Date.now() - (p.ts || 0) > AI_LAST_MAX_AGE) { aiStore(null); return null; }
                        return p;
                } catch (_) { return null; }
        }

        // النافذة والعرض والحفظ والتعديل مشتركة مع الملف الشخصي (sfAiPlan في auth.js)
        const aiPlanModal = (bodyHtml) => sfAiPlan.modal(bodyHtml, { onClose: aiRenderBanner });

        function aiShow(plan) {
                document.getElementById("aiPlanBanner")?.remove();
                return sfAiPlan.show(plan, {
                        onClose: aiRenderBanner,
                        onChange: (p) => { if (!p.savedId) aiStore(p); },
                        onSaved: () => aiStore(null),   // انحفظت في الحساب، ما نحتاج النسخة المؤقتة
                });
        }

        // شريط "عندك خطة ما حفظتها" — يطلع لو رجع للصفحة بعد ما طلع منها
        function aiRenderBanner() {
                document.getElementById("aiPlanBanner")?.remove();
                const p = aiLoadStored();
                if (!p || p.savedId) return;
                const wizardEl = document.getElementById("wizard");
                if (!wizardEl) return;
                const bar = document.createElement("div");
                bar.id = "aiPlanBanner";
                bar.className = "ai-plan-banner";
                bar.innerHTML = `<span>عندك خطة لـ <b>${escHtml(p.countryName)}</b> ما حفظتها بعد</span>
                    <span class="ai-plan-banner-btns">
                        <button type="button" class="ai-plan-banner-open">افتحها</button>
                        <button type="button" class="ai-plan-banner-close" aria-label="تجاهل الخطة">تجاهل</button>
                    </span>`;
                bar.querySelector(".ai-plan-banner-open").addEventListener("click", () => aiShow(p));
                bar.querySelector(".ai-plan-banner-close").addEventListener("click", () => { aiStore(null); bar.remove(); });
                wizardEl.parentNode.insertBefore(bar, wizardEl);
        }

        // يطلب الخطة. الطلب نفسه (ميزانية، أيام، ...) ينحفظ، وزر «حاول مرة ثانية» يعيده مثل ما هو
        const AI_LOADING = "جاري تجهيز خطتك… قد تأخذ حوالي نصف دقيقة أول مرة";
        async function aiMakePlan(btn, req, tries) {
                btn.disabled = true;
                let error = "", wait = 0, data = null;
                try {
                        for (let n = 1; ; n++) {
                                aiPlanModal(`<p class="ai-plan-loading">${n > 1 ? "لسه فيه ضغط على الذكاء، نحاول لك مرة ثانية…" : AI_LOADING}</p>`);
                                const ctrl = new AbortController();
                                const timer = setTimeout(() => ctrl.abort(), 90000);
                                try {
                                        if (!req.page) req.page = req.ctry ? await sfAiPlan.readCountry(countryPath(req.ctry)) : { cities: [], recipes: [], events: [] };
                                        const res = await fetch(AI_PLAN_API, {
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                signal: ctrl.signal,
                                                body: JSON.stringify({ ...req.body, page_cities: req.page.cities, page_recipes: req.page.recipes, page_events: req.page.events }),
                                        });
                                        const out = await res.json().catch(() => ({}));
                                        if (res.ok && Array.isArray(out.days) && out.days.length) { data = out; break; }
                                        error = out.detail || "صار خطأ، حاول مرة ثانية";
                                        wait = sfRetry.after(res.ok ? 500 : res.status, out.detail);
                                } catch (_) {
                                        error = "تعذر الاتصال بالسيرفر، حاول بعد لحظات";
                                        wait = 0;
                                } finally {
                                        clearTimeout(timer);
                                }
                                if (wait !== 0 || n >= tries) break;
                                await sfRetry.pause(n);
                                if (!document.getElementById("aiPlanModal")) return;   // قفل النافذة، نوقف المحاولات
                        }
                } finally {
                        btn.disabled = false;
                }
                if (!data) {
                        aiPlanModal(`<p class="ai-plan-error">${escHtml(error)}</p>`);
                        if (wait !== null) document.querySelector("#aiPlanModal .ai-plan-error").after(sfRetry.button(() => aiMakePlan(btn, req, sfRetry.TRIES), wait));
                        return;
                }
                const plan = {
                        countryId: req.body.country_id,
                        countryName: req.body.country_name,
                        countryPath: req.ctry ? countryPath(req.ctry) : "/countries",
                        img: req.ctry ? req.ctry.img : "",
                        budget: req.body.budget,
                        people: req.body.people,
                        duration: req.body.duration,
                        data,
                        savedId: null,
                        ts: Date.now(),
                };
                aiStore(plan);
                aiShow(plan);
        }

        // s = الاختيارات: من الأسئلة الكاملة (state) أو من الكرت المصغر (miniState)
        function aiRequest(ctry, s) {
                return {
                        ctry,
                        page: null,
                        body: {
                                country_id: ctry.id,
                                country_name: ctry.nameAr,
                                budget: s.budget,
                                people: s.people,
                                duration: s.duration,
                                trip_type: s.tripType,
                                hotel_stars: s.hotelStars ? Number(s.hotelStars) : null,
                                activities: s.activities.filter((a) => a !== "all"),
                                estimated_cost: tripCost(ctry, s),
                        },
                };
        }

        resultsGrid?.addEventListener("click", (e) => {
                const btn = e.target.closest(".bp-ai-plan");
                if (!btn || btn.disabled) return;
                const ctry = countries.find((x) => x.id === btn.dataset.id);
                if (!ctry) return;
                // في «كل دول العالم» ما جاوب على الأسئلة، فنسأله عن هذي الدولة بس
                if (currentResultsSkipMode) openMiniPlan(ctry, btn);
                else aiMakePlan(btn, aiRequest(ctry, state), 1);
        });

        // ===== تنبيه السفر: سببه ورابط وزارة الخارجية =====
        const MOFA_URL = "https://www.mofa.gov.sa";
        const mofaLink = `<a href="${MOFA_URL}" target="_blank" rel="noopener">موقع وزارة الخارجية ←</a>`;

        resultsGrid?.addEventListener("click", (e) => {
                const badge = e.target.closest(".bp-advisory");
                const ctry = badge && countries.find((x) => x.id === badge.dataset.id);
                if (!ctry) return;
                const dlg = document.createElement("dialog");
                dlg.className = "mini-plan mini-advisory";
                dlg.setAttribute("aria-label", `تنبيه السفر إلى ${ctry.nameAr}`);
                dlg.innerHTML = `
                    <h3>⚠️ قبل ما تسافر إلى ${escHtml(ctry.nameAr)}</h3>
                    <p>وضعها الأمني أو السياسي حساس. ممكن يكون السفر لها ممنوع أو يحتاج إذن، والتعليمات تتغير، فتأكد من وزارة الخارجية قبل ما تحجز أي شي.</p>
                    <p>وجودها في سفرة عشان تتعرف عليها وعلى أكلها، مو توصية بالسفر لها.</p>
                    <div class="mini-advisory-btns">
                        <a class="ticket-btn solid" href="${MOFA_URL}" target="_blank" rel="noopener">افتح موقع وزارة الخارجية</a>
                        <button type="button" class="ticket-btn ghost">فهمت</button>
                    </div>`;
                dlg.addEventListener("click", (ev) => { if (ev.target === dlg || ev.target.closest("button")) dlg.close(); });
                dlg.addEventListener("close", () => dlg.remove());
                document.body.appendChild(dlg);
                dlg.showModal();
        });

        // ===== الكرت المصغر: نفس الأسئلة (بدون سؤال الوجهة) لدولة وحدة =====
        // إجاباته منفصلة عن state، وتبقى لو فتح دولة ثانية عشان ما يعيدها من أول
        const miniState = { tripType: null, budget: 3000, people: 1, duration: 5, hotelStars: null, activities: [] };
        const MINI_STEPS = 5;
        const MINI_MAX_BUDGET = 100000;

        function openMiniPlan(ctry, btn) {
                const s = miniState;
                // الفعاليات الموجودة في هذي الدولة بس
                const acts = ALL_ACTIVITIES.filter((a) => ctry.meta ? ctry.meta.strength[a] > 0 : ctry.activities.includes(a));
                s.activities = acts.length === 1 ? [...acts] : s.activities.filter((a) => acts.includes(a));
                let step = 1;

                // الخيارات نفسها منسوخة من الأسئلة الكاملة، فأي تعديل عليها هناك يوصل هنا
                const copy = (sel) => [...document.querySelectorAll(`#wizard ${sel}`)].map((el) => {
                        const c = el.cloneNode(true);
                        c.classList.remove("active");
                        return c.outerHTML;
                }).join("");
                const counter = (key, label, code) => `
                    <div class="counter-block">
                        <span class="counter-block-label">${label}<small>${code}</small></span>
                        <div class="counter-box">
                            <button type="button" class="counter-btn" data-dec="${key}" aria-label="تقليل ${label}">−</button>
                            <input type="text" class="counter-display" data-num="${key}" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="${label}، اكتب الرقم">
                            <button type="button" class="counter-btn" data-inc="${key}" aria-label="زيادة ${label}">+</button>
                        </div>
                    </div>`;
                const views = [
                        () => `<h3>وش نوع رحلتك؟</h3><div class="trip-type-grid">${copy(".trip-card")}</div>`,
                        () => `<h3>كم ميزانية سفرتك؟</h3>
                            <p class="mini-hint">للرحلة كاملة ولكل المسافرين، بدون تذاكر الطيران</p>
                            <div class="mini-budget"></div>
                            <input type="range" class="mini-range" max="${MINI_MAX_BUDGET}" step="500" aria-label="الميزانية بالريال">
                            <div class="range-labels"><span class="mini-min"></span><span>١٠٠٬٠٠٠+ ريال</span></div>`,
                        () => `<h3>كم مسافر، وكم يوم؟</h3>${counter("people", "عدد المسافرين", "PAX")}${counter("duration", "مدة الإقامة", "NIGHTS")}`,
                        () => `<h3>كم نجمة تبغاها للفندق؟</h3><p class="mini-hint">اختياري، تقدر تتخطاه</p><div class="hotel-grid">${copy(".hotel-chip")}</div>`,
                        () => `<h3>وش تحب تسوي في ${escHtml(ctry.nameAr)}؟</h3>
                            <p class="mini-hint">هذي الفعاليات الموجودة فيها، اختر وحدة على الأقل</p>
                            <div class="activities-grid">${acts.map((a) => copy(`.activity-chip[data-activity="${a}"]`)).join("")}${acts.length > 1 ? copy('.activity-chip[data-activity="all"]') : ""}</div>`,
                ];

                const dlg = document.createElement("dialog");
                dlg.className = "mini-plan";
                dlg.setAttribute("aria-label", `خطط رحلتك إلى ${ctry.nameAr}`);
                dlg.innerHTML = `
                    <div class="mini-head">
                        <img src="${escHtml(ctry.img)}" alt="">
                        <div><span dir="ltr">RUH ✈ ${airportCode(ctry.nameEn)}</span><strong>${escHtml(ctry.nameAr)}</strong></div>
                        <button type="button" class="mini-close" aria-label="إغلاق">✕</button>
                    </div>
                    <div class="mini-progress"><span class="ticket-steps-rule"><span class="ticket-steps-fill"></span></span><b dir="ltr"></b></div>
                    <div class="mini-body"></div>
                    ${ctry.advisory ? `<div class="mini-warn">⚠️ <span>وضع ${escHtml(ctry.nameAr)} حساس، تأكد من تعليمات السفر قبل ما تحجز. ${mofaLink}</span></div>` : ""}
                    <div class="mini-note" role="status" hidden></div>
                    <div class="mini-nav">
                        <button type="button" class="ticket-btn ghost" data-go="-1">السابق</button>
                        <button type="button" class="ticket-btn solid" data-go="1"></button>
                    </div>`;
                const $ = (q) => dlg.querySelector(q);
                const mark = (sel, on) => dlg.querySelectorAll(sel).forEach((el) => {
                        const v = on(el);
                        el.classList.toggle("active", v);
                        el.setAttribute("aria-pressed", v);
                });

                const minBudget = () => TYPE_MIN_BUDGET[s.tripType] || 3000;
                const limits = (key) => key === "duration" ? [1, 30]
                        : s.tripType === "honeymoon" ? [2, 2]
                        : [TYPE_MIN_PEOPLE[s.tripType] || 1, 20];
                const setNum = (key, n) => {
                        const [min, max] = limits(key);
                        s[key] = Math.min(max, Math.max(min, n));
                };

                // يحدّث الظاهر من غير ما يعيد رسم السؤال (عشان التركيز ما يضيع)
                function sync() {
                        mark(".trip-card", (el) => el.dataset.type === s.tripType);
                        mark(".hotel-chip", (el) => Number(el.dataset.stars) === s.hotelStars);
                        mark(".activity-chip", (el) => el.dataset.activity === "all"
                                ? acts.every((a) => s.activities.includes(a))
                                : s.activities.includes(el.dataset.activity));
                        dlg.querySelectorAll("[data-num]").forEach((el) => {
                                const [min, max] = limits(el.dataset.num);
                                el.value = s[el.dataset.num];
                                el.readOnly = min === max;
                                $(`[data-dec="${el.dataset.num}"]`).disabled = s[el.dataset.num] <= min;
                                $(`[data-inc="${el.dataset.num}"]`).disabled = s[el.dataset.num] >= max;
                        });
                        const range = $(".mini-range");
                        if (range) {
                                const min = minBudget();
                                range.min = min;
                                range.value = s.budget;
                                const pct = ((s.budget - min) / (MINI_MAX_BUDGET - min)) * 100;
                                range.style.background = `linear-gradient(to left, var(--caramel) ${pct}%, var(--cream-soft) ${pct}%)`;
                                $(".mini-budget").textContent = `${formatNumber(s.budget)} ريال`;
                                $(".mini-min").textContent = `${arabicDigits(formatNumber(min))} ريال`;
                        }

                        // الميزانية تكفي هذي الدولة؟ (من سؤال المسافرين والأيام وطالع)
                        const cost = tripCost(ctry, s);
                        const short = cost > s.budget;
                        const note = $(".mini-note");
                        const need = Math.ceil(cost / 500) * 500;
                        note.hidden = step < 3;
                        // التنبيه بأول سؤال وآخر سؤال (قبل «جهّز خطتي»)
                        if (ctry.advisory) $(".mini-warn").hidden = step !== 1 && step !== MINI_STEPS;
                        note.classList.toggle("is-short", short);
                        note.innerHTML = !short
                                ? `<span>التكلفة التقريبية ${formatNumber(cost)} ريال، وميزانيتك تكفي</span>`
                                : need <= MINI_MAX_BUDGET
                                        ? `<span>تحتاج تقريباً ${formatNumber(cost)} ريال، وميزانيتك ${formatNumber(s.budget)} ريال</span><button type="button" data-raise="${need}">ارفعها إلى ${formatNumber(need)} ريال</button>`
                                        : `<span>تحتاج تقريباً ${formatNumber(cost)} ريال. قلل الأيام أو المسافرين</span>`;

                        $(".ticket-steps-fill").style.width = `${(step / MINI_STEPS) * 100}%`;
                        $(".mini-progress b").textContent = `${step}/${MINI_STEPS}`;
                        $('[data-go="-1"]').disabled = step === 1;
                        const next = $('[data-go="1"]');
                        next.textContent = step === MINI_STEPS ? "جهّز خطتي ✨" : "التالي";
                        next.disabled = (step === 1 && !s.tripType) || (step === MINI_STEPS && (!s.activities.length || short));
                }
                function show() {
                        const body = $(".mini-body");
                        body.innerHTML = views[step - 1]();
                        body.scrollTop = 0;
                        sync();
                }

                // نقفل بالضغط برا فقط لو الضغطة بدت برا (سحب شريط الميزانية ممكن ينتهي خارج الكرت)
                let downOutside = false;
                dlg.addEventListener("pointerdown", (e) => { downOutside = e.target === dlg; });
                dlg.addEventListener("click", (e) => {
                        if ((e.target === dlg && downOutside) || e.target.closest(".mini-close")) { dlg.close(); return; }
                        const el = e.target.closest("button");
                        if (!el || el.disabled) return;
                        const d = el.dataset;
                        if (d.go) {
                                if (d.go === "1" && step === MINI_STEPS) {
                                        dlg.close();
                                        aiMakePlan(btn, aiRequest(ctry, { ...s, activities: [...s.activities] }), 1);
                                        return;
                                }
                                step += Number(d.go);
                                show();
                                return;
                        }
                        if (d.type) {
                                s.tripType = d.type;
                                s.budget = Math.max(minBudget(), s.budget);
                                setNum("people", s.people);
                        } else if (d.stars) {
                                s.hotelStars = s.hotelStars === Number(d.stars) ? null : Number(d.stars);
                        } else if (d.activity === "all") {
                                s.activities = acts.every((a) => s.activities.includes(a)) ? [] : [...acts];
                        } else if (d.activity) {
                                s.activities = s.activities.includes(d.activity)
                                        ? s.activities.filter((a) => a !== d.activity)
                                        : [...s.activities, d.activity];
                        } else if (d.inc) setNum(d.inc, s[d.inc] + 1);
                        else if (d.dec) setNum(d.dec, s[d.dec] - 1);
                        else if (d.raise) s.budget = Number(d.raise);
                        sync();
                });
                dlg.addEventListener("input", (e) => {
                        if (!e.target.matches(".mini-range")) return;
                        s.budget = Number(e.target.value);
                        sync();
                });
                dlg.addEventListener("change", (e) => {
                        const key = e.target.dataset.num;
                        if (!key) return;
                        const n = parseInt(e.target.value.replace(/[٠-٩]/g, (x) => "٠١٢٣٤٥٦٧٨٩".indexOf(x)).replace(/[^0-9]/g, ""), 10);
                        if (!Number.isNaN(n)) setNum(key, n);
                        sync();
                });
                dlg.addEventListener("focusin", (e) => { if (e.target.dataset.num && !e.target.readOnly) e.target.select(); });
                dlg.addEventListener("keydown", (e) => {
                        if (e.key === "Enter" && e.target.dataset.num) { e.preventDefault(); e.target.blur(); }
                });
                dlg.addEventListener("close", () => dlg.remove());

                document.body.appendChild(dlg);
                show();
                dlg.showModal();
        }

        // فتح خطة محفوظة من الملف الشخصي: /plan?ai=<رقم>
        (async function aiOpenFromUrl() {
                const raw = new URLSearchParams(location.search).get("ai") || "";
                if (!/^\d{1,10}$/.test(raw)) { aiRenderBanner(); return; }
                aiPlanModal('<p class="ai-plan-loading">جاري فتح خطتك…</p>');
                try {
                        const res = await fetch(`${AI_API}/api/plans/${raw}`);
                        const saved = await res.json().catch(() => ({}));
                        if (!res.ok) {
                                aiPlanModal(`<p class="ai-plan-error">${escHtml(saved.detail || "ما قدرنا نفتح الخطة")}</p>`);
                                return;
                        }
                        const ctry = countries.find((x) => x.id === saved.country_id);
                        aiShow({
                                countryId: saved.country_id,
                                countryName: saved.country_name,
                                countryPath: ctry ? countryPath(ctry) : "/countries",
                                img: saved.img,
                                budget: saved.params?.budget,
                                people: saved.params?.people,
                                duration: saved.params?.duration,
                                data: saved.plan,
                                savedId: saved.id,
                                ts: Date.now(),
                        });
                } catch (_) {
                        aiPlanModal('<p class="ai-plan-error">تعذر الاتصال بالسيرفر، حاول بعد لحظات</p>');
                }
        })();

        // ===== منع تكرار نفس الدولة مرتين متتاليتين بالاختيار العشوائي =====
        function pickRandomCountry() {
                const lastId = localStorage.getItem("sofrhLastRandomCountry");
                let pool = countries.filter((c) => isActive(c) && fitsTripType(c) && tripCost(c) <= state.budget);
                if (state.continent) pool = pool.filter((c) => (c._continent || c.continent) === state.continent);
                if (pool.length === 0) return null;
                if (pool.length > 1 && lastId) {
                        const filtered = pool.filter((c) => c.id !== lastId);
                        if (filtered.length > 0) pool = filtered;
                }
                // اختيار عشوائي موزون: الأنسب لاختياراتك فرصته أكبر، بس الكل ممكن يطلع
                const weights = pool.map((c) => calculateMatch(c) + 10);
                let roll = Math.random() * weights.reduce((t, w) => t + w, 0);
                let choice = pool[pool.length - 1];
                for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) { choice = pool[i]; break; } }
                localStorage.setItem("sofrhLastRandomCountry", choice.id);
                return choice;
        }
        // ===== البحث الحي داخل النتائج =====
        let currentResultsList = [];
        let currentResultsSkipMode = false;
        let currentFilterContinent = null;

        function applySearchFilter() {
                if (!resultsGrid) return;
                const q = normalizeArabic((resultsSearch?.value || "").trim().toLowerCase());

                let filtered = currentFilterContinent
                        ? currentResultsList.filter((c) => (c._continent || c.continent) === currentFilterContinent)
                        : currentResultsList;

                if (q) {
                        filtered = filtered.filter((c) =>
                                normalizeArabic(c.nameAr.toLowerCase()).includes(q) || c.nameEn.toLowerCase().includes(q)
                        );
                }

                if (filtered.length === 0) {
                        resultsGrid.innerHTML = (!currentResultsSkipMode && !q)
                                ? `<p class="no-results">ما فيه وجهات متاحة حالياً بهذي الخيارات</p>`
                                : `<p class="no-results">ما لقينا دولة تطابق بحثك 🔍 — جرّب اسم ثاني.</p>`;
                        return;
                }
                const sorted = [...filtered].sort((a, b) => {
                        const aReady = isActive(a) ? 1 : 0;
                        const bReady = isActive(b) ? 1 : 0;
                        return bReady - aReady;
                });
                resultsGrid.innerHTML = sorted.map((c, i) => cardTemplate(c, i, false, currentResultsSkipMode)).join("");
        }

        resultsSearch?.addEventListener("input", applySearchFilter);

        // فلتر القارات في صفحة النتائج (skipAll)
        resultsContiFilter?.querySelectorAll(".rcf-chip").forEach((chip) => {
                chip.addEventListener("click", () => {
                        resultsContiFilter.querySelectorAll(".rcf-chip").forEach((c) => c.classList.remove("active"));
                        chip.classList.add("active");
                        const val = chip.dataset.continent;
                        currentFilterContinent = val === "all" ? null : val;
                        if (resultsSearch) resultsSearch.value = "";
                        applySearchFilter();
                });
        });

        function renderResults() {
                if (!resultsGrid) return;
                if (resultsSearch) resultsSearch.value = "";

                if (state.isSkipAll) {
                        resultsGrid.classList.remove("random-mode");
                        if (rerollBtn) rerollBtn.style.display = "none";
                        if (resultsSearchWrap) resultsSearchWrap.style.display = "block";
                        if (resultsContiFilter) {
                                resultsContiFilter.style.display = "block";
                                // إعادة تعيين الفلتر
                                resultsContiFilter.querySelectorAll(".rcf-chip").forEach((c) => c.classList.remove("active"));
                                const allChip = resultsContiFilter.querySelector('[data-continent="all"]');
                                if (allChip) allChip.classList.add("active");
                                currentFilterContinent = null;
                        }
                        if (resultsTitle) resultsTitle.textContent = "كل دول العالم";
                        if (resultsSubtitle) {
                                resultsSubtitle.textContent = `بدون أي تصفية حسب تفضيلاتك — ${arabicDigits(countries.length)} وجهة، مرتبة أبجدياً`;
                        }
                        currentResultsList = countries.slice().sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar"));
                        currentResultsSkipMode = true;
                        applySearchFilter();
                        return;
                }

                if (resultsContiFilter) resultsContiFilter.style.display = "none";
                currentFilterContinent = null;

                // الدول المناسبة لنوع الرحلة والقارة، واللي تكفيها الميزانية فعلاً
                const eligible = countries.filter((c) => isActive(c) && fitsTripType(c)
                        && (!state.continent || (c._continent || c.continent) === state.continent));
                const affordable = eligible.filter((c) => tripCost(c) <= state.budget);

                if (affordable.length === 0) {
                        if (resultsTitle) resultsTitle.textContent = "نراجع خطتك";
                        if (resultsSubtitle) resultsSubtitle.textContent = "";
                        if (resultsSearchWrap) resultsSearchWrap.style.display = "none";
                        if (rerollBtn) rerollBtn.style.display = "none";
                        resultsGrid.classList.remove("random-mode");
                        resultsGrid.innerHTML = impossibleHtml(eligible);
                        return;
                }

                if (state.isRandom) {
                        const picked = pickRandomCountry();
                        const scoredCountry = { ...picked, score: calculateMatch(picked) };
                        const continentLabel = state.continent ? ` من ${continentNames[state.continent]}` : "";
                        if (resultsTitle) resultsTitle.textContent = "وجهتك العشوائية";
                        if (resultsSubtitle) resultsSubtitle.textContent = `اخترنا لك دولة عشوائية${continentLabel} — اضغط جرّب وجهة ثانية لاختيار غيرها`;
                        if (resultsSearchWrap) resultsSearchWrap.style.display = "none";
                        resultsGrid.classList.add("random-mode");
                        resultsGrid.innerHTML = cardTemplate(scoredCountry, 0, true, false);
                        if (rerollBtn) rerollBtn.style.display = "inline-block";
                        return;
                }

                resultsGrid.classList.remove("random-mode");
                if (rerollBtn) rerollBtn.style.display = "none";
                if (resultsSearchWrap) resultsSearchWrap.style.display = "block";

                const pool = affordable;
                if (state.continent) {
                        if (resultsTitle) resultsTitle.textContent = `أفضل وجهات ${continentNames[state.continent] || ""} لك`;
                } else {
                        if (resultsTitle) resultsTitle.textContent = "أفضل وجهات العالم لك";
                }
                if (resultsSubtitle) {
                        resultsSubtitle.textContent = `وجهات تكفيها ميزانيتك، مرتبة من الأقرب لاختياراتك — ${arabicDigits(pool.length)} وجهة`;
                }

                currentResultsList = diversify(pool.map((c) => ({ ...c, score: calculateMatch(c) })));
                currentResultsSkipMode = false;
                applySearchFilter();
        }

        rerollBtn?.addEventListener("click", () => {
                renderResults();
                resultsSection?.scrollIntoView({ behavior: "smooth" });
        });

        // ===== إحصائيات الهيرو (محسوبة تلقائياً من بيانات الدول) =====
        const heroStats = document.getElementById("heroStats");
        if (heroStats) {
                const continentCount = new Set(countries.map((c) => c.continent)).size;
                heroStats.innerHTML = `
            <div class="hero-stat">
                <span class="hero-stat-num">${arabicDigits(countries.length)}</span>
                <span class="hero-stat-label">وجهة حول العالم</span>
            </div>
            <span class="hero-stat-divider"></span>
            <div class="hero-stat">
                <span class="hero-stat-num">${arabicDigits(continentCount)}</span>
                <span class="hero-stat-label">قارات</span>
            </div>
            <span class="hero-stat-divider"></span>
            <div class="hero-stat">
                <span class="hero-stat-num">٣٠٠٠+ ريال</span>
                <span class="hero-stat-label">نقطة البداية</span>
            </div>
        `;
        }

        renderTicketStub();

        // ── تطبيق صور الدول من /countries/status — مع no-flash ──────────────────
        (async function applyPlanImages() {
            const SOON    = 'https://res.cloudinary.com/dqe6mmkzz/image/upload/v1792593486/soon.png';
            const UPGRADE = 'https://res.cloudinary.com/dqe6mmkzz/image/upload/v1793163185/Upgrade.jpg';
            const API     = 'https://sofrh-1.onrender.com';
            const CACHE_K = 'sfr_cstatus_v1';

            function buildImgMap(list) {
                const m = {};
                list.forEach(item => {
                    const id = item.id === 'moroco' ? 'morocco' : item.id;
                    if (item.status) liveStatuses[item.id] = item.status;
                    if (item.status === 'coming_soon')    m[id] = SOON;
                    else if (item.status === 'in_development') m[id] = UPGRADE;
                    else if (item.image_url)               m[id] = item.image_url;
                });
                return m;
            }

            function patchCountries(imgMap) {
                countries.forEach(c => { if (imgMap[c.id]) c.img = imgMap[c.id]; });
            }

            // no-flash: طبّق الكاش فوراً
            try {
                const cached = JSON.parse(localStorage.getItem(CACHE_K) || 'null');
                if (cached) patchCountries(buildImgMap(Object.values(cached)));
            } catch (_) {}

            // جيب من الـ API وحدّث
            try {
                const res = await fetch(`${API}/countries/status`);
                if (!res.ok) return;
                const list = await res.json();
                // شارك نفس الكاش مع countries.js
                const statusMap = {};
                list.forEach(item => { statusMap[item.id] = item; });
                try { localStorage.setItem(CACHE_K, JSON.stringify(statusMap)); } catch(_) {}
                patchCountries(buildImgMap(list));
            } catch (_) { /* لو الـ API فشل، تستخدم img الموجودة */ }
        })();

        showStep(1);
});