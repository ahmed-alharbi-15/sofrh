import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';
import 'image_url.dart';
import 'countries_screen.dart' show hiddenCountryNames;

String normalizeArabic(String text) {
  return text
      .replaceAll(RegExp(r'[أإآا]'), 'ا')
      .replaceAll(RegExp(r'[ةه]'), 'ه')
      .replaceAll(RegExp(r'[يىئ]'), 'ي')
      .replaceAll(RegExp(r'[ؤو]'), 'و')
      .replaceAll(RegExp(r'[\u064B-\u065F]'), '');
}

class EventItem {
  final String title;
  final String category;
  final String description;
  final String dateInfo;
  final String imageUrl;
  final String country;

  const EventItem({
    required this.title,
    required this.category,
    required this.description,
    required this.dateInfo,
    required this.imageUrl,
    required this.country,
  });

  factory EventItem.fromJson(Map<String, dynamic> json) {
    return EventItem(
      title: json['title'] ?? '',
      category: json['category'] ?? '',
      description: json['description'] ?? '',
      dateInfo: json['date_info'] ?? '',
      imageUrl: resolveImageUrl((json['image_url'] ?? '').toString()),
      country: json['country'] ?? '',
    );
  }
}

Future<List<EventItem>> fetchEvents() async {
  final response = await http.get(
    Uri.parse('https://sofrh-1.onrender.com/events'),
  );

  if (response.statusCode == 200) {
    final List<dynamic> data = jsonDecode(utf8.decode(response.bodyBytes));
    return data.map((item) => EventItem.fromJson(item)).toList();
  } else {
    throw Exception('فشل تحميل الفعاليات');
  }
}

class EventsScreen extends StatefulWidget {
  const EventsScreen({super.key});

  @override
  State<EventsScreen> createState() => _EventsScreenState();
}

class _EventsScreenState extends State<EventsScreen> {
  String _searchQuery = '';
  String _selectedCategory = 'الكل';

  final Map<String, String> _categories = {
    'الكل': 'الكل',
    'شواطئ وبحار': 'Beaches&seas',
    'سفاري وجبال': 'Safari&mountains',
    'فعاليات ومنتجعات': 'evnents&resorts',
    'متاحف ومعالم': 'Museums and landmarks',
    'مهرجانات ثقافية': 'cultural',
    'مطاعم ومقاهي': 'food&cafe',
  };

  late Future<List<EventItem>> _eventsFuture;

  @override
  void initState() {
    super.initState();
    _eventsFuture = Future.wait([
      fetchEvents(),
      hiddenCountryNames(),
    ]).then((results) {
      final items = results[0] as List<EventItem>;
      final hidden = results[1] as Set<String>;
      if (hidden.isEmpty) return items;
      return items
          .where((item) => !hidden.contains(normalizeArabic(item.country.trim())))
          .toList();
    });
  }

  @override
  Widget build(BuildContext context) {
    final labels = _categories.keys.toList();
    final values = _categories.values.toList();

    return Scaffold(
      body: FutureBuilder<List<EventItem>>(
        future: _eventsFuture,
        builder: (context, snapshot) {
          final all = snapshot.data ?? [];
          final filtered = all.where((event) {
            final query = normalizeArabic(_searchQuery);
            final matchesSearch = normalizeArabic(event.title).contains(query) ||
                normalizeArabic(event.country).contains(query);
            final matchesCategory = _selectedCategory == 'الكل' ||
                event.category == _selectedCategory;
            return matchesSearch && matchesCategory;
          }).toList();

          Widget? message;
          if (snapshot.connectionState == ConnectionState.waiting) {
            message = const SfMessage('نجهّز لك الفعاليات…', loading: true);
          } else if (snapshot.hasError) {
            message = const SfMessage('تعذر تحميل الفعاليات. تأكد من الإنترنت وجرّب مرة ثانية.');
          } else if (filtered.isEmpty) {
            message = const SfMessage('ما فيه فعاليات تطابق بحثك. جرّب فئة ثانية.');
          }

          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: SfPageHero(
                  image: '${kSiteImg}Hanami.jpg',
                  eyebrow: 'الفعاليات / ${all.isEmpty ? '1,160+' : all.length}',
                  title: 'مواسم وتجارب حول العالم',
                  subtitle: 'مهرجانات وشواطئ وسفاري ومتاحف، ومعها التكلفة التقديرية بالريال.',
                  searchHint: 'ابحث عن فعالية أو دولة',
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
                  sliver: SliverList.separated(
                    itemCount: filtered.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) =>
                        EventCard(event: filtered[index]),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

void showEventSheet(BuildContext context, EventItem event) {
  showSfSheet<void>(context, (ctx) {
    final pal = AppPalette.of(ctx);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 220,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: SfPhoto(url: event.imageUrl),
          ),
        ),
        const SizedBox(height: 16),
        if (event.dateInfo.isNotEmpty)
          Text(event.dateInfo, style: AppText.eyebrow(pal.accentInk)),
        const SizedBox(height: 6),
        Text(event.title, style: AppText.h2(pal.brand)),
        if (event.country.isNotEmpty) ...[
          const SizedBox(height: 8),
          Wrap(spacing: 6, children: [SfPill(event.country)]),
        ],
        if (event.description.isNotEmpty) ...[
          const SizedBox(height: 14),
          Text(event.description, style: AppText.body(pal.ink2)),
        ],
      ],
    );
  });
}

class EventCard extends StatelessWidget {
  final EventItem event;

  const EventCard({super.key, required this.event});

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Semantics(
      button: true,
      label: event.title,
      child: Material(
        color: pal.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
          side: BorderSide(color: pal.line),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: () => showEventSheet(context, event),
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Row(
              children: [
                SizedBox(
                  width: 92,
                  height: 80,
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(14),
                    child: SfPhoto(url: event.imageUrl),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        event.title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: AppText.h3(pal.brand),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          if (event.country.isNotEmpty) SfPill(event.country),
                          if (event.dateInfo.isNotEmpty) SfPill(event.dateInfo),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
