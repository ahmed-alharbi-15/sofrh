import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';
import 'image_url.dart';
import 'countries_screen.dart' show hiddenCountryNames;

String normalizeArabicText(String text) {
  return text
      .replaceAll(RegExp(r'[أإآا]'), 'ا')
      .replaceAll(RegExp(r'[ةه]'), 'ه')
      .replaceAll(RegExp(r'[يىئ]'), 'ي')
      .replaceAll(RegExp(r'[ؤو]'), 'و')
      .replaceAll(RegExp(r'[\u064B-\u065F]'), '');
}

class RecipeItem {
  final String title;
  final String category;
  final String imageUrl;
  final String country;

  const RecipeItem({
    required this.title,
    required this.category,
    required this.imageUrl,
    required this.country,
  });

  factory RecipeItem.fromJson(Map<String, dynamic> json) {
    return RecipeItem(
      title: json['title'] ?? '',
      category: json['category'] ?? '',
      imageUrl: resolveImageUrl((json['image_url'] ?? '').toString()),
      country: json['country'] ?? '',
    );
  }
}

Future<List<RecipeItem>> fetchRecipes() async {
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
      return items
          .where((item) => !hidden.contains(normalizeArabicText(item.country.trim())))
          .toList();
    });
  }

  @override
  Widget build(BuildContext context) {
    final labels = _categories.keys.toList();
    final values = _categories.values.toList();

    return Scaffold(
      body: FutureBuilder<List<RecipeItem>>(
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
                  padding: const EdgeInsets.fromLTRB(18, 0, 18, 36),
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
    );
  }
}

class RecipeCard extends StatelessWidget {
  final RecipeItem recipe;

  const RecipeCard({super.key, required this.recipe});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Container(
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
              child: SfPhoto(url: recipe.imageUrl),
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
    );
  }
}
