import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'app_colors.dart';
import 'city.dart';
import 'city_details_screen.dart';
import 'countries_screen.dart'
    show
        Country,
        CountryStatus,
        cachedCountries,
        fetchCountryStatuses,
        kSoonImage,
        kUpgradeImage,
        hiddenCountryNames,
        normalizeArabic;
import 'country_details_screen.dart';
import 'events_screen.dart' show EventDetailsScreen;
import 'favorites_service.dart' show SiteContent, SiteCountryPage;
import 'favorites_store.dart';
import 'image_url.dart';
import 'login_screen.dart';
import 'recipes_screen.dart' show RecipeDetailsScreen;
import 'user_session.dart';

// ═══════════════════════════════════════════════════════════════════════
// خطتي — نفس معالج الموقع (plan/plan.js) ونفس البيانات:
// • بيانات الدول تنقرأ من مصفوفة countries في plan.js على الموقع
// • الحالة والصور من /countries/status (نفس الأدمن وصفحة الدول)
// ═══════════════════════════════════════════════════════════════════════

const _kPlanJs = 'https://sofrh.vercel.app/plan/plan.js';

class PlanCountry {
  final String id;
  final String nameAr;
  final String nameEn;
  final String continent;
  final String baseImg;
  final int dailyCost;
  final int durationMin;
  final int durationMax;
  final List<String> tripTypes;
  final List<String> activities;
  final String bestTime;
  final bool ready;
  final bool advisory;

  // الوصف المخفي (meta في plan.js) — للفلترة والترتيب فقط، ما يظهر للمستخدم
  final Map<String, int> fit; // مناسبة الدولة لنوع الرحلة 0-3
  final Map<String, int> strength; // قوة الدولة في كل فعالية 0-3
  final String region; // منطقة للتنويع
  final List<int> months; // أفضل شهور الزيارة
  final int halal; // سهولة الأكل الحلال 0-3

  String img;
  String status; // '' = ما فيه حالة من الأدمن

  PlanCountry({
    required this.id,
    required this.nameAr,
    required this.nameEn,
    required this.continent,
    required this.baseImg,
    required this.dailyCost,
    required this.durationMin,
    required this.durationMax,
    required this.tripTypes,
    required this.activities,
    required this.bestTime,
    required this.ready,
    required this.advisory,
    this.fit = const {},
    this.strength = const {},
    this.region = '',
    this.months = const [],
    this.halal = 0,
  })  : img = baseImg,
        status = '';

  /// معرّف الدولة في الأدمن/الصفحات (المغرب: moroco)
  String get statusId => id == 'morocco' ? 'moroco' : id;

  /// مسار صفحة الدولة في الموقع
  String get sitePath => '/countries/${continent.replaceAll('_', '-')}/$statusId';

  /// حالة الأدمن أولاً، وإلا علامة ready في البيانات
  bool get isActive => status.isNotEmpty ? status == 'active' : ready;

  factory PlanCountry.fromJson(Map<String, dynamic> j) {
    int n(dynamic v) => v is num ? v.round() : int.tryParse('$v') ?? 0;
    List<String> l(dynamic v) => v is List ? v.map((e) => '$e').toList() : <String>[];
    Map<String, int> m(dynamic v) =>
        v is Map ? v.map((k, val) => MapEntry('$k', n(val))) : <String, int>{};
    final meta = j['meta'] is Map ? Map<String, dynamic>.from(j['meta'] as Map) : <String, dynamic>{};
    return PlanCountry(
      id: '${j['id'] ?? ''}',
      nameAr: '${j['nameAr'] ?? ''}',
      nameEn: '${j['nameEn'] ?? ''}',
      continent: '${j['continent'] ?? ''}',
      baseImg: resolveImageUrl('${j['img'] ?? ''}'),
      dailyCost: max(1, n(j['dailyCost'])),
      durationMin: n(j['durationMin']),
      durationMax: n(j['durationMax']),
      tripTypes: l(j['tripTypes']),
      activities: l(j['activities']),
      bestTime: '${j['bestTime'] ?? ''}',
      ready: j['ready'] != false,
      advisory: j['advisory'] != null && j['advisory'] != false,
      fit: m(meta['fit']),
      strength: m(meta['strength']),
      region: '${meta['region'] ?? ''}',
      months: meta['months'] is List ? (meta['months'] as List).map(n).toList() : <int>[],
      halal: n(meta['halal']),
    );
  }

  void applyStatus(CountryStatus? s) {
    if (s == null) return;
    status = s.status;
    if (s.status == 'coming_soon') {
      img = kSoonImage;
    } else if (s.status == 'in_development') {
      img = kUpgradeImage;
    } else {
      img = s.imageUrl.isNotEmpty ? s.imageUrl : baseImg;
    }
  }
}

Future<List<PlanCountry>>? _planCache;

/// يقرأ مصفوفة الدول من plan.js + يطبّق حالات الأدمن وصورها
Future<List<PlanCountry>> fetchPlanCountries({bool refresh = false}) {
  if (refresh) _planCache = null;
  return _planCache ??= Future.wait([
    http.get(Uri.parse(_kPlanJs)),
    fetchCountryStatuses(),
  ]).then((r) {
    final res = r[0] as http.Response;
    final statuses = r[1] as Map<String, CountryStatus>;
    if (res.statusCode != 200) throw Exception('plan.js ${res.statusCode}');
    final js = utf8.decode(res.bodyBytes);
    final at = js.indexOf('const countries =');
    if (at < 0) throw Exception('no countries array');
    final start = js.indexOf('[', at);
    final end = js.indexOf('];', start);
    final list = (jsonDecode(js.substring(start, end + 1)) as List)
        .whereType<Map>()
        .map((m) => PlanCountry.fromJson(Map<String, dynamic>.from(m)))
        .where((c) => c.id.isNotEmpty)
        .toList();
    for (final c in list) {
      c.applyStatus(statuses[c.statusId]);
    }
    return list;
  }).catchError((Object e) {
    _planCache = null;
    throw e;
  });
}

// ── نصوص ثابتة (نفس plan.html) ────────────────────────────────────────
const _continentNames = {
  'asia': 'آسيا',
  'europe': 'أوروبا',
  'africa': 'أفريقيا',
  'north_america': 'أمريكا الشمالية',
  'south_america': 'أمريكا الجنوبية',
  'oceania': 'أوقيانوسيا',
};

const _tripTypes = [
  ['youth', 'شبابية', 'YOUTH'],
  ['family', 'عائلية', 'FAMILY'],
  ['honeymoon', 'شهر عسل', 'HONEYMOON'],
];

const _hotels = [
  [4, '★★★★', '٤ نجوم', '٥٥٠ – ١٣٠٠ ⃁ / ليلة'],
  [5, '★★★★★', '٥ نجوم', '١٣٠٠ – ٤٠٠٠+ ⃁ / ليلة'],
];

const _activities = [
  ['beaches', 'شواطئ', 'استرخاء وشمس'],
  ['sea', 'بحر', 'غطس ورياضات مائية'],
  ['safari', 'سفاري', 'مغامرات طبيعية'],
  ['mountains', 'جبال', 'هواء نقي ومناظر'],
  ['amusement', 'ملاهي', 'مرح وترفيه'],
  ['resorts', 'منتجعات', 'راحة ورفاهية'],
  ['museums', 'متاحف', 'تاريخ وثقافة'],
  ['landmarks', 'معالم', 'سياحة وذكريات'],
];

const _stepsMeta = [
  ['نوع الرحلة', 'TRIP TYPE'],
  ['الميزانية', 'BUDGET'],
  ['المسافرين والمدة', 'TRAVELERS'],
  ['الفندق', 'HOTEL'],
  ['الوجهة', 'DESTINATION'],
  ['الفعاليات', 'ACTIVITIES'],
];

String _ar(Object n) {
  const d = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return '$n'.split('').map((c) => int.tryParse(c) != null ? d[int.parse(c)] : c).join();
}

String _fmt(num n) {
  final s = n.round().toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
    b.write(s[i]);
  }
  return b.toString();
}

String _tripLabel(String? t) =>
    t == 'youth' ? 'شبابية' : t == 'family' ? 'عائلية' : t == 'honeymoon' ? 'شهر عسل' : '—';

String _days(int n) => n == 1 ? 'يوم' : 'أيام';

// ── حساب التكلفة (نفس معادلة plan.js في الموقع) ───────────────────────
// dailyCost = تكلفة الفرد باليوم بدون الطيران. الفندق يرفعها، وكل مسافر
// إضافي يكلف أقل لأنهم يتشاركون الغرف.
const _typeMinBudget = {'youth': 3000, 'family': 15000, 'honeymoon': 15000};
const _typeMinPeople = {'youth': 1, 'family': 2, 'honeymoon': 2};
const _hotelFactor = {3: 1.0, 4: 1.35, 5: 1.9};
const _maxBudget = 100000;

int _tripCost(PlanCountry c, {required int people, required int duration, int? stars}) {
  final hotel = stars == null ? 1.0 : (_hotelFactor[stars] ?? 1.0);
  final ppl = 1 + 0.7 * (people - 1);
  return (c.dailyCost * hotel * ppl * duration).round();
}

// ═══════════════════════════════════════════════════════════════════════

class TripPlannerScreen extends StatefulWidget {
  const TripPlannerScreen({super.key});

  @override
  State<TripPlannerScreen> createState() => _TripPlannerScreenState();
}

enum _Mode { wizard, results, random, all }

class _TripPlannerScreenState extends State<TripPlannerScreen> {
  late Future<List<PlanCountry>> _future;

  // حالة المعالج — نفس state في plan.js
  int _step = 1;
  int _budget = 3000;
  String? _tripType;
  int _people = 1;
  int _duration = 5;
  int? _hotelStars;
  String? _continent;
  bool _isRandom = false;
  final Set<String> _acts = {};

  _Mode _mode = _Mode.wizard;
  String _query = '';
  String? _filterContinent;
  PlanCountry? _randomPick;
  String? _lastRandomId;
  List<PlanCountry>? _ranked; // ترتيب النتائج المتنوع (ينحسب مرة وحدة لكل عرض)
  final List<String> _recentTops = []; // آخر الدول اللي طلعت أول

  @override
  void initState() {
    super.initState();
    _future = fetchPlanCountries();
    _loadDraft();
  }

  Future<void> _reload() async {
    setState(() {
      _ranked = null;
      _future = fetchPlanCountries(refresh: true);
    });
    try {
      await _future;
    } catch (_) {}
  }

  int get _minBudget => _typeMinBudget[_tripType] ?? 3000;

  int _cost(PlanCountry c) => _tripCost(c, people: _people, duration: _duration, stars: _hotelStars);

  bool _fits(PlanCountry c) => _tripType == null || c.tripTypes.contains(_tripType);

  /// الدول المناسبة لنوع الرحلة والقارة
  List<PlanCountry> _eligible(List<PlanCountry> all) => all
      .where((c) => c.isActive && _fits(c) && (_continent == null || c.continent == _continent))
      .toList();

  bool get _nextEnabled {
    if (_step == 1) return _tripType != null;
    if (_step == 6) return _acts.isNotEmpty;
    return true;
  }

  void _restart() {
    setState(() {
      _step = 1;
      _budget = 3000;
      _tripType = null;
      _people = 1;
      _duration = 5;
      _hotelStars = null;
      _continent = null;
      _isRandom = false;
      _acts.clear();
      _mode = _Mode.wizard;
      _ranked = null;
      _query = '';
      _filterContinent = null;
    });
  }

  // نفس calculateMatch في plan.js: نوع الرحلة 35 + الفعاليات 45 + المدة 10 + الميزانية 6 + الموسم 4
  int _match(PlanCountry c) {
    if (c.fit.isEmpty) {
      var s = c.tripTypes.contains(_tripType) ? 35 : 5;
      if (_acts.isNotEmpty) {
        s += ((_acts.where(c.activities.contains).length / _acts.length) * 45).round();
      }
      return s.clamp(0, 100);
    }
    var score = 0.0;
    final fit = _tripType == null ? 2 : (c.fit[_tripType] ?? 0);
    score += fit / 3 * 35;
    if (_acts.isNotEmpty) {
      final sum = _acts.fold<int>(0, (t, a) => t + (c.strength[a] ?? 0));
      score += sum / (_acts.length * 3) * 45;
    } else {
      score += 22;
    }
    final gap = _duration < c.durationMin
        ? c.durationMin - _duration
        : (_duration > c.durationMax ? _duration - c.durationMax : 0);
    score += max(0, 10 - gap * 3);
    final ratio = _cost(c) / max(1, _budget);
    score += ratio >= 0.35 ? 6 : ratio / 0.35 * 6;
    if (c.months.contains(DateTime.now().month)) score += 4;
    if ((_tripType == 'family' || _tripType == 'honeymoon') && c.halal >= 2) score += 2;
    return score.round().clamp(0, 100);
  }

  // نفس diversify في plan.js: ما تتكرر نفس المنطقة فوق، ولا تطلع نفس الدولة أول كل مرة
  List<PlanCountry> _diversify(List<PlanCountry> list) {
    final rnd = Random();
    final pool = [
      for (final c in list)
        (c: c, base: _match(c) + rnd.nextDouble() * 6 - (_recentTops.contains(c.id) ? 8 : 0))
    ];
    final regionCount = <String, int>{};
    final out = <PlanCountry>[];
    while (pool.isNotEmpty) {
      var best = 0;
      var bestVal = double.negativeInfinity;
      for (var i = 0; i < pool.length; i++) {
        final r = pool[i].c.region.isEmpty ? pool[i].c.continent : pool[i].c.region;
        final v = pool[i].base - (regionCount[r] ?? 0) * 12;
        if (v > bestVal) {
          bestVal = v;
          best = i;
        }
      }
      final picked = pool.removeAt(best).c;
      final r = picked.region.isEmpty ? picked.continent : picked.region;
      regionCount[r] = (regionCount[r] ?? 0) + 1;
      out.add(picked);
    }
    if (out.isNotEmpty) {
      _recentTops
        ..remove(out.first.id)
        ..insert(0, out.first.id);
      if (_recentTops.length > 3) _recentTops.removeLast();
    }
    return out;
  }

  PlanCountry? _pickRandom(List<PlanCountry> all) {
    var pool = _eligible(all).where((c) => _cost(c) <= _budget).toList();
    if (pool.isEmpty) return null;
    if (pool.length > 1 && _lastRandomId != null) {
      final f = pool.where((c) => c.id != _lastRandomId).toList();
      if (f.isNotEmpty) pool = f;
    }
    // اختيار موزون: الأنسب فرصته أكبر، بس الكل ممكن يطلع
    final weights = pool.map((c) => _match(c) + 10).toList();
    var roll = Random().nextDouble() * weights.reduce((a, b) => a + b);
    var pick = pool.last;
    for (var i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        pick = pool[i];
        break;
      }
    }
    _lastRandomId = pick.id;
    return pick;
  }

  void _showResults(List<PlanCountry> all, {bool skipAll = false}) {
    setState(() {
      _query = '';
      _filterContinent = null;
      if (skipAll) {
        _mode = _Mode.all;
      } else if (_isRandom) {
        _randomPick = _pickRandom(all);
        _mode = _Mode.random;
      } else {
        _ranked = _diversify(_eligible(all).where((c) => _cost(c) <= _budget).toList());
        _mode = _Mode.results;
      }
    });
  }

  Future<void> _openCountry(PlanCountry c) async {
    if (!c.isActive) {
      _snack('${c.nameAr} قريباً');
      return;
    }
    try {
      final list = await cachedCountries();
      Country? found;
      for (final x in list) {
        if (x.slug == c.statusId || x.slug == c.id) {
          found = x;
          break;
        }
      }
      if (!mounted) return;
      if (found == null) {
        _snack('صفحة ${c.nameAr} مو جاهزة في التطبيق');
        return;
      }
      Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => CountryDetailsScreen(country: found!)),
      );
    } catch (_) {
      _snack('تعذر فتح الدولة، تأكد من الاتصال', type: SfToastType.error);
    }
  }

  Future<void> _savePlan(PlanCountry c) async {
    if (!await UserSession.isLoggedIn()) {
      _snack('سجّل دخولك أول عشان تحفظ خطتك', type: SfToastType.error);
      return;
    }
    final email = await UserSession.getUserEmail() ?? '';
    final today = DateTime.now().toIso8601String().substring(0, 10);
    final id = '${c.id}-$today';
    if (FavoritesStore.instance.isFavorite('plan', id)) {
      _snack('الخطة محفوظة من قبل');
      return;
    }
    final err = await FavoritesStore.instance.toggle(
      type: 'plan',
      id: id,
      name: '${c.nameAr} – ${_fmt(_budget)} ريال – ${_ar(_duration)} ${_days(_duration)}',
      img: c.img,
      email: email,
    );
    _snack(err ?? 'انحفظت الخطة في ملفك', type: err == null ? SfToastType.success : SfToastType.error);
  }

  // إجابات الكرت المصغر: منفصلة عن أسئلة المعالج، وتبقى لو فتح دولة ثانية
  final _MiniAnswers _mini = _MiniAnswers();

  // في «كل دول العالم» ما جاوب على الأسئلة، فنسأله عن هذي الدولة بس (openMiniPlan في plan.js)
  Future<void> _askMini(PlanCountry c) async {
    if (!await UserSession.isLoggedIn()) {
      _snack('سجّل دخولك أول عشان نسوي لك خطة بالذكاء الاصطناعي', type: SfToastType.error);
      return;
    }
    if (!mounted) return;
    final go = await showModalBottomSheet<bool>(
      context: context,
      useRootNavigator: true,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => Directionality(
        textDirection: TextDirection.rtl,
        child: _MiniPlanSheet(host: this, country: c, answers: _mini),
      ),
    );
    if (go == true) await _aiPlan(c, _mini);
  }

  // ✨ خطة بالذكاء الاصطناعي — نفس /api/plan اللي يستخدمه الموقع
  // a = إجابات الكرت المصغر، وبدونها ناخذ إجابات المعالج
  Future<void> _aiPlan(PlanCountry c, [_MiniAnswers? a]) async {
    if (!await UserSession.isLoggedIn()) {
      _snack('سجّل دخولك أول عشان نسوي لك خطة بالذكاء الاصطناعي', type: SfToastType.error);
      return;
    }
    if (!mounted || !await AiConsent.ensure(context) || !mounted) return;
    // فوق التطبيق كامل: شاشة الخطة لها شريطها وزر رجوعها
    await Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute(
        builder: (_) => AiPlanScreen(
          countryId: c.id,
          sitePath: c.sitePath,
          countryName: c.nameAr,
          countryEn: c.nameEn,
          img: c.img,
          budget: a?.budget ?? _budget,
          people: a?.people ?? _people,
          duration: a?.duration ?? _duration,
          tripType: a == null ? _tripType : a.tripType,
          hotelStars: a == null ? _hotelStars : a.hotelStars,
          activities: (a?.acts ?? _acts).where((x) => x != 'all').toList(),
          estimatedCost: a?.cost(c) ?? _cost(c),
        ),
      ),
    );
    _loadDraft();
  }

  // آخر خطة ذكاء اصطناعي ما انحفظت (نفس شريط الموقع)
  Map<String, dynamic>? _draft;

  Future<void> _loadDraft() async {
    final d = await AiPlanDraft.load();
    if (mounted) setState(() => _draft = d);
  }

  Future<void> _openDraft() async {
    final d = _draft;
    if (d == null) return;
    await Navigator.of(context, rootNavigator: true)
        .push(MaterialPageRoute(builder: (_) => AiPlanScreen.fromDraft(d)));
    _loadDraft();
  }

  Widget _draftBar(AppPalette pal, Map<String, dynamic> d) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsetsDirectional.fromSTEB(16, 8, 6, 8),
      decoration: BoxDecoration(
        color: pal.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.accent),
      ),
      child: Row(children: [
        Expanded(
          child: Text('عندك خطة ${d['countryName']} ما حفظتها',
              style: AppText.sans(size: 14, weight: FontWeight.w600, color: pal.ink)),
        ),
        TextButton(
          onPressed: _openDraft,
          child: Text('افتحها', style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.accentInk)),
        ),
        IconButton(
          tooltip: 'إخفاء',
          onPressed: () async {
            await AiPlanDraft.clear();
            _loadDraft();
          },
          icon: Icon(Icons.close, size: 18, color: pal.ink3),
        ),
      ]),
    );
  }

  void _snack(String msg, {SfToastType type = SfToastType.info}) {
    if (mounted) SfToast.show(context, msg, type: type);
  }

  // ═════════════════════════════════════════════════════════════════════

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Scaffold(
      body: FutureBuilder<List<PlanCountry>>(
        future: _future,
        builder: (context, snap) {
          final all = snap.data ?? const <PlanCountry>[];
          final activeCount = all.where((c) => c.isActive).length;
          return RefreshIndicator(
            onRefresh: _reload,
            child: ListView(
              padding: EdgeInsets.zero,
              children: [
                SfPageHero(
                  image: '${kSiteImg}%D9%84%D9%88%D8%B3%D9%8A%D8%B1%D9%86%20%28Lucerne%29.jpg',
                  eyebrow: all.isEmpty
                      ? 'خطتي / ٦ خطوات'
                      : 'خطتي / ${_ar(all.length)} وجهة · ${_ar(activeCount)} متاحة',
                  title: 'تذكرة سفرك تبدأ هنا',
                  subtitle: 'جاوب على بضع أسئلة، ونجهّز لك بطاقة صعود لأفضل الوجهات اللي تناسبك.',
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 120),
                  child: Builder(builder: (_) {
                    if (snap.connectionState == ConnectionState.waiting && all.isEmpty) {
                      return const SfMessage('نجهّز الوجهات…', loading: true);
                    }
                    if (snap.hasError && all.isEmpty) {
                      return Column(children: [
                        const SfMessage('تعذر تحميل الوجهات، تأكد من الاتصال'),
                        const SizedBox(height: 12),
                        SfPrimaryButton(label: 'حاول مرة ثانية', onPressed: _reload),
                      ]);
                    }
                    final draft = _draft;
                    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      if (draft != null) _draftBar(pal, draft),
                      _mode == _Mode.wizard ? _wizard(pal, all) : _results(pal, all),
                    ]);
                  }),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  // ── المعالج ─────────────────────────────────────────────────────────
  Widget _wizard(AppPalette pal, List<PlanCountry> all) {
    final meta = _stepsMeta[_step - 1];
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: pal.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: pal.line),
        boxShadow: [BoxShadow(color: pal.shadow, blurRadius: 24, offset: const Offset(0, 10))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'STEP ${_step.toString().padLeft(2, '0')}/06 · ${meta[1]}',
            style: AppText.mono(size: 12, weight: FontWeight.w600, color: AppColors.accent),
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: LinearProgressIndicator(
              value: _step / 6,
              minHeight: 5,
              backgroundColor: pal.soft,
              valueColor: const AlwaysStoppedAnimation(AppColors.accent),
            ),
          ),
          const SizedBox(height: 18),
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 220),
            child: KeyedSubtree(key: ValueKey(_step), child: _stepBody(pal)),
          ),
          const SizedBox(height: 18),
          _ticketStub(pal),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _step == 1 ? null : () => setState(() => _step--),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: pal.brand,
                    side: BorderSide(color: pal.line),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  child: Text('السابق', style: AppText.button(pal.brand)),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 2,
                child: SfPrimaryButton(
                  label: _step == 6 ? 'عرض النتائج' : 'التالي',
                  onPressed: !_nextEnabled
                      ? null
                      : () {
                          if (_step == 6) {
                            _showResults(all);
                          } else {
                            setState(() => _step++);
                          }
                        },
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          TextButton(
            onPressed: () => _showResults(all, skipAll: true),
            child: Text('تخطَّ وتصفّح كل الدول ←', style: AppText.sans(size: 13, weight: FontWeight.w600, color: pal.ink3)),
          ),
        ],
      ),
    );
  }

  Widget _q(AppPalette pal, String title, [String? hint]) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: AppText.h2(pal.ink)),
          if (hint != null) ...[
            const SizedBox(height: 4),
            Text(hint, style: AppText.small(pal.ink3)),
          ],
        ]),
      );

  Widget _stepBody(AppPalette pal) {
    switch (_step) {
      case 1:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'وش نوع رحلتك؟'),
          Row(children: [
            for (final t in _tripTypes)
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: _choice(
                    pal,
                    selected: _tripType == t[0],
                    onTap: () => setState(() {
                      _tripType = t[0];
                      // كل نوع له أقل ميزانية وأقل عدد مسافرين (شهر العسل شخصين)
                      if (_budget < _minBudget) _budget = _minBudget;
                      final minP = _typeMinPeople[_tripType] ?? 1;
                      if (_tripType == 'honeymoon') {
                        _people = 2;
                      } else if (_people < minP) {
                        _people = minP;
                      }
                    }),
                    child: Column(children: [
                      SfIcon(t[0], size: 38),
                      const SizedBox(height: 8),
                      Text(t[1], style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
                      Text(t[2], style: AppText.mono(size: 10, color: pal.ink3)),
                    ]),
                  ),
                ),
              ),
          ]),
        ]);

      case 2:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'كم ميزانية سفرتك؟', 'ميزانية الرحلة كاملة لكل المسافرين، بدون تذاكر الطيران'),
          Center(
            child: Text.rich(TextSpan(children: [
              TextSpan(
                  text: sfMoney(context, '${_fmt(_budget)} ⃁').split(' ').first,
                  style: AppText.mono(size: 34, weight: FontWeight.w700, color: pal.brand)),
              TextSpan(text: '  ${sfMoney(context, '${_fmt(_budget)} ⃁').split(' ').last}', style: AppText.sans(size: 18, weight: FontWeight.w600, color: pal.ink3)),
            ])),
          ),
          SliderTheme(
            data: SliderTheme.of(context).copyWith(
              activeTrackColor: AppColors.accent,
              inactiveTrackColor: pal.soft,
              thumbColor: AppColors.accent,
              overlayColor: AppColors.accent.withValues(alpha: 0.15),
            ),
            child: Slider(
              min: _minBudget.toDouble(),
              max: _maxBudget.toDouble(),
              divisions: (_maxBudget - _minBudget) ~/ 500,
              value: _budget.toDouble().clamp(_minBudget.toDouble(), _maxBudget.toDouble()),
              onChanged: (v) => setState(() => _budget = (v / 500).round() * 500),
            ),
          ),
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text(_ar(_fmt(_minBudget)), style: AppText.mono(size: 12, color: pal.ink3)),
            Text('${_ar(_fmt(_maxBudget))}+', style: AppText.mono(size: 12, color: pal.ink3)),
          ]),
        ]);

      case 3:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'كم عدد المسافرين، وكم مدة الإقامة؟', 'حدد العدد والمدة بالأيام'),
          _counter(pal, 'عدد المسافرين', 'PAX', _people,
              dec: _people > (_typeMinPeople[_tripType] ?? 1) ? () => setState(() => _people--) : null,
              inc: _tripType != 'honeymoon' && _people < 20 ? () => setState(() => _people++) : null,
              min: _typeMinPeople[_tripType] ?? 1,
              max: _tripType == 'honeymoon' ? 2 : 20,
              unit: 'مسافر',
              onTyped: _tripType == 'honeymoon' ? null : (n) => setState(() => _people = n)),
          const SizedBox(height: 10),
          _counter(pal, 'مدة الإقامة', 'NIGHTS', _duration,
              dec: _duration > 1 ? () => setState(() => _duration--) : null,
              inc: _duration < 30 ? () => setState(() => _duration++) : null,
              min: 1,
              max: 30,
              unit: 'يوم',
              onTyped: (n) => setState(() => _duration = n)),
        ]);

      case 4:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'كم نجمة تبغاها للفندق؟', 'اختياري — تقدر تتخطى هالخطوة'),
          for (final h in _hotels)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: _choice(
                pal,
                selected: _hotelStars == h[0],
                onTap: () => setState(() => _hotelStars = _hotelStars == h[0] ? null : h[0] as int),
                child: Row(children: [
                  Text(h[1] as String, style: const TextStyle(fontSize: 16, color: AppColors.accent)),
                  const SizedBox(width: 12),
                  Text(h[2] as String, style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.ink)),
                  const Spacer(),
                  Text(sfMoney(context, h[3] as String), style: AppText.small(pal.ink3)),
                ]),
              ),
            ),
        ]);

      case 5:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'وين تحب تكون وجهتك؟', 'اختر قارة، أو خله يفاجئك باختيار عشوائي'),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final e in _continentNames.entries)
                _chip(pal, e.value, _continent == e.key,
                    () => setState(() => _continent = _continent == e.key ? null : e.key)),
            ],
          ),
          const SizedBox(height: 14),
          _choice(
            pal,
            selected: _isRandom,
            onTap: () => setState(() => _isRandom = !_isRandom),
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              const SfIcon('random', size: 28),
              const SizedBox(width: 8),
              Flexible(
                child: Text('فاجئني — اختيار عشوائي حسب ميزانيتي',
                    style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
              ),
            ]),
          ),
        ]);

      default:
        final allOn = _activities.every((a) => _acts.contains(a[0]));
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'وش الفعاليات اللي تفضلها؟', 'اختر وحدة على الأقل — تقدر تختار أكثر'),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: _activities.length + 1,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
              mainAxisExtent: 74,
            ),
            itemBuilder: (_, i) {
              if (i == _activities.length) {
                return _choice(
                  pal,
                  selected: allOn,
                  onTap: () => setState(() {
                    if (allOn) {
                      _acts.clear();
                    } else {
                      _acts.addAll(_activities.map((a) => a[0]));
                    }
                  }),
                  child: Row(children: [
                    const SfIcon('all'),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text('جميع ما سبق',
                          style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
                    ),
                  ]),
                );
              }
              final a = _activities[i];
              return _choice(
                pal,
                selected: _acts.contains(a[0]),
                onTap: () => setState(() => _acts.contains(a[0]) ? _acts.remove(a[0]) : _acts.add(a[0])),
                child: Row(children: [
                  SfIcon(a[0]),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(a[1], style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
                        Text(a[2], maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.small(pal.ink3)),
                      ],
                    ),
                  ),
                ]),
              );
            },
          ),
        ]);
    }
  }

  Widget _choice(AppPalette pal, {required bool selected, required VoidCallback onTap, required Widget child}) {
    return Material(
      color: selected ? pal.tint : pal.surface2,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: selected ? AppColors.accent : pal.line, width: selected ? 1.6 : 1),
          ),
          child: child,
        ),
      ),
    );
  }

  Widget _chip(AppPalette pal, String label, bool selected, VoidCallback onTap) {
    return InkWell(
      borderRadius: BorderRadius.circular(99),
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: selected ? AppColors.accent : pal.surface2,
          borderRadius: BorderRadius.circular(99),
          border: Border.all(color: selected ? AppColors.accent : pal.line),
        ),
        child: Text(label,
            style: AppText.sans(size: 13, weight: FontWeight.w700, color: selected ? Colors.white : pal.ink2)),
      ),
    );
  }

  Widget _counter(AppPalette pal, String label, String code, int value,
      {VoidCallback? dec,
      VoidCallback? inc,
      required int min,
      required int max,
      required String unit,
      ValueChanged<int>? onTyped}) {
    Widget btn(IconData icon, VoidCallback? onTap) => IconButton.filledTonal(
          onPressed: onTap,
          icon: Icon(icon, size: 18),
          style: IconButton.styleFrom(backgroundColor: pal.tint, foregroundColor: pal.brand),
        );
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: pal.surface2,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: pal.line),
      ),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(label, style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
            Text(code, style: AppText.mono(size: 10, color: pal.ink3)),
          ]),
        ),
        btn(Icons.remove, dec),
        const SizedBox(width: 6),
        _CounterField(value: value, min: min, max: max, unit: unit, label: label, onTyped: onTyped),
        const SizedBox(width: 6),
        btn(Icons.add, inc),
      ]),
    );
  }

  /// كعب التذكرة — ملخص اختياراتك (renderTicketStub)
  Widget _ticketStub(AppPalette pal) {
    final fields = [
      ['BUDGET', sfMoney(context, '${_fmt(_budget)} ⃁')],
      ['CLASS', _tripLabel(_tripType)],
      ['PAX', _ar(_people)],
      ['NIGHTS', _ar(_duration)],
      ['HOTEL', _hotelStars == null ? '—' : '${_ar(_hotelStars!)}★'],
      ['TO', _isRandom ? '🎲' : (_continentNames[_continent] ?? 'العالم')],
    ];
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: pal.soft,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: pal.line),
      ),
      child: Wrap(
        spacing: 14,
        runSpacing: 8,
        children: [
          for (final f in fields)
            Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text(f[0], style: AppText.mono(size: 9, color: pal.ink3)),
              Text(f[1], style: AppText.sans(size: 13, weight: FontWeight.w700, color: pal.ink)),
            ]),
        ],
      ),
    );
  }

  // ── النتائج ─────────────────────────────────────────────────────────
  Widget _results(AppPalette pal, List<PlanCountry> all) {
    String title;
    String subtitle;
    List<PlanCountry> list;
    final skip = _mode == _Mode.all;

    if (_mode == _Mode.random) {
      title = 'وجهتك العشوائية';
      final cl = _continent != null ? ' من ${_continentNames[_continent]}' : '';
      subtitle = 'اخترنا لك دولة عشوائية$cl — اضغط «جرّب وجهة ثانية» لو تبي غيرها';
      list = _randomPick == null ? [] : [_randomPick!];
    } else if (skip) {
      title = 'كل دول العالم';
      subtitle = 'بدون أي تصفية — ${_ar(all.length)} وجهة، المتاحة أول';
      list = [...all]
        ..sort((a, b) {
          if (a.isActive != b.isActive) return a.isActive ? -1 : 1;
          return a.nameAr.compareTo(b.nameAr);
        });
      if (_filterContinent != null) list = list.where((c) => c.continent == _filterContinent).toList();
    } else {
      final pool = _eligible(all).where((c) => _cost(c) <= _budget).toList();
      title = _continent != null ? 'أفضل وجهات ${_continentNames[_continent]} لك' : 'أفضل وجهات العالم لك';
      subtitle = 'وجهات تكفيها ميزانيتك، مرتبة من الأقرب لاختياراتك — ${_ar(pool.length)} وجهة';
      list = _ranked ?? (pool..sort((a, b) => _match(b).compareTo(_match(a))));
    }

    // اختيارات أكبر من الميزانية: لا نتائج، رسالة لطيفة
    if (!skip && _eligible(all).every((c) => _cost(c) > _budget)) {
      final costs = _eligible(all).map(_cost).toList();
      final need = costs.isEmpty ? 0 : ((costs.reduce(min) / 500).ceil() * 500);
      final hotel = _hotelStars == null ? '' : ' في فندق ${_ar(_hotelStars!)} نجوم';
      final ppl = '${_ar(_people)} ${_people == 1 ? 'مسافر' : 'مسافرين'}';
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: pal.surface,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: pal.line),
          ),
          child: Column(children: [
            const Text('🌴', style: TextStyle(fontSize: 42)),
            const SizedBox(height: 8),
            Text('في الجنة إن شاء الله 😄', textAlign: TextAlign.center, style: AppText.h2(pal.brand)),
            const SizedBox(height: 8),
            Text(
              sfMoney(context, 'ميزانيتك (${_fmt(_budget)} ريال) ما تكفي ${_ar(_duration)} ${_days(_duration)}$hotel لـ$ppl.'),
              textAlign: TextAlign.center,
              style: AppText.body(pal.ink2),
            ),
            if (need > 0) ...[
              const SizedBox(height: 6),
              Text(
                sfMoney(context, 'أقل ميزانية تقريبية لهالخيارات: ${_fmt(need)} ريال. جرّب تقلل الأيام أو نجوم الفندق، أو تزود الميزانية.'),
                textAlign: TextAlign.center,
                style: AppText.small(pal.ink3),
              ),
            ],
          ]),
        ),
        const SizedBox(height: 14),
        SfPrimaryButton(
          label: 'عدّل خطتي',
          onPressed: () => setState(() {
            _mode = _Mode.wizard;
            _step = 2;
          }),
        ),
      ]);
    }

    if (_mode != _Mode.random && _query.isNotEmpty) {
      final q = normalizeArabic(_query.toLowerCase());
      list = list
          .where((c) => normalizeArabic(c.nameAr.toLowerCase()).contains(q) || c.nameEn.toLowerCase().contains(q))
          .toList();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(title, style: AppText.h2(pal.ink)),
        const SizedBox(height: 4),
        Text(subtitle, style: AppText.small(pal.ink3)),
        const SizedBox(height: 14),
        Row(children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: _restart,
              icon: const Icon(Icons.refresh, size: 18),
              label: const Text('ابدأ من جديد'),
              style: OutlinedButton.styleFrom(
                foregroundColor: pal.brand,
                side: BorderSide(color: pal.line),
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
            ),
          ),
          if (_mode == _Mode.random) ...[
            const SizedBox(width: 10),
            Expanded(
              child: SfPrimaryButton(
                label: '🎲 جرّب وجهة ثانية',
                onPressed: () => setState(() => _randomPick = _pickRandom(all)),
              ),
            ),
          ],
        ]),
        if (_mode != _Mode.random) ...[
          const SizedBox(height: 12),
          TextField(
            onChanged: (v) => setState(() => _query = v.trim()),
            decoration: InputDecoration(
              hintText: 'ابحث عن دولة…',
              prefixIcon: const Icon(Icons.search),
              filled: true,
              fillColor: pal.surface,
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: pal.line)),
              enabledBorder:
                  OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: pal.line)),
            ),
          ),
        ],
        if (skip) ...[
          const SizedBox(height: 10),
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                _chip(pal, 'الكل', _filterContinent == null, () => setState(() => _filterContinent = null)),
                for (final e in _continentNames.entries) ...[
                  const SizedBox(width: 6),
                  _chip(pal, e.value, _filterContinent == e.key, () => setState(() => _filterContinent = e.key)),
                ],
              ],
            ),
          ),
        ],
        const SizedBox(height: 16),
        if (list.isEmpty)
          SfMessage(_query.isNotEmpty
              ? 'ما لقينا دولة تطابق بحثك 🔍 — جرّب اسم ثاني.'
              : 'ما فيه وجهات متاحة حالياً بهذي الخيارات')
        else
          for (var i = 0; i < list.length; i++)
            _PassCard(
              country: list[i],
              index: i,
              skipMode: skip,
              featured: !skip && i == 0,
              tag: skip
                  ? null
                  : _mode == _Mode.random
                      ? 'اختيارك العشوائي 🎲'
                      : (i == 0 ? 'الأنسب لرحلتك ⭐' : null),
              score: skip ? null : _match(list[i]),
              classLabel: _tripLabel(_tripType),
              budget: _budget,
              duration: _duration,
              people: _people,
              cost: _cost(list[i]),
              onOpen: () => _openCountry(list[i]),
              onSave: skip ? null : () => _savePlan(list[i]),
              onAi: () => skip ? _askMini(list[i]) : _aiPlan(list[i]),
            ),
      ],
    );
  }
}

// ── تنبيه السفر: سببه ورابط وزارة الخارجية (نفس الموقع) ─────────────────
void _openMofa() => launchUrl(Uri.parse('https://www.mofa.gov.sa'), mode: LaunchMode.externalApplication);

Future<void> _showAdvisory(BuildContext context, String name) => showDialog<void>(
      context: context,
      builder: (ctx) {
        final pal = AppPalette.of(ctx);
        final body = AppText.sans(size: 15, color: pal.ink2);
        return Directionality(
          textDirection: TextDirection.rtl,
          child: AlertDialog(
            backgroundColor: pal.surface,
            title: Text('⚠️ قبل ما تسافر إلى $name',
                style: AppText.sans(size: 19, weight: FontWeight.w600, color: pal.brand)),
            content: SingleChildScrollView(
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(
                    'وضعها الأمني أو السياسي حساس. ممكن يكون السفر لها ممنوع أو يحتاج إذن، والتعليمات تتغير، فتأكد من وزارة الخارجية قبل ما تحجز أي شي.',
                    style: body),
                const SizedBox(height: 10),
                Text('وجودها في سفرة عشان تتعرف عليها وعلى أكلها، مو توصية بالسفر لها.', style: body),
              ]),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: Text('فهمت', style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.brand)),
              ),
              TextButton(
                onPressed: _openMofa,
                child: Text('موقع وزارة الخارجية',
                    style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.accentInk)),
              ),
            ],
          ),
        );
      },
    );

// ── الكرت المصغر: نفس أسئلة المعالج (بدون سؤال الوجهة) لدولة وحدة ────────
class _MiniAnswers {
  String? tripType;
  int budget = 3000;
  int people = 1;
  int duration = 5;
  int? hotelStars;
  final Set<String> acts = {};

  int get minBudget => _typeMinBudget[tripType] ?? 3000;
  int cost(PlanCountry c) => _tripCost(c, people: people, duration: duration, stars: hotelStars);
}

class _MiniPlanSheet extends StatefulWidget {
  final _TripPlannerScreenState host; // نستخدم نفس أزرار وعدادات المعالج
  final PlanCountry country;
  final _MiniAnswers answers;

  const _MiniPlanSheet({required this.host, required this.country, required this.answers});

  @override
  State<_MiniPlanSheet> createState() => _MiniPlanSheetState();
}

class _MiniPlanSheetState extends State<_MiniPlanSheet> {
  static const _steps = 5;
  int _step = 1;

  _MiniAnswers get _a => widget.answers;

  // الفعاليات الموجودة في هذي الدولة بس
  late final List<List<String>> _acts = [
    for (final x in _activities)
      if (widget.country.strength.isEmpty
          ? widget.country.activities.contains(x[0])
          : (widget.country.strength[x[0]] ?? 0) > 0)
        x
  ];

  @override
  void initState() {
    super.initState();
    final ids = _acts.map((x) => x[0]).toSet();
    _a.acts.retainAll(ids);
    if (ids.length == 1) _a.acts.addAll(ids);
  }

  Widget _q(AppPalette pal, String title, [String? hint]) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: AppText.sans(size: 20, weight: FontWeight.w600, color: pal.ink)),
          if (hint != null) Text(hint, style: AppText.small(pal.ink3)),
        ]),
      );

  // صفوف من خانتين بنفس الارتفاع
  Widget _pairs(List<Widget> items) => Column(children: [
        for (var i = 0; i < items.length; i += 2)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: IntrinsicHeight(
              child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Expanded(child: items[i]),
                const SizedBox(width: 8),
                Expanded(child: i + 1 < items.length ? items[i + 1] : const SizedBox()),
              ]),
            ),
          ),
      ]);

  Widget _body(AppPalette pal) {
    final h = widget.host;
    switch (_step) {
      case 1:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'وش نوع رحلتك؟'),
          Row(children: [
            for (final t in _tripTypes)
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: h._choice(
                    pal,
                    selected: _a.tripType == t[0],
                    onTap: () => setState(() {
                      _a.tripType = t[0];
                      _a.budget = max(_a.minBudget, _a.budget);
                      _a.people = t[0] == 'honeymoon' ? 2 : max(_typeMinPeople[t[0]] ?? 1, _a.people);
                    }),
                    child: Column(children: [
                      SfIcon(t[0], size: 36),
                      const SizedBox(height: 8),
                      Text(t[1], style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
                    ]),
                  ),
                ),
              ),
          ]),
        ]);

      case 2:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'كم ميزانية سفرتك؟', 'للرحلة كاملة ولكل المسافرين، بدون تذاكر الطيران'),
          Text(sfMoney(context, '${_fmt(_a.budget)} ريال'),
              textAlign: TextAlign.center, style: AppText.sans(size: 32, weight: FontWeight.w700, color: pal.brand)),
          SliderTheme(
            data: SliderTheme.of(context).copyWith(
              activeTrackColor: AppColors.accent,
              inactiveTrackColor: pal.soft,
              thumbColor: AppColors.accent,
              overlayColor: AppColors.accent.withValues(alpha: 0.15),
            ),
            child: Slider(
              min: _a.minBudget.toDouble(),
              max: _maxBudget.toDouble(),
              divisions: (_maxBudget - _a.minBudget) ~/ 500,
              value: _a.budget.toDouble().clamp(_a.minBudget.toDouble(), _maxBudget.toDouble()),
              onChanged: (v) => setState(() => _a.budget = (v / 500).round() * 500),
            ),
          ),
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text(_ar(_fmt(_a.minBudget)), style: AppText.mono(size: 12, color: pal.ink3)),
            Text('${_ar(_fmt(_maxBudget))}+', style: AppText.mono(size: 12, color: pal.ink3)),
          ]),
        ]);

      case 3:
        final honeymoon = _a.tripType == 'honeymoon';
        final minP = _typeMinPeople[_a.tripType] ?? 1;
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'كم مسافر، وكم يوم؟'),
          h._counter(pal, 'عدد المسافرين', 'PAX', _a.people,
              dec: _a.people > minP ? () => setState(() => _a.people--) : null,
              inc: !honeymoon && _a.people < 20 ? () => setState(() => _a.people++) : null,
              min: minP,
              max: honeymoon ? 2 : 20,
              unit: 'مسافر',
              onTyped: honeymoon ? null : (n) => setState(() => _a.people = n)),
          const SizedBox(height: 10),
          h._counter(pal, 'مدة الإقامة', 'NIGHTS', _a.duration,
              dec: _a.duration > 1 ? () => setState(() => _a.duration--) : null,
              inc: _a.duration < 30 ? () => setState(() => _a.duration++) : null,
              min: 1,
              max: 30,
              unit: 'يوم',
              onTyped: (n) => setState(() => _a.duration = n)),
        ]);

      case 4:
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'كم نجمة تبغاها للفندق؟', 'اختياري، تقدر تتخطاه'),
          _pairs([
            for (final x in _hotels)
              h._choice(
                pal,
                selected: _a.hotelStars == x[0],
                onTap: () => setState(() => _a.hotelStars = _a.hotelStars == x[0] ? null : x[0] as int),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(x[1] as String, style: const TextStyle(fontSize: 15, color: AppColors.accent)),
                  Text(x[2] as String, style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.ink)),
                  Text(sfMoney(context, x[3] as String), style: AppText.small(pal.ink3)),
                ]),
              ),
          ]),
        ]);

      default:
        final allOn = _acts.every((x) => _a.acts.contains(x[0]));
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          _q(pal, 'وش تحب تسوي في ${widget.country.nameAr}؟', 'هذي الفعاليات الموجودة فيها، اختر وحدة على الأقل'),
          _pairs([
            for (final x in _acts)
              h._choice(
                pal,
                selected: _a.acts.contains(x[0]),
                onTap: () => setState(() => _a.acts.contains(x[0]) ? _a.acts.remove(x[0]) : _a.acts.add(x[0])),
                child: Row(children: [
                  SfIcon(x[0], size: 28),
                  const SizedBox(width: 10),
                  Expanded(child: Text(x[1], style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink))),
                ]),
              ),
            if (_acts.length > 1)
              h._choice(
                pal,
                selected: allOn,
                onTap: () => setState(() => allOn ? _a.acts.clear() : _a.acts.addAll(_acts.map((x) => x[0]))),
                child: Row(children: [
                  const SfIcon('all', size: 28),
                  const SizedBox(width: 10),
                  Expanded(
                      child: Text('جميع ما سبق', style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink))),
                ]),
              ),
          ]),
        ]);
    }
  }

  // الميزانية تكفي هذي الدولة؟ (من سؤال المسافرين والأيام وطالع)
  Widget _note(AppPalette pal, int cost) {
    final short = cost > _a.budget;
    final need = (cost / 500).ceil() * 500;
    final text = !short
        ? 'التكلفة التقريبية ${_fmt(cost)} ريال، وميزانيتك تكفي'
        : need <= _maxBudget
            ? 'تحتاج تقريباً ${_fmt(cost)} ريال، وميزانيتك ${_fmt(_a.budget)} ريال'
            : 'تحتاج تقريباً ${_fmt(cost)} ريال. قلل الأيام أو المسافرين';
    return Container(
      margin: const EdgeInsets.fromLTRB(18, 0, 18, 12),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: short ? const Color(0x29F28500) : const Color(0x242E9E5B),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text(sfMoney(context, text), style: AppText.sans(size: 13, color: pal.ink)),
        if (short && need <= _maxBudget) ...[
          const SizedBox(height: 8),
          OutlinedButton(
            onPressed: () => setState(() => _a.budget = need),
            style: OutlinedButton.styleFrom(
              foregroundColor: pal.ink,
              side: const BorderSide(color: AppColors.accent, width: 1.5),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            child: Text(sfMoney(context, 'ارفعها إلى ${_fmt(need)} ريال'),
                style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
          ),
        ],
      ]),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final c = widget.country;
    final cost = _a.cost(c);
    final last = _step == _steps;
    final ok = _step == 1 ? _a.tripType != null : !last || (_a.acts.isNotEmpty && cost <= _a.budget);
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: ClipRRect(
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
        child: Material(
          color: pal.surface,
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(
              height: 100,
              child: Stack(fit: StackFit.expand, children: [
                SfPhoto(url: sfThumb(c.img, 600)),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.bottomCenter,
                      end: Alignment.topCenter,
                      colors: [Color(0xE0110A22), Color(0x26110A22)],
                    ),
                  ),
                ),
                PositionedDirectional(
                  bottom: 10,
                  start: 18,
                  end: 70,
                  child: Text(c.nameAr, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.h2(Colors.white)),
                ),
                PositionedDirectional(
                  top: 8,
                  end: 8,
                  child: IconButton(
                    tooltip: 'إغلاق',
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(Icons.close, color: Colors.white, size: 20),
                    style: IconButton.styleFrom(
                      backgroundColor: const Color(0x99110A22),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 14, 18, 0),
              child: Row(children: [
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(99),
                    child: LinearProgressIndicator(
                      value: _step / _steps,
                      minHeight: 5,
                      backgroundColor: pal.soft,
                      valueColor: const AlwaysStoppedAnimation(AppColors.accent),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Text('$_step/$_steps',
                    textDirection: TextDirection.ltr,
                    style: AppText.mono(size: 12, weight: FontWeight.w600, color: pal.accentInk)),
              ]),
            ),
            Flexible(
              child: SingleChildScrollView(
                key: ValueKey(_step),
                padding: const EdgeInsets.fromLTRB(18, 14, 18, 12),
                child: ConstrainedBox(constraints: const BoxConstraints(minHeight: 190), child: _body(pal)),
              ),
            ),
            // التنبيه بأول سؤال وآخر سؤال (قبل «جهّز خطتي»)
            if (c.advisory && (_step == 1 || last))
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 0, 18, 10),
                child: Material(
                  color: const Color(0xFFFFF1EC),
                  borderRadius: BorderRadius.circular(12),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: _openMofa,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      child: Text('⚠️ وضع ${c.nameAr} حساس، تأكد من تعليمات السفر قبل ما تحجز. موقع وزارة الخارجية ←',
                          style: AppText.sans(size: 13, weight: FontWeight.w600, color: const Color(0xFF8F2E08))),
                    ),
                  ),
                ),
              ),
            if (_step >= 3) _note(pal, cost),
            Divider(height: 1, color: pal.line),
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(18, 12, 18, 14),
                child: Row(children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _step == 1 ? null : () => setState(() => _step--),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: pal.brand,
                        side: BorderSide(color: pal.line),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      child: Text('السابق', style: AppText.button(pal.brand)),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    flex: 2,
                    child: SfPrimaryButton(
                      label: last ? 'جهّز خطتي ✨' : 'التالي',
                      onPressed: !ok ? null : () => last ? Navigator.pop(context, true) : setState(() => _step++),
                    ),
                  ),
                ]),
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

// ── رقم العداد: ينكتب مباشرة (عربي أو إنجليزي)، ولو برا الحدود يرجع لأقرب رقم مسموح
class _CounterField extends StatefulWidget {
  final int value;
  final int min;
  final int max;
  final String unit;
  final String label;
  final ValueChanged<int>? onTyped; // null = الرقم ثابت (شهر العسل)

  const _CounterField({
    required this.value,
    required this.min,
    required this.max,
    required this.unit,
    required this.label,
    required this.onTyped,
  });

  @override
  State<_CounterField> createState() => _CounterFieldState();
}

class _CounterFieldState extends State<_CounterField> {
  late final TextEditingController _ctrl = TextEditingController(text: _ar(widget.value));
  final FocusNode _focus = FocusNode();

  int? get _typed => int.tryParse(
      _ctrl.text.split('').map((c) => '٠١٢٣٤٥٦٧٨٩'.contains(c) ? '${'٠١٢٣٤٥٦٧٨٩'.indexOf(c)}' : c).join());

  @override
  void initState() {
    super.initState();
    _focus.addListener(() {
      if (_focus.hasFocus) {
        _ctrl.selection = TextSelection(baseOffset: 0, extentOffset: _ctrl.text.length);
      } else {
        _commit();
      }
    });
  }

  @override
  void didUpdateWidget(_CounterField old) {
    super.didUpdateWidget(old);
    if (widget.value != _typed && (!_focus.hasFocus || widget.value != old.value)) {
      _ctrl.text = _ar(widget.value);
    }
  }

  @override
  void dispose() {
    _focus.dispose();
    _ctrl.dispose();
    super.dispose();
  }

  void _commit() {
    if (!mounted) return;
    final n = _typed;
    final v = n == null ? widget.value : n.clamp(widget.min, widget.max);
    _ctrl.text = _ar(v);
    if (n != null && n > widget.max) SfToast.show(context, 'أقصى شي ${_ar(widget.max)} ${widget.unit}');
    if (n != null && n < widget.min) SfToast.show(context, 'أقل شي ${_ar(widget.min)} ${widget.unit}');
    if (v != widget.value) widget.onTyped?.call(v);
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final fixed = widget.onTyped == null;
    UnderlineInputBorder line(Color c, double w) => UnderlineInputBorder(borderSide: BorderSide(color: c, width: w));
    return SizedBox(
      width: 58,
      child: Semantics(
        label: widget.label,
        child: TextField(
          controller: _ctrl,
          focusNode: _focus,
          readOnly: fixed,
          canRequestFocus: !fixed,
          textAlign: TextAlign.center,
          keyboardType: TextInputType.number,
          textInputAction: TextInputAction.done,
          inputFormatters: [
            FilteringTextInputFormatter.allow(RegExp('[0-9٠-٩]')),
            LengthLimitingTextInputFormatter(3),
          ],
          style: AppText.mono(size: 22, weight: FontWeight.w700, color: pal.brand),
          decoration: InputDecoration(
            isDense: true,
            filled: false,
            contentPadding: const EdgeInsets.only(top: 4, bottom: 4),
            enabledBorder: line(fixed ? Colors.transparent : pal.ink3, 1.5),
            focusedBorder: line(AppColors.accent, 2),
          ),
          onChanged: (_) {
            final n = _typed;
            if (n != null && n >= widget.min && n <= widget.max) widget.onTyped?.call(n);
          },
          onTapOutside: (_) => _focus.unfocus(),
        ),
      ),
    );
  }
}

// ── بطاقة الصعود (cardTemplate) ───────────────────────────────────────
class _PassCard extends StatelessWidget {
  final PlanCountry country;
  final int index;
  final bool skipMode;
  final bool featured;
  final String? tag;
  final int? score;
  final String classLabel;
  final int budget;
  final int duration;
  final int people;
  final int cost;
  final VoidCallback onOpen;
  final VoidCallback? onSave;
  final VoidCallback? onAi;

  const _PassCard({
    required this.country,
    required this.index,
    required this.skipMode,
    required this.featured,
    required this.tag,
    required this.score,
    required this.classLabel,
    required this.budget,
    required this.duration,
    required this.people,
    required this.cost,
    required this.onOpen,
    required this.onSave,
    this.onAi,
  });

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final c = country;
    final seat = '${_ar(index + 1).padLeft(2, '٠')}A';

    final fields = skipMode
        ? [
            ['DURATION', '${_ar(c.durationMin)}–${_ar(c.durationMax)} يوم'],
            ['BUDGET', sfMoney(context, '${_fmt(c.dailyCost * c.durationMin)}–${_fmt(c.dailyCost * c.durationMax)} ⃁')],
            ['BOARDING', c.bestTime],
          ]
        : [
            ['MATCH', '${score ?? 0}%'],
            ['CLASS', classLabel],
            ['BOARDING', c.bestTime],
          ];

    Widget? note;
    if (!skipMode) {
      final left = budget - cost;
      final ok = left >= 0;
      final text = ok
          ? 'التكلفة التقريبية ${_fmt(cost)} ريال لـ${_ar(people)} ${people == 1 ? 'مسافر' : 'مسافرين'} و${_ar(duration)} ${_days(duration)} (بدون الطيران)${left >= 500 ? '، ويبقى لك ${_fmt(left)} ريال' : ''}.'
          : 'التكلفة التقريبية ${_fmt(cost)} ريال، أكثر من ميزانيتك.';
      note = Container(
        margin: const EdgeInsets.only(top: 12),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: ok ? const Color(0x1F2E9E5B) : const Color(0x1FF28500),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(ok ? '✅' : '⚠️'),
          const SizedBox(width: 8),
          Expanded(child: Text(sfMoney(context, text), style: AppText.small(pal.ink2))),
        ]),
      );
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: pal.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: featured ? AppColors.accent : pal.line, width: featured ? 1.6 : 1),
        boxShadow: [BoxShadow(color: pal.shadow, blurRadius: 18, offset: const Offset(0, 8))],
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onOpen,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              height: featured ? 190 : 150,
              child: Stack(fit: StackFit.expand, children: [
                SfPhoto(url: sfThumb(c.img, 600)),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.bottomCenter,
                      end: Alignment.topCenter,
                      colors: [Color(0xCC110A22), Color(0x00110A22)],
                    ),
                  ),
                ),
                PositionedDirectional(
                  top: 12,
                  start: 12,
                  // «متاح» = صفحة الدولة جاهزة. ما نعرضها مع التنبيه عشان ما تنفهم إن السفر لها متاح
                  child: c.isActive && c.advisory
                      ? Semantics(
                          button: true,
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () => _showAdvisory(context, c.nameAr),
                            child: Padding(
                              padding: const EdgeInsetsDirectional.only(end: 10, bottom: 12),
                              child: _badge('⚠️ راجع تنبيهات السفر', const Color(0xE6B23A0A)),
                            ),
                          ),
                        )
                      : _badge(c.isActive ? '✅ متاح' : '🚧 قريباً',
                          c.isActive ? const Color(0xE62E9E5B) : const Color(0xE6F28500)),
                ),
                if (tag != null)
                  PositionedDirectional(top: 12, end: 12, child: _badge(tag!, const Color(0xE632127A))),
                PositionedDirectional(
                  bottom: 12,
                  start: 14,
                  end: 14,
                  child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(c.nameAr, style: AppText.h2(Colors.white)),
                        Text(c.nameEn.toUpperCase(),
                            style: AppText.mono(size: 11, weight: FontWeight.w600, color: AppColors.eyebrowOnPhoto)),
                      ]),
                    ),
                    Text('SEAT $seat', style: AppText.mono(size: 11, weight: FontWeight.w600, color: Colors.white70)),
                  ]),
                ),
              ]),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Row(children: [
                  for (final f in fields)
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(f[0], style: AppText.mono(size: 9, color: pal.ink3)),
                        const SizedBox(height: 2),
                        Text(f[1],
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: AppText.sans(size: 13, weight: FontWeight.w700, color: pal.ink)),
                      ]),
                    ),
                ]),
                if (note != null) note,
                if (onAi != null && c.isActive) ...[
                  const SizedBox(height: 10),
                  SizedBox(
                    height: 46,
                    child: ElevatedButton(
                      onPressed: onAi,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: pal.brand,
                        foregroundColor: pal.surface,
                        elevation: 0,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: Text('✨ خطط لي بالذكاء الاصطناعي',
                          style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.surface)),
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                const _BurjLine(),
                const SizedBox(height: 12),
                Row(children: [
                  if (onSave != null && c.isActive)
                    TextButton.icon(
                      onPressed: onSave,
                      icon: const Icon(Icons.bookmark_add_outlined, size: 18),
                      label: const Text('احفظ الخطة'),
                      style: TextButton.styleFrom(foregroundColor: pal.brand),
                    ),
                  const Spacer(),
                  Text(c.isActive ? 'افتح ←' : 'قريباً',
                      style: AppText.sans(size: 14, weight: FontWeight.w700, color: c.isActive ? AppColors.accent : pal.ink3)),
                ]),
              ]),
            ),
          ],
        ),
      ),
    );
  }

  Widget _badge(String text, Color bg) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(99)),
        child: Text(text, style: AppText.sans(size: 12, weight: FontWeight.w700, color: Colors.white)),
      );
}


// ===== سطر شراكة Burj في كل تذكرة =====
class _BurjLine extends StatefulWidget {
  const _BurjLine();

  @override
  State<_BurjLine> createState() => _BurjLineState();
}

class _BurjLineState extends State<_BurjLine> {
  static const _code = 'SOFRAH10';
  bool _copied = false;

  Future<void> _copy() async {
    await Clipboard.setData(const ClipboardData(text: _code));
    if (!mounted) return;
    setState(() => _copied = true);
    Future.delayed(const Duration(seconds: 2), () {
      if (mounted) setState(() => _copied = false);
    });
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    const ok = Color(0xFF2E9E5B);
    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(12, 8, 8, 8),
      decoration: BoxDecoration(
        color: pal.brand.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: pal.line),
      ),
      child: Row(children: [
        Image.asset('assets/partners/burj.png', width: 28, height: 26),
        const SizedBox(width: 10),
        Expanded(
          child: InkWell(
            onTap: () => launchUrl(Uri.parse('https://useburj.com/get'), mode: LaunchMode.externalApplication),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('جهّز شريحتك قبل الرحلة ←', style: AppText.sans(size: 13, weight: FontWeight.w600, color: pal.ink)),
              Text(_code,
                  textDirection: TextDirection.ltr,
                  style: AppText.mono(size: 12, weight: FontWeight.w700, color: pal.brand, letterSpacing: 1)),
            ]),
          ),
        ),
        SizedBox(
          height: 36,
          child: OutlinedButton(
            onPressed: _copy,
            style: OutlinedButton.styleFrom(
              backgroundColor: pal.surface,
              side: BorderSide(color: _copied ? ok : pal.line, width: 1.5),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              padding: const EdgeInsets.symmetric(horizontal: 12),
            ),
            child: Text(_copied ? 'تم النسخ ✓' : 'نسخ',
                style: AppText.sans(size: 13, weight: FontWeight.w700, color: _copied ? ok : pal.brand)),
          ),
        ),
      ]),
    );
  }
}


// ===== موافقة المستخدم قبل ما نرسل أي شي لخدمة الذكاء الاصطناعي (تنسأل مرة وحدة) =====
class AiConsent {
  /// chat: المساعدين الثلاثة. لها موافقة لحالها لأن بياناتها غير بيانات الخطة
  static Future<bool> ensure(BuildContext context, {bool chat = false}) async {
    final key = chat ? 'ai_consent_chat_v1' : 'ai_consent_v1';
    final prefs = await SharedPreferences.getInstance();
    if (prefs.getBool(key) == true) return true;
    if (!context.mounted) return false;
    final ok = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: const Text('قبل ما نستخدم الذكاء الاصطناعي'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  chat
                      ? 'رسايلك للمساعد نرسلها إلى خدمة Google Gemini عشان تجهز الرد، ومعها اسمك عشان يناديك فيه.\n\n'
                          'ما نرسل لها إيميلك ولا رقم جوالك. لا تكتب معلومات خاصة في المحادثة.'
                      : 'عشان نجهز خطتك، نرسل اختياراتك (الدولة والميزانية والمدة وعدد المسافرين والأنشطة) '
                  'واللي تكتبه في التعديل إلى خدمة Google Gemini.\n\n'
                  'ما نرسل لها اسمك ولا إيميلك ولا رقم جوالك. لا تكتب معلومات خاصة في التعديل.',
                ),
                const SizedBox(height: 8),
                TextButton(
                  onPressed: () => launchUrl(
                    Uri.parse('https://www.sofraah.com/privacy'),
                    mode: LaunchMode.externalApplication,
                  ),
                  child: const Text('سياسة الخصوصية'),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: const Text('مو الحين'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: const Text('موافق'),
            ),
          ],
        ),
      ),
    );
    if (ok != true) return false;
    await prefs.setBool(key, true);
    return true;
  }
}

// ===== بلاغ عن رد أو خطة من الذكاء الاصطناعي: كله داخل التطبيق، ويوصل إيميل الدعم =====
Future<void> reportAi(BuildContext context, {required String source, required String content}) async {
  const reasons = [
    ('offensive', 'مسيء أو غير لائق'),
    ('wrong', 'معلومة غلط'),
    ('not_halal', 'فيه شي مو حلال'),
    ('other', 'شي ثاني'),
  ];
  final overlay = Overlay.of(context, rootOverlay: true);
  final note = TextEditingController();
  var reason = reasons.first.$1;
  final send = await showDialog<bool>(
    context: context,
    builder: (dialogContext) => Directionality(
      textDirection: TextDirection.rtl,
      child: StatefulBuilder(
        builder: (dialogContext, set) => AlertDialog(
          title: const Text('وش المشكلة؟'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final (key, label) in reasons)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    selected: reason == key,
                    leading: Icon(reason == key ? Icons.radio_button_checked : Icons.radio_button_off),
                    title: Text(label),
                    onTap: () => set(() => reason = key),
                  ),
                const SizedBox(height: 8),
                TextField(
                  controller: note,
                  maxLength: 500,
                  minLines: 2,
                  maxLines: 4,
                  decoration: const InputDecoration(labelText: 'تفاصيل (اختياري)', border: OutlineInputBorder()),
                ),
                const Text('يوصلنا المحتوى مع إيميل حسابك عشان نراجعه.'),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('إلغاء')),
            TextButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('أرسل البلاغ')),
          ],
        ),
      ),
    ),
  );
  if (send != true) return;
  var error = 'ما قدرنا نوصل للسيرفر، تأكد من اتصالك';
  try {
    final res = await http
        .post(Uri.parse('$_kAiApi/api/report'),
            headers: await UserSession.authHeaders(json: true),
            body: jsonEncode({'source': source, 'reason': reason, 'note': note.text.trim(), 'content': content}))
        .timeout(const Duration(seconds: 60));
    if (res.statusCode == 200) {
      SfToast.showOn(overlay, 'وصلنا بلاغك، بنراجعه. شكراً لك', type: SfToastType.success);
      return;
    }
    error = 'ما قدرنا نرسل البلاغ، حاول بعد شوي';
    final detail = jsonDecode(utf8.decode(res.bodyBytes))['detail'];
    if (detail is String && detail.isNotEmpty) error = detail;
  } catch (_) {}
  SfToast.showOn(overlay, error, type: SfToastType.error);
}

// ===== ✨ شاشة خطة الذكاء الاصطناعي =====
const _kAiApi = 'https://sofrh-1.onrender.com';

/// آخر خطة تولدت وما انحفظت: تبقى أسبوع في الجهاز (مثل الموقع)
class AiPlanDraft {
  static const _key = 'ai_plan_last';

  static Future<void> store(Map<String, dynamic> draft) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_key, jsonEncode({...draft, 'ts': DateTime.now().millisecondsSinceEpoch}));
  }

  static Future<void> clear() async => (await SharedPreferences.getInstance()).remove(_key);

  static Future<Map<String, dynamic>?> load() async {
    try {
      final raw = (await SharedPreferences.getInstance()).getString(_key);
      if (raw == null) return null;
      final d = Map<String, dynamic>.from(jsonDecode(raw) as Map);
      final age = DateTime.now().millisecondsSinceEpoch - (d['ts'] as int);
      final mine = d['email'] == (await UserSession.getUserEmail() ?? '');
      if (age > const Duration(days: 7).inMilliseconds) {
        await clear();
        return null;
      }
      return mine && d['plan'] is Map ? d : null;
    } catch (_) {
      return null;
    }
  }
}

/// معرّفات مدن ما تبدأ باسم ملف دولتها (نفس قائمة profile.js في الموقع)
const _cityCountryAlias = {
  'philippine': 'philippines',
  'tyrkey': 'turkey',
  'ari-atoll': 'maldives',
  'puno': 'peru',
  'ica': 'peru',
  'antigua': 'antiguabarbuda',
  'stkitts': 'stkittsnevis',
  'stvincent': 'stvincentgrenadines',
};

/// يفتح كرت أكلة (recipe) أو فعالية (event) أو مدينة (city) بمعرّف الموقع، فوق الشاشة الحالية
/// path وcountry: لو نعرف صفحة دولة المدينة من قبل (مثل البحث)
Future<void> openSiteCard(BuildContext context, String type, String ref, {String path = '', String country = ''}) =>
    Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute(builder: (_) => _SiteCardPage(type: type, id: ref, path: path, country: country)),
    );

class _SiteCardPage extends StatefulWidget {
  final String type;
  final String id;
  final String path;
  final String country;

  const _SiteCardPage({required this.type, required this.id, this.path = '', this.country = ''});

  @override
  State<_SiteCardPage> createState() => _SiteCardPageState();
}

class _SiteCardPageState extends State<_SiteCardPage> {
  late Future<Widget?> _future = _load();

  Future<Widget?> _load() async {
    final id = widget.id;
    if (widget.type == 'city' && widget.path.isNotEmpty) {
      final city = (await SiteContent.country(widget.path)).cities.where((x) => x['ref'] == id).firstOrNull;
      return city == null ? null : CityDetailsScreen(city: City.fromSite(city), countryName: widget.country);
    }
    if (widget.type == 'city') {
      final prefix = id.split('_').first;
      final slug = _cityCountryAlias[prefix] ?? prefix;
      final countries = await fetchPlanCountries();
      final c = countries.where((c) => c.statusId == slug || c.id == slug).firstOrNull;
      if (c == null) return null;
      final page = await SiteContent.country(c.sitePath);
      final city = page.cities.where((x) => x['ref'] == id).firstOrNull;
      if (city == null) return null;
      return CityDetailsScreen(city: City.fromSite(city), countryName: '${c.nameAr} – ${c.nameEn}');
    }
    final card = (await SiteContent.cards(widget.type))[id];
    if (card == null) return null;
    final hidden = await hiddenCountryNames();
    final country = SiteContent.plainCountry(card['country'] ?? '');
    if (hidden.any((h) => SiteContent.plainCountry(h) == country)) return null;
    return widget.type == 'recipe'
        ? RecipeDetailsScreen.fromSite(id, card)
        : EventDetailsScreen.fromSite(id, card);
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return FutureBuilder<Widget?>(
      future: _future,
      builder: (context, snap) {
        if (snap.data != null) return snap.data!;
        final waiting = snap.connectionState == ConnectionState.waiting;
        return Directionality(
          textDirection: TextDirection.rtl,
          child: Scaffold(
            backgroundColor: pal.bg,
            appBar: AppBar(backgroundColor: pal.bg, foregroundColor: pal.ink, elevation: 0),
            body: Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                SfMessage(
                  waiting
                      ? 'جاري فتح الكرت…'
                      : snap.hasError
                          ? 'تعذر فتح الكرت، تأكد من الاتصال'
                          : 'هذا المحتوى غير متاح حالياً',
                  loading: waiting,
                ),
                if (!waiting && snap.hasError)
                  OutlinedButton(
                    onPressed: () => setState(() => _future = _load()),
                    child: const Text('حاول مرة ثانية'),
                  ),
              ]),
            ),
          ),
        );
      },
    );
  }
}

class AiPlanScreen extends StatefulWidget {
  final String countryId;
  final String countryName;
  final String countryEn;
  final String img;
  final int? savedId; // خطة محفوظة (من الملف الشخصي): نجيبها بدل ما نسوي وحدة جديدة
  final int budget;
  final int people;
  final int duration;
  final String? tripType;
  final int? hotelStars;
  final List<String> activities;
  final int estimatedCost;
  final String sitePath; // صفحة الدولة في الموقع: منها المدن والأكلات والفعاليات
  final Map<String, dynamic>? draft; // خطة تولدت قبل وما انحفظت

  AiPlanScreen.fromDraft(Map<String, dynamic> d, {Key? key})
      : this(
          key: key,
          countryId: '${d['countryId']}',
          countryName: '${d['countryName']}',
          countryEn: '${d['countryEn']}',
          img: '${d['img']}',
          budget: d['budget'] as int,
          people: d['people'] as int,
          duration: d['duration'] as int,
          draft: Map<String, dynamic>.from(d['plan'] as Map),
        );

  const AiPlanScreen({
    super.key,
    required this.countryId,
    required this.countryName,
    this.countryEn = '',
    this.img = '',
    this.savedId,
    this.budget = 0,
    this.people = 1,
    this.duration = 1,
    this.tripType,
    this.hotelStars,
    this.activities = const [],
    this.estimatedCost = 0,
    this.sitePath = '',
    this.draft,
  });

  @override
  State<AiPlanScreen> createState() => _AiPlanScreenState();
}

class _AiPlanScreenState extends State<AiPlanScreen> {
  Map<String, dynamic>? _plan;
  String? _error;
  bool _saving = false;
  bool _saved = false; // محفوظة وما فيها تعديل جديد

  // تتعبّى من الشاشة اللي قبل، أو من الخطة المحفوظة
  late int? _savedId = widget.savedId;
  late String _countryId = widget.countryId;
  late String _countryName = widget.countryName;
  late String _countryEn = widget.countryEn;
  late String _sitePath = widget.sitePath;
  late int _budget = widget.budget;
  late int _people = widget.people;

  // التبويبات والتعديل
  int _day = 0;
  Set<int> _changed = {};
  String _note = '';
  bool _composing = false;
  bool _editing = false;
  final List<({Map<String, dynamic> plan, int budget, int people, bool saved, Set<int> changed, String note})> _undo = [];
  final _ask = TextEditingController();
  final _askFocus = FocusNode();
  final _tabs = ScrollController();

  static const _icons = {
    'historic': Icons.account_balance_outlined,
    'restaurant': Icons.restaurant,
    'cafe': Icons.local_cafe_outlined,
    'activity': Icons.explore_outlined,
    'recipe': Icons.soup_kitchen_outlined,
    'event': Icons.confirmation_number_outlined,
  };
  static const _labels = {'historic': 'معلم', 'restaurant': 'مطعم', 'cafe': 'كافيه', 'activity': 'نشاط', 'recipe': 'جرّب أكلة', 'event': 'فعالية'};

  List<Map<String, dynamic>> get _days =>
      (_plan?['days'] as List? ?? const []).map((e) => Map<String, dynamic>.from(e as Map)).toList();
  int _dayNo(int i) => int.tryParse('${_days[i]['day']}') ?? i + 1;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _ask.dispose();
    _askFocus.dispose();
    _tabs.dispose();
    super.dispose();
  }

  static String _detail(dynamic data, String fallback) =>
      (data is Map && data['detail'] is String) ? data['detail'] as String : fallback;

  Future<(int, dynamic)> _send(String method, String path, Map<String, dynamic> body, int seconds) async {
    final req = http.Request(method, Uri.parse('$_kAiApi$path'))
      ..headers.addAll(await UserSession.authHeaders(json: true))
      ..body = jsonEncode(body);
    final res = await http.Response.fromStream(await req.send().timeout(Duration(seconds: seconds)))
        .timeout(Duration(seconds: seconds));
    await UserSession.handleUnauthorized(res.statusCode);
    return (res.statusCode, jsonDecode(utf8.decode(res.bodyBytes)));
  }

  // نفس الموقع: الخطة تنبني وتتعدل من مدن وأكلات وفعاليات صفحة الدولة بس
  Future<Map<String, dynamic>> _pageLists() async {
    var page = const SiteCountryPage();
    try {
      if (_sitePath.isNotEmpty) page = await SiteContent.country(_sitePath);
    } catch (_) {}
    return {'page_cities': page.cities, 'page_recipes': page.recipes, 'page_events': page.events};
  }

  // الخطط المحفوظة والمسودات ما معها مسار الدولة واسمها بالإنجليزي: نجيبها من قائمة الدول
  Future<void> _fillCountry() async {
    if (_sitePath.isNotEmpty && _countryEn.isNotEmpty) return;
    try {
      final c = (await fetchPlanCountries()).where((c) => c.id == _countryId).firstOrNull;
      if (c == null) return;
      _sitePath = c.sitePath;
      _countryEn = c.nameEn;
    } catch (_) {}
  }

  Future<void> _storeDraft() async => AiPlanDraft.store({
        'email': await UserSession.getUserEmail() ?? '',
        'countryId': _countryId,
        'countryName': _countryName,
        'countryEn': _countryEn,
        'img': widget.img,
        'budget': _budget,
        'people': _people,
        'duration': _days.length,
        'plan': _plan,
      });

  Future<void> _load() async {
    setState(() {
      _plan = null;
      _error = null;
    });
    if (widget.savedId != null) {
      await _loadSaved();
      return;
    }
    if (widget.draft != null) {
      setState(() => _plan = widget.draft);
      await _fillCountry();
      return;
    }
    try {
      final (status, data) = await _send(
          'POST',
          '/api/plan',
          {
            'country_id': _countryId,
            'country_name': _countryName,
            'budget': _budget,
            'people': _people,
            'duration': widget.duration,
            'trip_type': widget.tripType,
            'hotel_stars': widget.hotelStars,
            'activities': widget.activities,
            'estimated_cost': widget.estimatedCost,
            ...await _pageLists(),
          },
          90);
      if (!mounted) return;
      if (status != 200) {
        setState(() => _error = _detail(data, 'صار خطأ، حاول مرة ثانية'));
        return;
      }
      setState(() => _plan = Map<String, dynamic>.from(data as Map));
      await _storeDraft();
    } catch (_) {
      if (mounted) setState(() => _error = 'تعذر الاتصال بالسيرفر، حاول بعد لحظات');
    }
  }

  Future<void> _loadSaved() async {
    try {
      final res = await http
          .get(Uri.parse('$_kAiApi/api/plans/${widget.savedId}'), headers: await UserSession.authHeaders())
          .timeout(const Duration(seconds: 30));
      await UserSession.handleUnauthorized(res.statusCode);
      final data = jsonDecode(utf8.decode(res.bodyBytes));
      if (!mounted) return;
      if (res.statusCode != 200 || data is! Map || data['plan'] is! Map) {
        setState(() => _error = _detail(data, 'تعذر فتح الخطة'));
        return;
      }
      final params = data['params'] is Map ? data['params'] as Map : const {};
      _countryId = '${data['country_id'] ?? ''}';
      _countryName = '${data['country_name'] ?? _countryName}';
      _budget = (params['budget'] as num?)?.toInt() ?? 0;
      _people = (params['people'] as num?)?.toInt() ?? 0;
      await _fillCountry();
      if (!mounted) return;
      setState(() {
        _saved = true;
        _plan = Map<String, dynamic>.from(data['plan'] as Map);
      });
    } catch (_) {
      if (mounted) setState(() => _error = 'تعذر الاتصال بالسيرفر، حاول بعد لحظات');
    }
  }

  Future<void> _save() async {
    final plan = _plan;
    if (plan == null || _saving || _saved || _editing) return;
    setState(() => _saving = true);
    final update = _savedId != null;
    var msg = 'تعذر الاتصال بالسيرفر';
    var ok = false;
    try {
      final (status, data) = await _send(
          update ? 'PATCH' : 'POST',
          update ? '/api/plans/$_savedId' : '/api/plans/save',
          {
            'budget': _budget,
            'people': _people,
            'plan': plan,
            if (!update) ...{
              'country_id': _countryId,
              'country_name': _countryName,
              'img': widget.img,
              'duration': _days.length,
            },
          },
          30);
      ok = status == 200;
      if (ok) {
        _savedId = (data['id'] as num?)?.toInt() ?? _savedId;
        _saved = true;
        _undo.clear();
        _changed = {};
        _note = '';
        msg = update ? 'انحفظ التعديل' : 'انحفظت الخطة في خطتي Ai بملفك الشخصي';
        if (!update) await AiPlanDraft.clear();
      } else {
        msg = _detail(data, 'ما قدرنا نحفظ الخطة، حاول مرة ثانية');
      }
    } catch (_) {}
    if (!mounted) return;
    setState(() => _saving = false);
    SfToast.show(context, msg, type: ok ? SfToastType.success : SfToastType.error);
  }

  // ── عدّل الخطة
  Future<void> _edit(String text) async {
    final plan = _plan;
    final ask = text.trim();
    if (plan == null || _editing || _saving) return;
    if (ask.length < 2) {
      _askFocus.requestFocus();
      return;
    }
    _askFocus.unfocus();
    if (!await AiConsent.ensure(context) || !mounted) return;
    setState(() => _editing = true);
    String? error;
    try {
      final (status, data) = await _send(
          'POST',
          '/api/plan/edit',
          {
            'country_id': _countryId,
            'country_name': _countryName,
            'budget': _budget,
            'people': _people < 1 ? 1 : _people,
            'plan': {'summary': plan['summary'], 'days': plan['days'], 'tips': plan['tips']},
            'instruction': ask,
            'day': _dayNo(_day),
            ...await _pageLists(),
          },
          90);
      if (!mounted) return;
      if (status != 200 || data is! Map || (data['days'] as List? ?? const []).isEmpty) {
        error = _detail(data, 'صار خطأ، حاول مرة ثانية');
      } else {
        _undo.add((plan: plan, budget: _budget, people: _people, saved: _saved, changed: _changed, note: _note));
        _plan = {'summary': data['summary'], 'days': data['days'], 'tips': data['tips']};
        _budget = (data['budget'] as num?)?.toInt() ?? _budget;
        _people = (data['people'] as num?)?.toInt() ?? _people;
        _changed = {for (final d in data['changed_days'] as List? ?? const []) (d as num).toInt()};
        _note = '${data['note'] ?? ''}'.trim().isEmpty ? 'تعدلت الخطة' : '${data['note']}';
        _saved = false;
        _composing = false;
        _ask.clear();
        final count = _days.length;
        if (_day >= count || !_changed.contains(_dayNo(_day))) {
          final first = [for (var i = 0; i < count; i++) i].where((i) => _changed.contains(_dayNo(i))).firstOrNull;
          _day = first ?? _day.clamp(0, count - 1);
        }
      }
    } catch (_) {
      if (!mounted) return;
      error = 'تعذر الاتصال بالسيرفر، حاول بعد لحظات';
    }
    setState(() => _editing = false);
    if (error != null) {
      _ask.text = ask; // ما يضيع اللي كتبه
      SfToast.show(context, error, type: SfToastType.error);
      return;
    }
    _centerTab();
    if (_savedId == null) await _storeDraft();
  }

  // ── حمّل الخطة PDF
  bool _pdfBusy = false;

  Future<void> _downloadPdf() async {
    final plan = _plan;
    if (plan == null || _pdfBusy) return;
    setState(() => _pdfBusy = true);
    final box = context.findRenderObject() as RenderBox?;
    var ok = true;
    try {
      final photos = <String, String>{};
      try {
        if (_sitePath.isNotEmpty) {
          for (final c in (await SiteContent.country(_sitePath)).cities) {
            photos[_clean(c['name'] ?? '').split(RegExp(r'\s+[–-]\s+')).first] = resolveImageUrl(c['img'] ?? '');
          }
        }
      } catch (_) {}
      final bytes = await buildPlanPdf(
        plan: plan,
        days: _days,
        countryName: _countryName,
        countryEn: _countryEn,
        sitePath: _sitePath,
        cover: widget.img,
        cityPhotos: photos,
        people: _people,
        budget: _budget,
      );
      await Printing.sharePdf(
        bytes: bytes,
        filename: 'سفرة - خطة $_countryName.pdf',
        bounds: box == null ? null : box.localToGlobal(Offset.zero) & Size(box.size.width, box.size.height / 2),
      );
    } catch (e) {
      debugPrint('pdf: $e');
      ok = false;
    }
    if (!mounted) return;
    setState(() => _pdfBusy = false);
    if (!ok) SfToast.show(context, 'ما قدرنا نجهز الملف، حاول مرة ثانية', type: SfToastType.error);
  }

  void _undoEdit() {
    if (_undo.isEmpty) return;
    final last = _undo.removeLast();
    setState(() {
      _plan = last.plan;
      _budget = last.budget;
      _people = last.people;
      _saved = last.saved;
      _changed = last.changed;
      _note = last.note;
      _day = _day.clamp(0, _days.length - 1);
    });
    _centerTab();
    if (_savedId == null) _storeDraft();
  }

  void _goDay(int i) {
    if (i < 0 || i >= _days.length || i == _day) return;
    setState(() => _day = i);
    _centerTab();
  }

  void _centerTab() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || !_tabs.hasClients) return;
        final p = _tabs.position;
        final to = (_day * 66.0 + 18 + 29 - p.viewportDimension / 2).clamp(0.0, p.maxScrollExtent);
        _tabs.animateTo(to, duration: const Duration(milliseconds: 260), curve: Curves.easeOut);
      });

  Future<void> _confirmLeave() async {
    final leave = await showDialog<bool>(
      context: context,
      builder: (c) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          content: const Text('عندك تعديل ما حفظته على الخطة، تطلع بدون ما تحفظه؟'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('إلغاء')),
            TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('اطلع')),
          ],
        ),
      ),
    );
    if (leave == true && mounted) Navigator.pop(context);
  }

  static final _emoji = RegExp(r'[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]', unicode: true);
  String _clean(String t) => t.replaceAll(_emoji, '').replaceAll(RegExp(r'\s+'), ' ').trim();

  void _openStop(Map<String, dynamic> st, String city) {
    final type = st['type'];
    if (type == 'recipe' || type == 'event') {
      openSiteCard(context, type as String, (st['ref'] ?? '').toString());
    } else {
      _openMap((st['name'] ?? '').toString(), city);
    }
  }

  void _openMap(String name, String city) {
    final place = _clean(name).split(RegExp(r'\s+[–-]\s+')).where((x) => x.isNotEmpty).join(' ');
    final cityParts = _clean(city).split(RegExp(r'\s+[–-]\s+'));
    final cityPart = cityParts.length > 1 ? cityParts[1] : cityParts.first;
    final q = [place, cityPart, _countryEn].where((x) => x.isNotEmpty).join(', ');
    launchUrl(Uri.parse('https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(q)}'),
        mode: LaunchMode.externalApplication);
  }

  // ── الواجهة
  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final plan = _plan;
    return PopScope(
      canPop: !(_savedId != null && !_saved && plan != null),
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _confirmLeave();
      },
      child: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(
          backgroundColor: pal.bg,
          appBar: AppBar(
            backgroundColor: pal.bg,
            surfaceTintColor: Colors.transparent,
            foregroundColor: pal.ink,
            elevation: 0,
            title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('TRAVEL PASS', style: AppText.mono(size: 11, color: pal.accentInk)),
              Text('خطتك في $_countryName', style: AppText.sans(size: 18, weight: FontWeight.w700, color: pal.brand)),
            ]),
          ),
          body: _error != null
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      Text(_error!, textAlign: TextAlign.center, style: AppText.body(pal.ink2)),
                      const SizedBox(height: 16),
                      OutlinedButton(onPressed: _load, child: const Text('حاول مرة ثانية')),
                    ]),
                  ),
                )
              : plan == null
                  ? SfMessage(
                      widget.savedId != null
                          ? 'جاري فتح خطتك…'
                          : 'جاري تجهيز خطتك… قد تأخذ حوالي نصف دقيقة أول مرة',
                      loading: true)
                  : Column(children: [
                      Expanded(
                        child: IgnorePointer(
                          ignoring: _editing,
                          child: AnimatedOpacity(
                            opacity: _editing ? 0.45 : 1,
                            duration: const Duration(milliseconds: 250),
                            child: _content(pal, plan),
                          ),
                        ),
                      ),
                      _footer(pal),
                    ]),
        ),
      ),
    );
  }

  Widget _content(AppPalette pal, Map<String, dynamic> plan) {
    final days = _days;
    final tips = plan['tips'] as List? ?? const [];
    return CustomScrollView(slivers: [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(18, 6, 18, 8),
        sliver: SliverList.list(children: [
          _ticket(pal, days),
          if ('${plan['summary'] ?? ''}'.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 14),
              child: Text('${plan['summary']}', style: AppText.sans(size: 15, color: pal.ink2, height: 1.8)),
            ),
        ]),
      ),
      PinnedHeaderSliver(child: _tabRail(pal, days)),
      if (days.isNotEmpty)
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 24),
          sliver: SliverList.list(children: [
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              transitionBuilder: (child, a) => FadeTransition(opacity: a, child: child),
              layoutBuilder: (current, _) => current ?? const SizedBox.shrink(),
              child: KeyedSubtree(key: ValueKey((_day, _undo.length)), child: _dayView(pal, days[_day])),
            ),
            if (days.length > 1)
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                _day > 0 ? _step(pal, _day - 1, true) : const SizedBox.shrink(),
                _day < days.length - 1 ? _step(pal, _day + 1, false) : const SizedBox.shrink(),
              ]),
            if (tips.isNotEmpty) ...[
              const SizedBox(height: 8),
              Divider(color: pal.line),
              const SizedBox(height: 8),
              Text('نصائح لرحلتك', style: AppText.sans(size: 16, weight: FontWeight.w700, color: pal.ink)),
              const SizedBox(height: 6),
              for (final t in tips)
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      margin: const EdgeInsets.only(top: 11),
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(color: AppColors.accent, shape: BoxShape.circle),
                    ),
                    const SizedBox(width: 10),
                    Expanded(child: Text('$t', style: AppText.sans(size: 15, color: pal.ink2, height: 1.8))),
                  ]),
                ),
            ],
            const SizedBox(height: 10),
            Text('الخطة مقترحة بالذكاء الاصطناعي من أماكن سفرة، تأكد من الأسعار والمواعيد قبل الحجز.',
                style: AppText.small(pal.ink3)),
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: TextButton.icon(
                onPressed: () => reportAi(context, source: 'خطة $_countryName', content: jsonEncode(_plan)),
                style: TextButton.styleFrom(minimumSize: const Size(0, 44), padding: const EdgeInsets.symmetric(horizontal: 8)),
                icon: Icon(Icons.flag_outlined, size: 17, color: pal.ink3),
                label: Text('بلّغ عن الخطة', style: AppText.sans(size: 13, color: pal.ink3)),
              ),
            ),
          ]),
        ),
    ]);
  }

  Widget _ticket(AppPalette pal, List<Map<String, dynamic>> days) {
    final cities = <String>{
      for (final d in days) _clean('${d['city_name'] ?? ''}').split(RegExp(r'\s+[–-]\s+')).first,
    }.where((c) => c.isNotEmpty).toList();
    String count(int n, String one, String two, String few, String many) =>
        n == 1 ? one : n == 2 ? two : '${_ar(n)} ${n <= 10 ? few : many}';
    final fields = [
      ('DAYS', count(days.length, 'يوم واحد', 'يومين', 'أيام', 'يوم')),
      if (_people > 0) ('PAX', count(_people, 'مسافر واحد', 'مسافرين', 'مسافرين', 'مسافر')),
      if (_budget > 1) ('BUDGET', sfMoney(context, '${_fmt(_budget)} ⃁')),
      ('CITIES', cities.length > 2 ? '${cities.take(2).join('، ')} +${_ar(cities.length - 2)}' : cities.join('، ')),
    ];
    Widget cell((String, String) f) => Expanded(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(f.$1, style: AppText.mono(size: 11, color: pal.ink3)),
              const SizedBox(height: 2),
              Text(f.$2,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.ink)),
            ]),
          ),
        );
    return Container(
      decoration: BoxDecoration(
        color: pal.surface2,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: pal.line),
      ),
      child: Column(children: [
        for (var i = 0; i < fields.length; i += 2) ...[
          if (i > 0) CustomPaint(size: const Size(double.infinity, 1), painter: _DashPainter(pal.line)),
          IntrinsicHeight(
            child: Row(children: [
              cell(fields[i]),
              if (i + 1 < fields.length) ...[
                CustomPaint(size: const Size(1, double.infinity), painter: _DashPainter(pal.line, vertical: true)),
                cell(fields[i + 1]),
              ],
            ]),
          ),
        ],
      ]),
    );
  }

  Widget _tabRail(AppPalette pal, List<Map<String, dynamic>> days) {
    return Container(
      height: 80,
      decoration: BoxDecoration(color: pal.bg, border: Border(bottom: BorderSide(color: pal.line))),
      child: ListView.separated(
        controller: _tabs,
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(18, 10, 18, 12),
        itemCount: days.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final on = i == _day;
          final color = on ? AppColors.ink : pal.ink2;
          return Semantics(
            button: true,
            selected: on,
            label: 'اليوم ${_ar(_dayNo(i))}',
            excludeSemantics: true,
            onTap: () => _goDay(i),
            child: Material(
              color: on ? AppColors.accent : Colors.transparent,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: BorderSide(color: on ? AppColors.accent : pal.line, width: 1.5),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () => _goDay(i),
                child: SizedBox(
                  width: 58,
                  child: Stack(alignment: Alignment.center, children: [
                    Column(mainAxisSize: MainAxisSize.min, children: [
                      Text('يوم', style: AppText.sans(size: 12, color: color, height: 1.3)),
                      Text(_ar(_dayNo(i)),
                          style: AppText.sans(size: 20, weight: FontWeight.w700, color: color, height: 1.25)),
                    ]),
                    if (_changed.contains(_dayNo(i)))
                      PositionedDirectional(
                        top: 7,
                        end: 7,
                        child: Container(
                          width: 7,
                          height: 7,
                          decoration: BoxDecoration(
                              color: on ? AppColors.ink : const Color(0xFF2F9E62), shape: BoxShape.circle),
                        ),
                      ),
                  ]),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _step(AppPalette pal, int to, bool back) => TextButton(
        onPressed: () => _goDay(to),
        style: TextButton.styleFrom(foregroundColor: pal.brand, minimumSize: const Size(48, 48)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (back) const Icon(Icons.chevron_left, size: 20),
          Text('اليوم ${_ar(_dayNo(to))}', style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.brand)),
          if (!back) const Icon(Icons.chevron_right, size: 20),
        ]),
      );

  Widget _dayView(AppPalette pal, Map<String, dynamic> d) {
    final city = (d['city_name'] ?? '').toString();
    final cityRef = (d['city_ref'] ?? '').toString();
    final stops = [
      for (final e in d['stops'] as List? ?? const []) Map<String, dynamic>.from(e as Map),
      // خطط قديمة: أكلة وفعالية لحالها
      for (final k in const ['recipe', 'event'])
        if (d[k] is Map) {...Map<String, dynamic>.from(d[k] as Map), 'type': k},
    ];
    final old = [
      for (final e in const {'morning': 'صباحاً', 'afternoon': 'ظهراً', 'evening': 'مساءً'}.entries)
        if ('${d[e.key] ?? ''}'.isNotEmpty) '${e.value}: ${d[e.key]}',
    ];
    final title = '${d['title'] ?? ''}'.trim();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(title.isEmpty ? 'اليوم ${_ar(_dayNo(_day))}' : title,
          style: AppText.sans(size: 19, weight: FontWeight.w700, color: pal.ink)),
      if (city.isNotEmpty)
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: InkWell(
            borderRadius: BorderRadius.circular(8),
            onTap: cityRef.isEmpty ? null : () => openSiteCard(context, 'city', cityRef),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Icon(Icons.location_on_outlined, size: 17, color: pal.brand),
                const SizedBox(width: 5),
                Flexible(
                  child: Text(_clean(city), style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.brand)),
                ),
              ]),
            ),
          ),
        ),
      const SizedBox(height: 6),
      for (final t in old)
        Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(t, style: AppText.body(pal.ink2))),
      if (stops.isEmpty && old.isEmpty)
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: Text('يوم راحة حر في المدينة، بدون برنامج.', style: AppText.body(pal.ink2)),
        ),
      for (var i = 0; i < stops.length; i++) _stop(pal, stops[i], city, i == stops.length - 1),
    ]);
  }

  Widget _stop(AppPalette pal, Map<String, dynamic> st, String city, bool last) {
    final place = st['type'] == 'place';
    final kind = '${place ? st['kind'] : st['type']}';
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: () => _openStop(st, city),
      child: IntrinsicHeight(
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Column(children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(color: pal.tint, borderRadius: BorderRadius.circular(13)),
              child: Icon(_icons[kind] ?? Icons.location_on_outlined, size: 21, color: pal.brand),
            ),
            if (!last)
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: CustomPaint(size: const Size(2, double.infinity), painter: _DashPainter(pal.line, vertical: true, width: 2)),
                ),
              ),
          ]),
          const SizedBox(width: 14),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 26),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(_labels[kind] ?? '', style: AppText.sans(size: 13, color: pal.accentInk, height: 1.4)),
                Text(_clean('${st['name'] ?? ''}'),
                    style: AppText.sans(size: 16, weight: FontWeight.w600, color: pal.ink, height: 1.5)),
              ]),
            ),
          ),
          const SizedBox(width: 10),
          SizedBox(
            height: 44,
            child: Icon(place ? Icons.location_on_outlined : Icons.chevron_right, size: 19, color: pal.ink3),
          ),
        ]),
      ),
    );
  }

  Widget _footer(AppPalette pal) {
    return Container(
      decoration: BoxDecoration(color: pal.surface, border: Border(top: BorderSide(color: pal.line))),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 14),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (_note.isNotEmpty && !_editing)
              Container(
                margin: const EdgeInsets.fromLTRB(18, 0, 18, 12),
                padding: const EdgeInsetsDirectional.fromSTEB(14, 4, 4, 4),
                constraints: const BoxConstraints(minHeight: 48),
                decoration: BoxDecoration(
                    color: const Color(0xFF2F9E62).withValues(alpha: 0.14), borderRadius: BorderRadius.circular(12)),
                child: Row(children: [
                  Expanded(child: Text(_note, style: AppText.sans(size: 14, color: pal.ink, height: 1.6))),
                  if (_undo.isNotEmpty)
                    TextButton.icon(
                      onPressed: _undoEdit,
                      icon: Icon(Icons.undo, size: 18, color: pal.brand, textDirection: TextDirection.ltr),
                      label: Text('تراجع', style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.brand)),
                    ),
                ]),
              ),
            if (_editing)
              Padding(padding: const EdgeInsets.symmetric(horizontal: 18), child: _PlanBusy(pal: pal))
            else if (_composing)
              ..._composer(pal)
            else
              Padding(padding: const EdgeInsets.symmetric(horizontal: 18), child: _actions(pal)),
          ]),
        ),
      ),
    );
  }

  Widget _actions(AppPalette pal) {
    final idle = _saving || _saved;
    final shape = RoundedRectangleBorder(borderRadius: BorderRadius.circular(14));
    return Row(children: [
      Expanded(
        child: ElevatedButton(
          onPressed: idle ? null : _save,
          style: ElevatedButton.styleFrom(
            minimumSize: const Size(0, 50),
            padding: const EdgeInsets.symmetric(horizontal: 8),
            backgroundColor: AppColors.accent,
            disabledBackgroundColor: pal.tint,
            elevation: 0,
            shape: shape,
          ),
          child: Text(
              _saving ? 'جاري الحفظ…' : _saved ? 'محفوظة في خطتي Ai' : _savedId != null ? 'احفظ التعديل' : 'احفظ الخطة',
              textAlign: TextAlign.center,
              style: AppText.sans(size: 15, weight: FontWeight.w700, color: idle ? pal.brand : AppColors.ink)),
        ),
      ),
      const SizedBox(width: 10),
      Expanded(
        child: OutlinedButton.icon(
          onPressed: () {
            setState(() => _composing = true);
            _askFocus.requestFocus();
          },
          style: OutlinedButton.styleFrom(
            minimumSize: const Size(0, 50),
            padding: const EdgeInsets.symmetric(horizontal: 8),
            side: BorderSide(color: pal.line, width: 1.5),
            shape: shape,
          ),
          icon: Icon(Icons.edit_outlined, size: 19, color: pal.brand),
          label: Text('عدّل الخطة', style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.brand)),
        ),
      ),
      const SizedBox(width: 10),
      Semantics(
        button: true,
        label: _pdfBusy ? 'نجهز ملف PDF' : 'حمّل الخطة PDF',
        excludeSemantics: true,
        child: OutlinedButton(
          onPressed: _pdfBusy ? null : _downloadPdf,
          style: OutlinedButton.styleFrom(
            minimumSize: const Size(50, 50),
            padding: EdgeInsets.zero,
            side: BorderSide(color: pal.line, width: 1.5),
            shape: shape,
          ),
          child: _pdfBusy
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2.2, color: AppColors.accent),
                )
              : Icon(Icons.file_download_outlined, size: 21, color: pal.brand),
        ),
      ),
    ]);
  }

  List<Widget> _composer(AppPalette pal) {
    final chips = [
      'خلها أرخص',
      'غيّر اليوم ${_ar(_dayNo(_day))}',
      'زوّد كافيهات ومطاعم',
      _days.length > 1 ? 'قلل الأيام' : 'زوّد يوم',
    ];
    return [
      SizedBox(
        height: 42,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 18),
          itemCount: chips.length,
          separatorBuilder: (_, _) => const SizedBox(width: 8),
          itemBuilder: (_, i) => OutlinedButton(
            onPressed: () => _edit(chips[i]),
            style: OutlinedButton.styleFrom(
              backgroundColor: pal.surface2,
              side: BorderSide(color: pal.line),
              padding: const EdgeInsets.symmetric(horizontal: 16),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: Text(chips[i], style: AppText.sans(size: 14, weight: FontWeight.w600, color: pal.ink)),
          ),
        ),
      ),
      const SizedBox(height: 12),
      Container(
        margin: const EdgeInsets.symmetric(horizontal: 18),
        padding: const EdgeInsets.all(5),
        decoration: BoxDecoration(
          color: pal.surface2,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.accent, width: 1.5),
        ),
        child: Row(children: [
          Expanded(
            child: TextField(
              controller: _ask,
              focusNode: _askFocus,
              maxLength: 200,
              textInputAction: TextInputAction.send,
              onSubmitted: _edit,
              style: AppText.sans(size: 16, color: pal.ink),
              decoration: InputDecoration(
                counterText: '',
                isDense: true,
                filled: false,
                border: InputBorder.none,
                enabledBorder: InputBorder.none,
                focusedBorder: InputBorder.none,
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                hintText: 'مثل: خل اليوم الثاني أهدى',
                hintStyle: AppText.sans(size: 15, color: pal.ink3),
              ),
            ),
          ),
          ElevatedButton(
            onPressed: () => _edit(_ask.text),
            style: ElevatedButton.styleFrom(
              minimumSize: const Size(0, 44),
              padding: const EdgeInsets.symmetric(horizontal: 18),
              backgroundColor: AppColors.accent,
              elevation: 0,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11)),
            ),
            child: Text('عدّل', style: AppText.sans(size: 15, weight: FontWeight.w700, color: AppColors.ink)),
          ),
          IconButton(
            tooltip: 'إلغاء التعديل',
            onPressed: () {
              _askFocus.unfocus();
              setState(() => _composing = false);
            },
            icon: Icon(Icons.close, size: 20, color: pal.ink3),
          ),
        ]),
      ),
    ];
  }
}

/// "نعدّل خطتك…": طيارة تمشي على خط متقطع لين يوصل الرد
class _PlanBusy extends StatefulWidget {
  final AppPalette pal;

  const _PlanBusy({required this.pal});

  @override
  State<_PlanBusy> createState() => _PlanBusyState();
}

class _PlanBusyState extends State<_PlanBusy> with SingleTickerProviderStateMixin {
  late final AnimationController _c =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 1900))..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final still = MediaQuery.of(context).disableAnimations;
    return Semantics(
      liveRegion: true,
      child: SizedBox(
        height: 50,
        child: Row(children: [
          Text('نعدّل خطتك…', style: AppText.sans(size: 15, weight: FontWeight.w700, color: widget.pal.brand)),
          const SizedBox(width: 16),
          Expanded(
            child: ClipRect(
              child: LayoutBuilder(
                builder: (_, box) => Stack(alignment: Alignment.center, fit: StackFit.expand, children: [
                  CustomPaint(size: Size(box.maxWidth, 2), painter: _DashPainter(widget.pal.line, width: 2)),
                  AnimatedBuilder(
                    animation: _c,
                    builder: (_, child) => Positioned(
                      top: 14,
                      right: still ? box.maxWidth / 2 : (box.maxWidth + 24) * Curves.easeInOut.transform(_c.value) - 24,
                      child: child!,
                    ),
                    child: const RotatedBox(quarterTurns: 3, child: Icon(Icons.flight, size: 22, color: AppColors.accent)),
                  ),
                ]),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}

class _DashPainter extends CustomPainter {
  final Color color;
  final bool vertical;
  final double width;

  const _DashPainter(this.color, {this.vertical = false, this.width = 1});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = width;
    final len = vertical ? size.height : size.width;
    for (double x = 0; x < len; x += 9) {
      final end = (x + 5).clamp(0.0, len);
      vertical
          ? canvas.drawLine(Offset(size.width / 2, x), Offset(size.width / 2, end), paint)
          : canvas.drawLine(Offset(x, size.height / 2), Offset(end, size.height / 2), paint);
    }
  }

  @override
  bool shouldRepaint(_DashPainter old) => old.color != color;
}

// ═════════════════════════════════════════════════════════════════
// الخطة كملف PDF (مثل الموقع): غلاف، تذكرة، برج، الأيام، ونصائح. كل مكان ينضغط.
// ═════════════════════════════════════════════════════════════════

Future<Uint8List> buildPlanPdf({
  required Map<String, dynamic> plan,
  required List<Map<String, dynamic>> days,
  required String countryName,
  required String countryEn,
  required String sitePath,
  required String cover,
  required Map<String, String> cityPhotos,
  required int people,
  required int budget,
  pw.Font? regular, // للاختبار
  pw.Font? bold,
}) async {
  const site = 'https://www.sofraah.com';
  const ink = PdfColor.fromInt(0xFF24143F);
  const soft = PdfColor.fromInt(0xFF6A5F80);
  const hair = PdfColor.fromInt(0xFFE2DAEF);
  const tint = PdfColor.fromInt(0xFFF6F2FC);
  const deep = PdfColor.fromInt(0xFF2C1656);
  const sun = PdfColor.fromInt(0xFFF28500);
  const cream = PdfColor.fromInt(0xFFFFD9A6);
  const lime = PdfColor.fromInt(0xFFA9FF02);
  const black = PdfColor.fromInt(0xFF060606);
  const labels = {
    'historic': 'معلم', 'restaurant': 'مطعم', 'cafe': 'مقهى', 'event': 'فعالية', 'recipe': 'أكلة', 'activity': 'نشاط',
  };

  final emoji = RegExp(r'[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]', unicode: true);
  String clean(Object? t) => '${t ?? ''}'.replaceAll(emoji, '').replaceAll(RegExp(r'\s+'), ' ').trim();
  List<String> split(Object? t) => clean(t).split(RegExp(r'\s+[–-]\s+'));
  String count(int n, String one, String two, String few, String many) =>
      n == 1 ? one : n == 2 ? two : '$n ${n <= 10 ? few : many}';

  final fonts = regular != null && bold != null
      ? [regular, bold]
      : await Future.wait([PdfGoogleFonts.iBMPlexSansArabicRegular(), PdfGoogleFonts.iBMPlexSansArabicBold()]);
  final theme = pw.ThemeData.withFont(base: fonts[0], bold: fonts[1]);

  Future<pw.ImageProvider?> png(String url) async {
    if (url.isEmpty) return null;
    try {
      final res = await http.get(Uri.parse(url)).timeout(const Duration(seconds: 12));
      return res.statusCode == 200 ? pw.MemoryImage(res.bodyBytes) : null;
    } catch (_) {
      return null; // بدون صورة أحسن من بدون ملف
    }
  }

  // ملف PDF ما يقرأ webp
  Future<pw.ImageProvider?> photo(String url, int width) => png(sfThumb(url, width).replaceFirst('f_webp', 'f_jpg'));

  final cities = <String>{for (final d in days) split(d['city_name']).first}..remove('');
  final loaded = await Future.wait([
    photo(cover, 1000),
    png(kLogoUrl.replaceFirst('f_webp', 'f_png')), // PNG عشان الخلفية الشفافة
    rootBundle.load('assets/partners/burj.png').then<pw.ImageProvider?>((b) => pw.MemoryImage(b.buffer.asUint8List())).catchError((_) => null),
    for (final c in cities) photo(cityPhotos[c] ?? '', 900),
  ]);
  final coverImg = loaded[0], logo = loaded[1], burj = loaded[2];
  final photos = {for (final (i, c) in cities.indexed) c: loaded[3 + i]};

  pw.TextStyle st(double size, {PdfColor color = ink, bool b = false, double gap = 0}) =>
      pw.TextStyle(fontSize: size, color: color, fontWeight: b ? pw.FontWeight.bold : null, lineSpacing: gap);
  pw.Widget en(String t, pw.TextStyle s) => pw.Text(t, style: s, textDirection: pw.TextDirection.ltr);

  pw.Widget picture(pw.ImageProvider? img, double height, pw.Widget child, {double radius = 0}) => pw.ClipRRect(
        horizontalRadius: radius,
        verticalRadius: radius,
        child: pw.SizedBox(
          height: height,
          child: pw.Stack(fit: pw.StackFit.expand, children: [
            pw.Container(color: deep),
            if (img != null) pw.Image(img, fit: pw.BoxFit.cover),
            pw.Opacity(opacity: .55, child: pw.Container(color: const PdfColor.fromInt(0xFF1F1238))),
            child,
          ]),
        ),
      );

  final fields = [
    ('المدة', count(days.length, 'يوم واحد', 'يومين', 'أيام', 'يوم')),
    if (people > 0) ('المسافرين', count(people, 'مسافر واحد', 'مسافرين', 'مسافرين', 'مسافر')),
    if (budget > 1) ('الميزانية', '${_fmt(budget)} ريال'),
    if (cities.isNotEmpty) ('المدن', count(cities.length, 'مدينة وحدة', 'مدينتين', 'مدن', 'مدينة')),
  ];

  String stopUrl(Map<String, dynamic> s, Object? city) {
    final ref = Uri.encodeComponent('${s['ref'] ?? ''}');
    if (s['type'] == 'recipe') return '$site/recipes?recipe=$ref';
    if (s['type'] == 'event') return '$site/events?event=$ref';
    final q = [split(s['name']).join(' '), split(city).last, countryEn].where((x) => x.isNotEmpty).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(q)}';
  }

  pw.Widget stop(Map<String, dynamic> s, Object? city) {
    final name = split(s['name']);
    final kind = '${s['type'] == 'place' ? s['kind'] : s['type']}';
    return pw.UrlLink(
      destination: stopUrl(s, city),
      child: pw.Container(
        margin: const pw.EdgeInsets.only(bottom: 6),
        padding: const pw.EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: pw.BoxDecoration(color: tint, borderRadius: pw.BorderRadius.circular(9)),
        child: pw.Row(children: [
          pw.Container(width: 6, height: 6, decoration: const pw.BoxDecoration(color: sun, shape: pw.BoxShape.circle)),
          pw.SizedBox(width: 9),
          pw.Expanded(
            child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
              pw.Text(name.first, style: st(11, b: true)),
              pw.Row(children: [
                pw.Text(labels[kind] ?? 'مكان', style: st(8.5, color: const PdfColor.fromInt(0xFFB35F00))),
                if (name.length > 1) ...[pw.SizedBox(width: 6), en(name.skip(1).join(' '), st(8.5, color: soft))],
              ]),
            ]),
          ),
          pw.Container(
            width: 11,
            height: 11,
            decoration: pw.BoxDecoration(
              border: pw.Border.all(color: const PdfColor.fromInt(0xFFB9A8D6)),
              borderRadius: pw.BorderRadius.circular(3),
            ),
          ),
        ]),
      ),
    );
  }

  final seen = <String>{};
  List<pw.Widget> day(Map<String, dynamic> d, int i) {
    final name = split(d['city_name']);
    final city = name.first;
    final fresh = city.isNotEmpty && seen.add(city);
    final stops = [
      for (final e in d['stops'] as List? ?? const []) Map<String, dynamic>.from(e as Map),
      for (final k in const ['recipe', 'event'])
        if (d[k] is Map) {...Map<String, dynamic>.from(d[k] as Map), 'type': k},
    ];
    final old = [
      for (final e in const {'morning': 'صباحاً', 'afternoon': 'ظهراً', 'evening': 'مساءً'}.entries)
        if (clean(d[e.key]).isNotEmpty) '${e.value}: ${clean(d[e.key])}',
    ];
    final title = clean(d['title']);
    final head = pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
      pw.Container(
        width: 44,
        height: 44,
        decoration: pw.BoxDecoration(color: deep, borderRadius: pw.BorderRadius.circular(11)),
        child: pw.Column(mainAxisAlignment: pw.MainAxisAlignment.center, children: [
          pw.Text('يوم', style: st(9, color: cream)),
          pw.Text('${d['day'] ?? i + 1}', style: st(16, color: PdfColors.white, b: true)),
        ]),
      ),
      pw.SizedBox(width: 13),
      pw.Expanded(
        child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
          pw.Text(title.isEmpty ? 'اليوم ${d['day'] ?? i + 1}' : title, style: st(15, b: true)),
          if (!fresh && city.isNotEmpty) pw.Text(city, style: st(10.5, color: const PdfColor.fromInt(0xFFB35F00))),
        ]),
      ),
    ]);
    final rest = <pw.Widget>[
      for (final t in old) pw.Padding(padding: const pw.EdgeInsets.only(bottom: 5), child: pw.Text(t, style: st(11, gap: 3))),
      if (stops.isEmpty && old.isEmpty) pw.Text('يوم راحة حر في المدينة، بدون برنامج.', style: st(11, color: soft)),
      for (final s in stops) stop(s, d['city_name']),
    ];
    pw.Widget pad(pw.Widget w) => pw.Padding(padding: const pw.EdgeInsets.only(right: 57), child: w);
    return [
      // صورة المدينة وعنوان اليوم وأول محطة ما ينفصلون بين صفحتين
      pw.Inseparable(
        child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.stretch, children: [
          if (fresh)
            pw.Padding(
              padding: const pw.EdgeInsets.only(bottom: 14),
              child: pw.UrlLink(
                destination: '$site$sitePath',
                child: picture(
                  photos[city],
                  78,
                  pw.Padding(
                    padding: const pw.EdgeInsets.symmetric(horizontal: 20),
                    child: pw.Column(
                      mainAxisAlignment: pw.MainAxisAlignment.center,
                      crossAxisAlignment: pw.CrossAxisAlignment.start,
                      children: [
                        pw.Text(city, style: st(20, color: PdfColors.white, b: true)),
                        if (name.length > 1) en(name[1], st(11, color: cream)),
                      ],
                    ),
                  ),
                  radius: 13,
                ),
              ),
            ),
          head,
          pw.SizedBox(height: 8),
          if (rest.isNotEmpty) pad(rest.first),
        ]),
      ),
      for (final w in rest.skip(1)) pad(w),
      pw.SizedBox(height: 16),
    ];
  }

  final doc = pw.Document(title: 'سفرة - خطة $countryName', creator: 'sofraah.com');
  doc.addPage(pw.MultiPage(
    pageTheme: pw.PageTheme(
      pageFormat: PdfPageFormat.a4,
      margin: const pw.EdgeInsets.fromLTRB(40, 40, 40, 26),
      textDirection: pw.TextDirection.rtl,
      theme: theme,
    ),
    maxPages: 60,
    footer: (c) => pw.Container(
      margin: const pw.EdgeInsets.only(top: 12),
      padding: const pw.EdgeInsets.only(top: 8),
      decoration: const pw.BoxDecoration(border: pw.Border(top: pw.BorderSide(color: hair))),
      child: pw.Row(mainAxisAlignment: pw.MainAxisAlignment.spaceBetween, children: [
        pw.Text('سفرة، خطتك في $countryName', style: st(9, color: soft)),
        pw.Text('${c.pageNumber} من ${c.pagesCount}', style: st(9, color: soft)),
      ]),
    ),
    build: (_) => [
      picture(
        coverImg,
        190,
        pw.Padding(
          padding: const pw.EdgeInsets.all(22),
          child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
            pw.Row(mainAxisAlignment: pw.MainAxisAlignment.spaceBetween, children: [
              logo == null ? pw.SizedBox() : pw.Image(logo, height: 46),
              pw.UrlLink(destination: site, child: en('sofraah.com', st(11, color: PdfColors.white))),
            ]),
            pw.Spacer(),
            pw.Text('خطتك في', style: st(15, color: cream)),
            pw.Text(countryName, style: st(countryName.length > 16 ? 28 : 38, color: PdfColors.white, b: true)),
          ]),
        ),
        radius: 16,
      ),
      pw.SizedBox(height: 14),
      pw.Container(
        padding: const pw.EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        decoration: pw.BoxDecoration(
          border: pw.Border.all(color: hair),
          borderRadius: pw.BorderRadius.circular(14),
        ),
        child: pw.Row(children: [
          for (final f in fields)
            pw.Expanded(
              child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
                pw.Text(f.$1, style: st(10, color: soft)),
                pw.Text(f.$2, style: st(13.5, b: true)),
              ]),
            ),
        ]),
      ),
      pw.SizedBox(height: 14),
      if (clean(plan['summary']).isNotEmpty) ...[
        pw.Text(clean(plan['summary']), style: st(12, gap: 5)),
        pw.SizedBox(height: 14),
      ],
      pw.UrlLink(
        destination: 'https://useburj.com/ar',
        child: pw.Container(
          padding: const pw.EdgeInsets.symmetric(horizontal: 16, vertical: 13),
          decoration: pw.BoxDecoration(color: black, borderRadius: pw.BorderRadius.circular(13)),
          child: pw.Row(children: [
            if (burj != null) ...[pw.Image(burj, width: 40), pw.SizedBox(width: 12)],
            pw.Expanded(
              child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
                pw.Text('جهّز شريحتك الدولية قبل سفرتك', style: st(13.5, color: PdfColors.white, b: true)),
                pw.Text('إنترنت في أكثر من 190 دولة مع شريكنا برج', style: st(10, color: const PdfColor.fromInt(0xFFD0D0D0))),
              ]),
            ),
            pw.Column(children: [
              en('SOFRAH10', st(14, color: PdfColors.white, b: true)),
              pw.Text('خصم 10%', style: st(10, color: lime, b: true)),
            ]),
          ]),
        ),
      ),
      pw.SizedBox(height: 12),
      pw.Text('اضغط على أي مكان أو فعالية أو أكلة في الخطة، وننقلك لموقعه على الخريطة أو كرته في سفرة.', style: st(10.5, color: soft)),
      pw.SizedBox(height: 16),
      for (final (i, d) in days.indexed) ...day(d, i),
      if ((plan['tips'] as List? ?? const []).isNotEmpty)
        pw.Inseparable(child: pw.Container(
          padding: const pw.EdgeInsets.all(18),
          decoration: pw.BoxDecoration(color: const PdfColor.fromInt(0xFFFFF6EA), borderRadius: pw.BorderRadius.circular(13)),
          child: pw.Column(crossAxisAlignment: pw.CrossAxisAlignment.stretch, children: [
            pw.Text('نصائح لرحلتك', style: st(14, b: true)),
            pw.SizedBox(height: 8),
            for (final t in plan['tips'] as List)
              pw.Padding(
                padding: const pw.EdgeInsets.only(bottom: 5),
                child: pw.Row(crossAxisAlignment: pw.CrossAxisAlignment.start, children: [
                  pw.Container(
                    margin: const pw.EdgeInsets.only(top: 7),
                    width: 5,
                    height: 5,
                    decoration: const pw.BoxDecoration(color: sun, shape: pw.BoxShape.circle),
                  ),
                  pw.SizedBox(width: 9),
                  pw.Expanded(child: pw.Text(clean(t), style: st(11.5, gap: 4))),
                ]),
              ),
          ]),
        )),
      pw.SizedBox(height: 12),
      pw.Text('الخطة مقترحة بالذكاء الاصطناعي من أماكن سفرة، تأكد من الأسعار والمواعيد قبل الحجز.', style: st(9.5, color: soft)),
    ],
  ));
  return doc.save();
}

// ═════════════════════════════════════════════════════════════════
// المساعدين الثلاثة (نفس aiChef في الموقع): الشيف للوصفات، المرشد للفعاليات، الرحّال للدول
// ═════════════════════════════════════════════════════════════════

class SfAgent {
  final String type; // نفس agent_type في الباك إند
  final String name, short, role, open, hello, intro, guest, ask, busy;
  final List<String> starters, more;

  const SfAgent({
    required this.type,
    required this.name,
    required this.short,
    required this.role,
    required this.open,
    required this.hello,
    required this.intro,
    required this.guest,
    required this.ask,
    required this.busy,
    required this.starters,
    required this.more,
  });

  String face(String mood) =>
      'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_320/$type-$mood.PNG';
}

const kChefAgent = SfAgent(
  type: 'chef',
  name: 'شيف سفرة',
  short: 'الشيف',
  role: 'يطبخ معك من اللي عندك',
  open: 'اسأل الشيف',
  hello: 'وش نطبخ اليوم؟',
  intro: 'قل لي وش عندك بالمطبخ أو وش مشتهي، وأطلع لك وصفات من سفرة.',
  guest: 'تقول له وش عندك بالمطبخ، ويطلع لك وصفات تناسبك.',
  ask: 'عندي دجاج وبطاط…',
  busy: 'الشيف يفكر',
  starters: ['عندي دجاج ورز، وش أطبخ؟', 'أبي حلى سهل وسريع', 'عشاء خفيف بدون لحم', 'فاجئني بأكلة من دولة بعيدة'],
  more: ['عطني غيرها', 'أبي شي أسهل'],
);

const kGuideAgent = SfAgent(
  type: 'guide',
  name: 'مرشد سفرة',
  short: 'المرشد',
  role: 'يعرف وش يصير ومتى',
  open: 'اسأل المرشد',
  hello: 'وش ودك تجرب؟',
  intro: 'قل لي متى مسافر ووش تحب، وأختار لك فعاليات من سفرة.',
  guest: 'تقول له متى مسافر ووش تحب، ويختار لك فعاليات تناسبك.',
  ask: 'أبي فعالية بالشتاء…',
  busy: 'المرشد يدور لك',
  starters: ['وش فيه فعاليات بالشتاء؟', 'أبي شي يناسب الأطفال', 'مغامرة وسط الطبيعة', 'مهرجان يستاهل أسافر له'],
  more: ['عطني غيرها', 'أبي شي أرخص'],
);

const kTravelerAgent = SfAgent(
  type: 'traveler',
  name: 'رحّال سفرة',
  short: 'الرحّال',
  role: 'يدلك على وجهتك الجاية',
  open: 'اسأل الرحّال',
  hello: 'وين ودك تروح؟',
  intro: 'قل لي ميزانيتك والجو اللي تحبه، وأرشح لك دول من سفرة.',
  guest: 'تقول له ميزانيتك والجو اللي تحبه، ويرشح لك دول تناسبك.',
  ask: 'أبي دولة جوها بارد…',
  busy: 'الرحّال يشوف الخريطة',
  starters: ['أبي جو بارد وطبيعة خضراء', 'وجهة حلوة لشهر العسل', 'دولة أكلها يستاهل السفر', 'أول سفرة لي مع العائلة، وين؟'],
  more: ['عطني غيرها', 'أبي دولة أقرب'],
);

class AgentPick {
  final String ref, name, meta, img;
  final Country? country;

  const AgentPick(this.ref, this.name, this.meta, this.img, {this.country});
}

class _AgentMsg {
  final bool mine;
  final String text;
  final List<AgentPick> picks;
  final VoidCallback? retry; // رسالة خطأ معها زر إعادة

  const _AgentMsg(this.mine, this.text, {this.picks = const [], this.retry});
}

/// محادثة المساعد: تبقى موجودة لو قفلت النافذة، وتوصل الردود حتى وهي مقفلة
class AgentTalk extends ChangeNotifier {
  final SfAgent agent;
  final http.Client client;

  AgentTalk(this.agent, {http.Client? client}) : client = client ?? http.Client();

  static final Map<String, AgentTalk> _open = {};
  static String _owner = '';

  /// محادثة لكل مساعد، وتنمسح لو تغيّر الحساب
  static AgentTalk of(SfAgent agent, String email) {
    if (_owner != email) {
      for (final t in _open.values) {
        t.fresh();
      }
      _owner = email;
    }
    return _open[agent.type] ??= AgentTalk(agent);
  }

  final List<_AgentMsg> _messages = [];
  bool busy = false;
  String waitText = '';
  int _session = 0;

  bool get isEmpty => _messages.isEmpty;

  void fresh() {
    _session++; // أي رد جاي من المحادثة القديمة ينترك
    _messages.clear();
    busy = false;
    notifyListeners();
  }

  /// لو Gemini كتب تنسيق (** أو # أو شرطات) نشيله عشان يطلع النص نظيف
  static String cleanReply(String t) => t
      .replaceAll(RegExp(r'\*\*|__|`'), '')
      .replaceAll(RegExp(r'^\s*#+\s*', multiLine: true), '')
      .replaceAll(RegExp(r'^\s*[-*•]\s+', multiLine: true), '')
      .replaceAll(RegExp(r'^\s*-{3,}\s*$', multiLine: true), '')
      .replaceAll(RegExp(r'\n{3,}'), '\n\n')
      .trim();

  static final _symbols = RegExp(r'[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]', unicode: true);
  static String _plain(String? t) => (t ?? '').replaceAll(_symbols, '').replaceAll(RegExp(r'\s+'), ' ').trim();

  /// كل اللي يقدر المساعد يرشحه: محتوى الموقع المفتوح بس
  Future<Map<String, AgentPick>> _catalog() async {
    if (agent.type == 'traveler') {
      return {
        for (final c in await cachedCountries())
          if (c.isActive && c.slug.isNotEmpty) c.slug: AgentPick(c.slug, c.name, c.continent, c.imageUrl, country: c),
      };
    }
    final chef = agent.type == 'chef';
    final cards = await SiteContent.cards(chef ? 'recipe' : 'event');
    final hidden = {for (final h in await hiddenCountryNames()) SiteContent.plainCountry(h)};
    return {
      for (final e in cards.entries)
        if (!hidden.contains(SiteContent.plainCountry(e.value['country'] ?? '')))
          e.key: AgentPick(
            e.key,
            _plain(e.value['title']),
            [_plain(e.value['country']), if (!chef) _plain(e.value['date'])].where((x) => x.isNotEmpty).join(' · '),
            resolveImageUrl(e.value['img'] ?? ''),
          ),
    };
  }

  Future<void> send(String raw, String email) async {
    final text = raw.trim();
    if (text.isEmpty || busy) return;
    final past = _messages.where((m) => m.retry == null).toList();
    final history = [
      for (final m in past.skip(max(0, past.length - 8)))
        {'role': m.mine ? 'user' : 'bot', 'text': m.text, if (!m.mine) 'picks': [for (final p in m.picks) p.ref]},
    ];
    _messages.removeWhere((m) => m.retry != null);
    _messages.add(_AgentMsg(true, text));
    await _ask(text, email, history, 1);
  }

  Future<void> _ask(String text, String email, List<Map<String, Object>> history, int tries) async {
    final mine = _session;
    busy = true;
    waitText = agent.busy;
    notifyListeners();

    var error = '';
    int? wait = 0; // متى يقدر يعيد (null = الإعادة ما تفيد، مثل الحد اليومي)
    Map? data;
    var catalog = <String, AgentPick>{};
    for (var n = 1; ; n++) {
      try {
        catalog = await _catalog();
        final res = await client
            .post(
              Uri.parse('$_kAiApi/api/chat'),
              headers: await UserSession.authHeaders(json: true),
              body: jsonEncode({
                'message': text,
                'agent_type': agent.type,
                'user_email': email,
                'catalog': [for (final p in catalog.values) {'ref': p.ref, 'name': p.name, 'meta': p.meta}],
                'history': history,
              }),
            )
            .timeout(const Duration(seconds: 75));
        Map out = const {};
        try {
          final d = jsonDecode(utf8.decode(res.bodyBytes));
          if (d is Map) out = d;
        } catch (_) {}
        if (res.statusCode == 200 && (out['status'] == 'success' || out['status'] == 'unauthorized')) {
          data = out;
          break;
        }
        final detail = out['detail'] is String ? '${out['detail']}' : '${out['reply'] ?? ''}';
        error = detail.isEmpty ? 'صار خطأ وما وصل الرد' : detail;
        final secs = RegExp(r'(\d+)\s*ثانية').firstMatch(detail)?[1];
        wait = res.statusCode == 200 || res.statusCode >= 500
            ? 0
            : res.statusCode == 429 && secs != null
                ? int.parse(secs)
                : null;
      } catch (_) {
        error = 'ما قدرنا نوصل للسيرفر، تأكد من اتصالك';
        wait = 0;
      }
      if (mine != _session) return;
      if (wait != 0 || n >= tries) break;
      waitText = 'لسه فيه ضغط، أحاول مرة ثانية';
      notifyListeners();
      await Future.delayed(Duration(milliseconds: 2500 * n));
      if (mine != _session) return;
    }
    if (mine != _session) return;
    busy = false;

    if (data == null) {
      final again = wait == null
          ? null
          : () {
              _messages.removeWhere((m) => m.retry != null);
              _ask(text, email, history, 3);
            };
      _messages.add(_AgentMsg(false, wait != null && wait > 0 ? '$error، جرّب بعد $wait ثانية' : error, retry: again ?? () {}));
      canRetry = again != null;
    } else {
      final picks = [
        for (final p in data['picks'] as List? ?? const [])
          if (p is Map && catalog['${p['ref']}'] != null) catalog['${p['ref']}']!,
      ];
      final reply = cleanReply('${data['reply'] ?? ''}');
      _messages.add(_AgentMsg(false, reply.isEmpty ? 'سجّل دخولك أول' : reply, picks: picks));
    }
    notifyListeners();
  }

  /// آخر خطأ تفيد فيه الإعادة؟
  bool canRetry = false;
}

/// يحط زر المساعد فوق صفحة القسم
class SfAgentLayer extends StatefulWidget {
  final SfAgent agent;
  final Widget child;

  const SfAgentLayer({super.key, required this.agent, required this.child});

  @override
  State<SfAgentLayer> createState() => _SfAgentLayerState();
}

class _SfAgentLayerState extends State<SfAgentLayer> {
  bool _small = false; // اسم المساعد يطلع بالبداية، ويختفي أول ما ينزل بالصفحة

  Future<void> _open() async {
    final email = await UserSession.isLoggedIn() ? await UserSession.getUserEmail() ?? '' : '';
    if (!mounted) return;
    final result = await showModalBottomSheet<Object>(
      context: context,
      useRootNavigator: true,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      barrierColor: const Color(0x99100628),
      builder: (_) => AgentSheet(talk: AgentTalk.of(widget.agent, email), email: email),
    );
    if (!mounted) return;
    if (result == 'login') {
      await Navigator.of(context, rootNavigator: true).push(MaterialPageRoute(builder: (_) => const LoginScreen()));
      UserSession.changes.value++;
      if (mounted && await UserSession.isLoggedIn() && mounted) _open();
    } else if (result is AgentPick) {
      final country = result.country;
      if (country != null) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => CountryDetailsScreen(country: country)));
      } else {
        openSiteCard(context, widget.agent.type == 'chef' ? 'recipe' : 'event', result.ref);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Stack(children: [
      Positioned.fill(
        child: NotificationListener<ScrollNotification>(
          onNotification: (n) {
            if (!_small && n.metrics.axis == Axis.vertical && n.metrics.pixels > 40) setState(() => _small = true);
            return false;
          },
          child: widget.child,
        ),
      ),
      PositionedDirectional(start: 16, bottom: 16, child: _button()),
    ]);
  }

  Widget _button() {
    return Semantics(
      button: true,
      label: widget.agent.open,
      excludeSemantics: true,
      child: GestureDetector(
        onTap: _open,
        child: Container(
          height: 56,
          decoration: BoxDecoration(
            color: AppColors.accent,
            borderRadius: BorderRadius.circular(19),
            boxShadow: const [
              BoxShadow(color: Color(0x99100628), blurRadius: 34, offset: Offset(0, 14), spreadRadius: -10),
            ],
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            SizedBox(
              width: 60,
              height: 56,
              child: OverflowBox(
                maxWidth: 76,
                maxHeight: 76,
                alignment: Alignment.bottomCenter,
                child: _AgentFace(widget.agent.face('main'), 76),
              ),
            ),
            AnimatedSize(
              duration: const Duration(milliseconds: 260),
              curve: Curves.easeOut,
              child: _small
                  ? const SizedBox(height: 56)
                  : Padding(
                      padding: const EdgeInsetsDirectional.only(end: 20),
                      child: Text(widget.agent.open,
                          style: AppText.sans(size: 16, weight: FontWeight.w700, color: AppColors.ink)),
                    ),
            ),
          ]),
        ),
      ),
    );
  }
}

class _AgentFace extends StatelessWidget {
  final String url;
  final double size;

  const _AgentFace(this.url, this.size, {super.key});

  @override
  Widget build(BuildContext context) => Image(
        image: CachedNetworkImageProvider(url),
        width: size,
        height: size,
        fit: BoxFit.contain,
        alignment: Alignment.bottomCenter,
        gaplessPlayback: true,
        excludeFromSemantics: true,
        errorBuilder: (_, _, _) => SizedBox(width: size, height: size),
      );
}

/// نافذة المحادثة. ترجّع [AgentPick] لو اختار اقتراح، أو 'login' لو يبي يسجل دخوله
class AgentSheet extends StatefulWidget {
  final AgentTalk talk;
  final String email;

  const AgentSheet({super.key, required this.talk, required this.email});

  @override
  State<AgentSheet> createState() => _AgentSheetState();
}

class _AgentSheetState extends State<AgentSheet> {
  final _input = TextEditingController();
  final _scroll = ScrollController();

  AgentTalk get talk => widget.talk;
  SfAgent get agent => widget.talk.agent;
  bool get _guest => widget.email.isEmpty;

  @override
  void initState() {
    super.initState();
    talk.addListener(_changed);
    _input.addListener(() => setState(() {}));
    _down(jump: true);
  }

  @override
  void dispose() {
    talk.removeListener(_changed);
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _changed() {
    if (!mounted) return;
    setState(() {});
    _down();
  }

  void _down({bool jump = false}) => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || !_scroll.hasClients) return;
        final to = _scroll.position.maxScrollExtent;
        jump || MediaQuery.of(context).disableAnimations
            ? _scroll.jumpTo(to)
            : _scroll.animateTo(to, duration: const Duration(milliseconds: 280), curve: Curves.easeOut);
      });

  Future<void> _send(String text) async {
    if (text.trim().isEmpty || talk.busy || _guest) return;
    if (!await AiConsent.ensure(context, chat: true) || !mounted) return;
    _input.clear();
    talk.send(text, widget.email);
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Padding(
        padding: EdgeInsets.fromLTRB(8, 52, 8, MediaQuery.viewInsetsOf(context).bottom + 8),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 640,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: pal.surface,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: pal.line),
              ),
              child: Material(
                type: MaterialType.transparency,
                child: Column(children: [
                  _header(),
                  Expanded(
                    child: talk.isEmpty
                        ? _hello(pal)
                        : ListView(
                            controller: _scroll,
                            padding: const EdgeInsets.fromLTRB(14, 18, 14, 18),
                            children: [
                              for (final (i, m) in talk._messages.indexed) _row(pal, m, i == talk._messages.length - 1),
                              if (talk.busy) _typing(pal),
                            ],
                          ),
                  ),
                  if (!_guest) _composer(pal),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }

  // الشخصية تطلع من فوق النافذة، وتفكر لما يجهز الرد
  Widget _header() {
    Widget action(IconData icon, String label, VoidCallback onTap) => IconButton(
          tooltip: label,
          onPressed: onTap,
          icon: Icon(icon, size: 21, color: AppColors.ink),
        );
    return SizedBox(
      height: 80,
      child: Stack(clipBehavior: Clip.none, children: [
        const Positioned.fill(
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: AppColors.accent,
              borderRadius: BorderRadius.vertical(top: Radius.circular(23)),
            ),
          ),
        ),
        PositionedDirectional(
          start: 2,
          bottom: 0,
          width: 124,
          height: 124,
          child: IgnorePointer(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 250),
              child: _AgentFace(key: ValueKey(talk.busy), agent.face(talk.busy ? 'thinking' : 'main'), 124),
            ),
          ),
        ),
        PositionedDirectional(
          start: 130,
          end: 8,
          top: 0,
          bottom: 0,
          child: Row(children: [
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(agent.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppText.sans(size: 18, weight: FontWeight.w700, color: AppColors.ink, height: 1.4)),
                  Text(agent.role,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: AppText.sans(size: 14, color: const Color(0xFF3A2200), height: 1.4)),
                ],
              ),
            ),
            if (!talk.isEmpty) action(Icons.add, 'محادثة جديدة', talk.fresh),
            action(Icons.close, 'إغلاق', () => Navigator.pop(context)),
          ]),
        ),
      ]),
    );
  }

  Widget _chip(AppPalette pal, String text, {bool wide = false}) => Material(
        color: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: pal.line, width: 1.5),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: () => _send(text),
          child: Container(
            width: wide ? double.infinity : null,
            constraints: BoxConstraints(minHeight: wide ? 50 : 44),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
            alignment: wide ? AlignmentDirectional.centerStart : null,
            child: Text(text, style: AppText.sans(size: 15, color: pal.ink)),
          ),
        ),
      );

  Widget _hello(AppPalette pal) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(18),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text(_guest ? 'سجّل دخولك وابدأ مع ${agent.short}' : agent.hello,
              style: AppText.sans(size: 24, weight: FontWeight.w700, color: pal.brand, height: 1.45)),
          const SizedBox(height: 6),
          Text(_guest ? agent.guest : agent.intro, style: AppText.sans(size: 16, color: pal.ink2, height: 1.7)),
          const SizedBox(height: 20),
          if (_guest)
            SfPrimaryButton(label: 'تسجيل الدخول', onPressed: () => Navigator.pop(context, 'login'))
          else
            for (final s in agent.starters) Padding(padding: const EdgeInsets.only(bottom: 8), child: _chip(pal, s, wide: true)),
        ]),
      ),
    );
  }

  Widget _bubble(Widget child, Color color, {required bool mine}) => Align(
        alignment: mine ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
        child: Container(
          constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.78),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadiusDirectional.only(
              topStart: Radius.circular(mine ? 18 : 6),
              topEnd: const Radius.circular(18),
              bottomStart: const Radius.circular(18),
              bottomEnd: Radius.circular(mine ? 6 : 18),
            ),
          ),
          child: child,
        ),
      );

  Widget _row(AppPalette pal, _AgentMsg m, bool last) {
    final failed = m.retry != null;
    final color = m.mine
        ? (pal.isDark ? const Color(0xFF5530B8) : AppColors.brand)
        : failed
            ? AppColors.accent.withValues(alpha: 0.16)
            : pal.surface2;
    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Semantics(
          liveRegion: last && !m.mine,
          child: _bubble(
            SelectableText(
              sfMoney(context, m.text),
              style: AppText.sans(size: 16, color: m.mine ? Colors.white : pal.ink, height: 1.75),
            ),
            color,
            mine: m.mine,
          ),
        ),
        if (failed && talk.canRetry) ...[
          const SizedBox(height: 10),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: OutlinedButton.icon(
              onPressed: m.retry,
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(0, 46),
                side: const BorderSide(color: AppColors.accent, width: 1.5),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              ),
              icon: Icon(Icons.refresh, size: 19, color: pal.accentInk),
              label: Text('حاول مرة ثانية', style: AppText.sans(size: 15, weight: FontWeight.w700, color: pal.ink)),
            ),
          ),
        ],
        if (!m.mine && !failed)
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: TextButton.icon(
              onPressed: () => reportAi(context, source: agent.name, content: m.text),
              style: TextButton.styleFrom(minimumSize: const Size(0, 44), padding: const EdgeInsets.symmetric(horizontal: 8)),
              icon: Icon(Icons.flag_outlined, size: 17, color: pal.ink3),
              label: Text('بلّغ عن الرد', style: AppText.sans(size: 13, color: pal.ink3)),
            ),
          ),
        for (final p in m.picks) Padding(padding: const EdgeInsets.only(top: 8), child: _pick(pal, p)),
        if (last && m.picks.isNotEmpty) ...[
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [for (final t in agent.more) _chip(pal, t)]),
        ],
      ]),
    );
  }

  Widget _pick(AppPalette pal, AgentPick p) {
    final names = p.name.split(RegExp(r'\s+[–-]\s+'));
    return Material(
      color: pal.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: pal.line, width: 1.5),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => Navigator.pop(context, p),
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Row(children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: SizedBox(width: 68, height: 68, child: SfPhoto(url: sfThumb(p.img, 240))),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(names.first,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: AppText.sans(size: 16, weight: FontWeight.w600, color: pal.ink, height: 1.45)),
                Text(p.meta.isNotEmpty ? p.meta : names.skip(1).join(' '),
                    maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.sans(size: 14, color: pal.ink3)),
              ]),
            ),
            Icon(Icons.chevron_right, size: 22, color: pal.accentInk),
          ]),
        ),
      ),
    );
  }

  Widget _typing(AppPalette pal) => _bubble(
        Row(mainAxisSize: MainAxisSize.min, children: [
          const SizedBox(
            width: 16,
            height: 16,
            child: CircularProgressIndicator(strokeWidth: 2.2, color: AppColors.accent),
          ),
          const SizedBox(width: 10),
          Flexible(child: Text(talk.waitText, style: AppText.sans(size: 15, color: pal.ink2))),
        ]),
        pal.surface2,
        mine: false,
      );

  Widget _composer(AppPalette pal) {
    final can = !talk.busy && _input.text.trim().isNotEmpty;
    return Container(
      margin: const EdgeInsets.fromLTRB(10, 0, 10, 10),
      padding: const EdgeInsetsDirectional.fromSTEB(16, 6, 6, 6),
      decoration: BoxDecoration(
        color: pal.surface2,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: pal.line, width: 1.5),
      ),
      child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
        Expanded(
          child: TextField(
            controller: _input,
            minLines: 1,
            maxLines: 4,
            maxLength: 1000,
            textInputAction: TextInputAction.send,
            onSubmitted: _send,
            style: AppText.sans(size: 16, color: pal.ink),
            decoration: InputDecoration(
              counterText: '',
              isDense: true,
              filled: false,
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              contentPadding: const EdgeInsets.symmetric(vertical: 10),
              hintText: agent.ask,
              hintStyle: AppText.sans(size: 16, color: pal.ink3),
            ),
          ),
        ),
        const SizedBox(width: 8),
        Semantics(
          button: true,
          enabled: can,
          label: 'إرسال',
          excludeSemantics: true,
          child: Opacity(
            opacity: can ? 1 : 0.35,
            child: Material(
              color: AppColors.accent,
              borderRadius: BorderRadius.circular(14),
              child: InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: can ? () => _send(_input.text) : null,
                child: const SizedBox(
                  width: 44,
                  height: 44,
                  child: Icon(Icons.arrow_upward, size: 21, color: AppColors.ink),
                ),
              ),
            ),
          ),
        ),
      ]),
    );
  }
}
