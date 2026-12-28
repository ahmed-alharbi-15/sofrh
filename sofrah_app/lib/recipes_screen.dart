import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';
import 'image_url.dart';
import 'countries_screen.dart' show hiddenCountryNames;
import 'country_details_screen.dart' show SfCountryGo;
import 'favorites_service.dart' show SiteContent;
import 'favorites_store.dart' show FavoriteBookmark;
import 'trip_planner_screen.dart' show SfAgentLayer, kChefAgent;

String normalizeArabicText(String text) {
  return text
      .replaceAll(RegExp(r'[أإآا]'), 'ا')
      .replaceAll(RegExp(r'[ةه]'), 'ه')
      .replaceAll(RegExp(r'[يىئ]'), 'ي')
      .replaceAll(RegExp(r'[ؤو]'), 'و')
      .replaceAll(RegExp(r'[\u064B-\u065F]'), '');
}

class RecipeItem {
  final int id;
  final String title;
  final String category;
  final String imageUrl;
  final String country;
  final String ref; // معرّف الوصفة في الموقع (لو معروف)

  const RecipeItem({
    this.id = 0,
    this.ref = '',
    required this.title,
    required this.category,
    required this.imageUrl,
    required this.country,
  });

  /// من بطاقة صفحة الوصفات في الموقع
  factory RecipeItem.fromSite(String ref, Map<String, String> d) => RecipeItem(
        ref: ref,
        title: d['title'] ?? '',
        category: d['region'] ?? '',
        imageUrl: resolveImageUrl(d['img'] ?? ''),
        country: SiteContent.countryLabel(d['country'] ?? ''),
      );

  factory RecipeItem.fromJson(Map<String, dynamic> json) {
    return RecipeItem(
      id: int.tryParse('${json['id'] ?? ''}') ?? 0,
      title: json['title'] ?? '',
      category: json['category'] ?? '',
      imageUrl: resolveImageUrl((json['image_url'] ?? '').toString()),
      country: json['country'] ?? '',
    );
  }
}

/// من صفحة الموقع نفسها، فأي صورة أو تعديل هناك يطلع هنا. الباك إند احتياط، ولما ينضاف شي من لوحة التحكم.
Future<List<RecipeItem>> fetchRecipes() async {
  final Map<String, Map<String, String>> cards;
  try {
    cards = await SiteContent.cards('recipe');
  } catch (_) {
    return _fetchDbRecipes();
  }
  if (cards.isEmpty) return _fetchDbRecipes();
  final items = [for (final c in cards.entries) RecipeItem.fromSite(c.key, c.value)];
  final added = await SiteContent.addedIds('recipes');
  if (added.isEmpty) return items;
  try {
    return [...(await _fetchDbRecipes()).where((x) => added.contains(x.id)), ...items];
  } catch (_) {
    return items;
  }
}

Future<List<RecipeItem>> _fetchDbRecipes() async {
  final response = await http.get(
    Uri.parse('https://sofrh-1.onrender.com/recipes'),
  );

  if (response.statusCode == 200) {
    final List<dynamic> data = jsonDecode(utf8.decode(response.bodyBytes));
    return data.map((item) => RecipeItem.fromJson(item)).toList();
  } else {
    throw Exception('فشل تحميل الوصفات');
  }
}

class RecipesScreen extends StatefulWidget {
  const RecipesScreen({super.key});

  @override
  State<RecipesScreen> createState() => _RecipesScreenState();
}

class _RecipesScreenState extends State<RecipesScreen> {
  String _searchQuery = '';
  String _selectedCategory = 'الكل';

  final Map<String, String> _categories = {
    'الكل': 'الكل',
    'رئيسية': 'main-foods',
    'حلويات': 'sweets',
    'سناكات': 'snacks',
  };

  late Future<List<RecipeItem>> _recipesFuture;

  @override
  void initState() {
    super.initState();
    _recipesFuture = Future.wait([
      fetchRecipes(),
      hiddenCountryNames(),
    ]).then((results) {
      final items = results[0] as List<RecipeItem>;
      final hidden = results[1] as Set<String>;
      if (hidden.isEmpty) return items;
      final keys = {for (final h in hidden) SiteContent.countryKey(h)};
      return items.where((item) => !keys.contains(SiteContent.countryKey(item.country))).toList();
    });
  }

  @override
  Widget build(BuildContext context) {
    final labels = _categories.keys.toList();
    final values = _categories.values.toList();

    return Scaffold(
      body: SfAgentLayer(
        agent: kChefAgent,
        child: FutureBuilder<List<RecipeItem>>(
        future: _recipesFuture,
        builder: (context, snapshot) {
          final all = snapshot.data ?? [];
          final filtered = all.where((recipe) {
            final query = normalizeArabicText(_searchQuery);
            final matchesSearch = normalizeArabicText(recipe.title).contains(query) ||
                normalizeArabicText(recipe.country).contains(query);
            final matchesCategory = _selectedCategory == 'الكل' ||
                recipe.category == _selectedCategory;
            return matchesSearch && matchesCategory;
          }).toList();

          Widget? message;
          if (snapshot.connectionState == ConnectionState.waiting) {
            message = const SfMessage('نجهّز لك الوصفات…', loading: true);
          } else if (snapshot.hasError) {
            message = const SfMessage('تعذر تحميل الوصفات. تأكد من الإنترنت وجرّب مرة ثانية.');
          } else if (filtered.isEmpty) {
            message = const SfMessage('ما لقينا وصفة بهالاسم. جرّب كلمة ثانية.');
          }

          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: SfPageHero(
                  image: '${kSiteImg}Yemeni%20Mandi.jpeg',
                  eyebrow: 'الوصفات / ${all.isEmpty ? '1,150+' : all.length}',
                  title: 'نكهات من مطابخ العالم',
                  subtitle: 'وصفات من كل الدول، بمقادير شخص واحد وخطوات واضحة.',
                  searchHint: 'ابحث عن وصفة أو دولة',
                  onSearch: (value) => setState(() => _searchQuery = value),
                ),
              ),
              SliverToBoxAdapter(
                child: SfFilterChips(
                  labels: labels,
                  selected: values.indexOf(_selectedCategory),
                  onSelect: (i) => setState(() => _selectedCategory = values[i]),
                ),
              ),
              const SliverToBoxAdapter(child: SizedBox(height: 20)),
              if (message != null)
                SliverToBoxAdapter(child: message)
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(18, 0, 18, 100),
                  sliver: SliverGrid(
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      mainAxisSpacing: 12,
                      crossAxisSpacing: 12,
                      mainAxisExtent: 222,
                    ),
                    delegate: SliverChildBuilderDelegate(
                      (context, index) => RecipeCard(recipe: filtered[index]),
                      childCount: filtered.length,
                    ),
                  ),
                ),
            ],
          );
        },
      ),
      ),
    );
  }
}

class RecipeCard extends StatelessWidget {
  final RecipeItem recipe;

  const RecipeCard({super.key, required this.recipe});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => openRecipeDetails(context, recipe),
      child: Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: pal.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: pal.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            height: 110,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: SfPhoto(url: sfThumb(recipe.imageUrl, 480)),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(4, 10, 4, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (recipe.country.isNotEmpty) ...[
                  SfTag(recipe.country),
                  const SizedBox(height: 6),
                ],
                Text(
                  recipe.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: AppText.sans(
                    size: 14,
                    weight: FontWeight.w600,
                    color: pal.brand,
                    height: 1.45,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
    );
  }
}

// ─────────────────────────────────────────────────────────────
// صفحة الوصفة
// ─────────────────────────────────────────────────────────────

/// يقسم نص مفصول بـ | إلى مجموعات (مثل: اسم|كمية|وحدة).
/// لو العدد ما ينقسم صح، يرجع كل قطعة لحالها.
List<List<String>> splitPipeGroups(String raw, int size) {
  final parts = raw.split('|').map((e) => e.trim()).toList();
  if (raw.trim().isEmpty) return [];
  if (parts.length >= size && parts.length % size == 0) {
    final out = <List<String>>[];
    for (var i = 0; i < parts.length; i += size) {
      final g = parts.sublist(i, i + size);
      if (g.first.isNotEmpty) out.add(g);
    }
    return out;
  }
  return parts.where((e) => e.isNotEmpty).map((e) => [e]).toList();
}

class RecipeDetails {
  final String ingredients;
  final String spices;
  final String sauces;
  final String steps;

  const RecipeDetails({
    this.ingredients = '',
    this.spices = '',
    this.sauces = '',
    this.steps = '',
  });

  factory RecipeDetails.fromSite(Map<String, String> d) => RecipeDetails(
        ingredients: d['ingredients'] ?? '',
        spices: d['spices'] ?? '',
        sauces: d['sauces'] ?? '',
        steps: d['steps'] ?? '',
      );
}

Future<RecipeDetails> fetchRecipeDetails(int id) async {
  final response = await http
      .get(Uri.parse('https://sofrh-1.onrender.com/recipes/$id'))
      .timeout(const Duration(seconds: 30));
  if (response.statusCode != 200) throw Exception('فشل تحميل الوصفة');
  final j = jsonDecode(utf8.decode(response.bodyBytes)) as Map<String, dynamic>;
  return RecipeDetails(
    ingredients: '${j['ingredients'] ?? ''}',
    spices: '${j['spices'] ?? ''}',
    sauces: '${j['sauces'] ?? ''}',
    steps: '${j['steps'] ?? ''}',
  );
}

void openRecipeDetails(BuildContext context, RecipeItem recipe) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => RecipeDetailsScreen(recipe: recipe)),
  );
}

class RecipeDetailsScreen extends StatefulWidget {
  final RecipeItem recipe;
  final RecipeDetails? details; // جاهزة لو فتحناها من بطاقة الموقع

  const RecipeDetailsScreen({super.key, required this.recipe, this.details});

  /// من بطاقة صفحة الوصفات في الموقع
  RecipeDetailsScreen.fromSite(String ref, Map<String, String> d, {super.key})
      : recipe = RecipeItem.fromSite(ref, d),
        details = RecipeDetails.fromSite(d);

  @override
  State<RecipeDetailsScreen> createState() => _RecipeDetailsScreenState();
}

class _RecipeDetailsScreenState extends State<RecipeDetailsScreen> {
  late final Future<RecipeDetails> _future;
  late final Future<String?> _ref;

  // الكمية (مثل الموقع): تضرب المقادير الرقمية، من 1 إلى 100
  int _servings = 1;
  final TextEditingController _servCtrl = TextEditingController(text: '1');

  @override
  void dispose() {
    _servCtrl.dispose();
    super.dispose();
  }

  void _setServings(int n, {bool fromField = false}) {
    final v = n.clamp(1, 100);
    setState(() => _servings = v);
    if (!fromField || '$v' != _servCtrl.text) {
      _servCtrl.text = '$v';
      _servCtrl.selection = TextSelection.collapsed(offset: _servCtrl.text.length);
    }
  }

  /// يضرب الكمية لو كانت رقم (يقبل 0.5 و ½)، وإلا يرجعها زي ما هي
  String _scaleQty(String qty) {
    if (_servings == 1) return qty;
    final cleaned = qty.trim().replaceAll('½', '0.5').replaceAll('¼', '0.25').replaceAll('٫', '.');
    final n = double.tryParse(cleaned);
    if (n == null) return qty;
    final v = n * _servings;
    return v == v.roundToDouble() ? v.toInt().toString() : v.toStringAsFixed(2).replaceFirst(RegExp(r'\.?0+$'), '');
  }

  Widget _servingsBox(AppPalette pal) {
    Widget btn(String t, VoidCallback onTap) => Material(
          color: pal.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(10),
            side: BorderSide(color: pal.line, width: 1.5),
          ),
          child: InkWell(
            borderRadius: BorderRadius.circular(10),
            onTap: onTap,
            child: SizedBox(
              width: 38,
              height: 38,
              child: Center(child: Text(t, style: AppText.sans(size: 18, weight: FontWeight.w700, color: pal.brand))),
            ),
          ),
        );
    return Padding(
      padding: const EdgeInsets.only(top: 24),
      child: Align(
        alignment: AlignmentDirectional.centerStart,
        child: Container(
          padding: const EdgeInsetsDirectional.fromSTEB(14, 6, 6, 6),
          decoration: BoxDecoration(color: pal.surface2, borderRadius: BorderRadius.circular(12)),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('الكمية:', style: AppText.sans(size: 14, weight: FontWeight.w600, color: pal.ink2)),
              const SizedBox(width: 10),
              btn('−', () => _setServings(_servings - 1)),
              const SizedBox(width: 8),
              SizedBox(
                width: 58,
                height: 38,
                child: TextField(
                  controller: _servCtrl,
                  textAlign: TextAlign.center,
                  keyboardType: TextInputType.number,
                  textInputAction: TextInputAction.done,
                  inputFormatters: [
                    FilteringTextInputFormatter.digitsOnly,
                    LengthLimitingTextInputFormatter(3),
                  ],
                  style: AppText.mono(size: 16, weight: FontWeight.w600, color: pal.ink),
                  decoration: InputDecoration(
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 9),
                    filled: true,
                    fillColor: pal.surface,
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                      borderSide: BorderSide(color: pal.line, width: 1.5),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                      borderSide: const BorderSide(color: Color(0xFFF28500), width: 1.5),
                    ),
                  ),
                  onChanged: (v) {
                    final n = int.tryParse(v);
                    if (n != null && n >= 1) _setServings(n, fromField: true);
                  },
                  onSubmitted: (v) => _setServings(int.tryParse(v) ?? 1),
                  onTapOutside: (_) {
                    FocusManager.instance.primaryFocus?.unfocus();
                    if ((int.tryParse(_servCtrl.text) ?? 0) < 1) _setServings(1);
                  },
                ),
              ),
              const SizedBox(width: 8),
              btn('+', () => _setServings(_servings + 1)),
            ],
          ),
        ),
      ),
    );
  }

  static const Map<String, String> _categoryNames = {
    'main-foods': 'طبق رئيسي',
    'sweets': 'حلويات',
    'snacks': 'سناكات',
  };

  @override
  void initState() {
    super.initState();
    final r = widget.recipe;
    _ref = r.ref.isNotEmpty ? Future.value(r.ref) : SiteContent.refFor('recipe', r.title, r.country);
    _future = widget.details != null
        ? Future.value(widget.details)
        : r.id == 0
            ? SiteContent.cards('recipe').then((all) => RecipeDetails.fromSite(all[r.ref]!))
            : fetchRecipeDetails(r.id);
  }

  Widget _list(String title, List<List<String>> rows, AppPalette pal, {bool scale = false}) {
    if (rows.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: AppText.h3(pal.brand)),
          const SizedBox(height: 10),
          Container(
            decoration: BoxDecoration(
              color: pal.surface,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: pal.line),
            ),
            child: Column(
              children: [
                for (var i = 0; i < rows.length; i++)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    decoration: BoxDecoration(
                      border: i == rows.length - 1
                          ? null
                          : Border(bottom: BorderSide(color: pal.line)),
                    ),
                    child: Row(
                      children: [
                        Expanded(child: Text(rows[i][0], style: AppText.body(pal.ink))),
                        if (rows[i].length > 1)
                          Text(
                            [
                              if (rows[i].length > 1) scale ? _scaleQty(rows[i][1]) : rows[i][1],
                              ...rows[i].skip(2),
                            ].where((e) => e.isNotEmpty).join(' '),
                            style: AppText.sans(size: 13, weight: FontWeight.w600, color: pal.accentInk),
                          ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _steps(String raw, AppPalette pal) {
    final steps = raw.split('|').map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
    if (steps.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(top: 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('طريقة التحضير', style: AppText.h3(pal.brand)),
          const SizedBox(height: 12),
          for (var i = 0; i < steps.length; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 28,
                    height: 28,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(color: pal.tint, borderRadius: BorderRadius.circular(8)),
                    child: Text('${i + 1}', style: AppText.mono(size: 13, weight: FontWeight.w700, color: pal.brand)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(child: Text(steps[i], style: AppText.body(pal.ink2))),
                ],
              ),
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final r = widget.recipe;
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        body: ListView(
          padding: EdgeInsets.zero,
          children: [
            SfPageHero(
              image: r.imageUrl,
              thumb: sfThumb(r.imageUrl, 480),
              underNav: !SfHeroBar.isStandalone(context),
              leading: SfHeroBar(
                trailing: FavoriteBookmark(type: 'recipe', id: _ref, name: r.title, img: r.imageUrl),
              ),
              eyebrow: r.country.isEmpty ? 'وصفة' : 'وصفة — ${r.country}',
              title: r.title,
              subtitle: _categoryNames[r.category] ?? '',
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 0, 18, 40),
              child: FutureBuilder<RecipeDetails>(
                future: _future,
                builder: (context, snap) {
                  if (snap.connectionState == ConnectionState.waiting) {
                    return const Padding(
                      padding: EdgeInsets.only(top: 28),
                      child: SfMessage('نجهّز لك الوصفة…', loading: true),
                    );
                  }
                  if (snap.hasError || snap.data == null) {
                    return const Padding(
                      padding: EdgeInsets.only(top: 28),
                      child: SfMessage('تعذر تحميل تفاصيل الوصفة. جرّب مرة ثانية.'),
                    );
                  }
                  final d = snap.data!;
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // مثل الموقع: الكمية تظهر للأطباق الرئيسية بس
                      if (widget.recipe.category == 'main-foods') _servingsBox(pal),
                      _list('المكونات', splitPipeGroups(d.ingredients, 3), pal, scale: true),
                      _list('البهارات', splitPipeGroups(d.spices, 3), pal, scale: true),
                      _list('الصوصات', splitPipeGroups(d.sauces, 3), pal),
                      _steps(d.steps, pal),
                      SfCountryGo(r.country),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
