import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';
import 'image_url.dart';
import 'countries_screen.dart' show hiddenCountryNames;
import 'country_details_screen.dart' show SfCountryGo;
import 'favorites_service.dart' show SiteContent;
import 'favorites_store.dart' show FavoriteBookmark;
import 'recipes_screen.dart' show splitPipeGroups;
import 'trip_planner_screen.dart' show SfAgentLayer, kGuideAgent;

String normalizeArabic(String text) {
  return text
      .replaceAll(RegExp(r'[أإآا]'), 'ا')
      .replaceAll(RegExp(r'[ةه]'), 'ه')
      .replaceAll(RegExp(r'[يىئ]'), 'ي')
      .replaceAll(RegExp(r'[ؤو]'), 'و')
      .replaceAll(RegExp(r'[\u064B-\u065F]'), '');
}

class EventItem {
  final int id;
  final String title;
  final String category;
  final String description;
  final String dateInfo;
  final String imageUrl;
  final String country;
  final String ref; // معرّف الفعالية في الموقع (لو معروف)

  const EventItem({
    this.id = 0,
    this.ref = '',
    required this.title,
    required this.category,
    required this.description,
    required this.dateInfo,
    required this.imageUrl,
    required this.country,
  });

  /// من بطاقة صفحة الفعاليات في الموقع
  factory EventItem.fromSite(String ref, Map<String, String> d) => EventItem(
        ref: ref,
        title: d['title'] ?? '',
        category: d['region'] ?? '',
        description: d['desc'] ?? '',
        dateInfo: d['date'] ?? '',
        imageUrl: resolveImageUrl(d['img'] ?? ''),
        country: SiteContent.countryLabel(d['country'] ?? ''),
      );

  factory EventItem.fromJson(Map<String, dynamic> json) {
    return EventItem(
      id: int.tryParse('${json['id'] ?? ''}') ?? 0,
      title: json['title'] ?? '',
      category: json['category'] ?? '',
      description: json['description'] ?? '',
      dateInfo: json['date_info'] ?? '',
      imageUrl: resolveImageUrl((json['image_url'] ?? '').toString()),
      country: json['country'] ?? '',
    );
  }
}

/// من صفحة الموقع نفسها، فأي صورة أو تعديل هناك يطلع هنا. الباك إند احتياط، ولما ينضاف شي من لوحة التحكم.
Future<List<EventItem>> fetchEvents() async {
  final Map<String, Map<String, String>> cards;
  try {
    cards = await SiteContent.cards('event');
  } catch (_) {
    return _fetchDbEvents();
  }
  if (cards.isEmpty) return _fetchDbEvents();
  final items = [for (final c in cards.entries) EventItem.fromSite(c.key, c.value)];
  final added = await SiteContent.addedIds('events');
  if (added.isEmpty) return items;
  try {
    return [...(await _fetchDbEvents()).where((x) => added.contains(x.id)), ...items];
  } catch (_) {
    return items;
  }
}

Future<List<EventItem>> _fetchDbEvents() async {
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
        agent: kGuideAgent,
        child: FutureBuilder<List<EventItem>>(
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
                  padding: const EdgeInsets.fromLTRB(18, 0, 18, 100),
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
      ),
    );
  }
}

/// يفتح صفحة الفعالية كاملة (الاسم القديم باقي عشان الأماكن اللي تناديه)
void showEventSheet(BuildContext context, EventItem event) {
  Navigator.of(context).push(
    MaterialPageRoute(builder: (_) => EventDetailsScreen(event: event)),
  );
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
                    child: SfPhoto(url: sfThumb(event.imageUrl, 320)),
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

// ─────────────────────────────────────────────────────────────
// صفحة الفعالية
// ─────────────────────────────────────────────────────────────

// سعر السكن يطلع بس للفعاليات اللي هي نفسها سكن (منتجع، فندق، مخيم...)
final _stayWords = RegExp(r'منتجع|فندق|فنادق|مخيم|نُزل|نزل|لودج|كوخ|أكواخ|شاليه|فيلا|فلل|resort|hotel|lodge|\bcamp\b|glamping|\bvillas?\b|chalet|ryokan|\briad\b|ريوكان', caseSensitive: false);
bool isStayEvent(String title) => _stayWords.hasMatch(title);

class EventDetails {
  final String duration;
  final String weather;
  final String airport;
  final String activities;
  final String hotelPrice;
  final String eventFee;
  final String totalCost;

  const EventDetails({
    this.duration = '',
    this.weather = '',
    this.airport = '',
    this.activities = '',
    this.hotelPrice = '',
    this.eventFee = '',
    this.totalCost = '',
  });

  factory EventDetails.fromSite(Map<String, String> d) => EventDetails(
        duration: d['duration'] ?? '',
        weather: d['weather'] ?? '',
        airport: d['airport'] ?? '',
        activities: d['activities'] ?? '',
        hotelPrice: d['hotel-price'] ?? '',
        eventFee: d['event-fee'] ?? '',
        totalCost: d['total'] ?? '',
      );
}

Future<EventDetails> fetchEventDetails(int id) async {
  final response = await http
      .get(Uri.parse('https://sofrh-1.onrender.com/events/$id'))
      .timeout(const Duration(seconds: 30));
  if (response.statusCode != 200) throw Exception('فشل تحميل الفعالية');
  final j = jsonDecode(utf8.decode(response.bodyBytes)) as Map<String, dynamic>;
  return EventDetails(
    duration: '${j['duration'] ?? ''}',
    weather: '${j['weather'] ?? ''}',
    airport: '${j['airport'] ?? ''}',
    activities: '${j['activities'] ?? ''}',
    hotelPrice: '${j['hotel_price'] ?? ''}',
    totalCost: '${j['total_cost'] ?? ''}',
  );
}

class EventDetailsScreen extends StatefulWidget {
  final EventItem event;
  final EventDetails? details; // جاهزة لو فتحناها من بطاقة الموقع

  const EventDetailsScreen({super.key, required this.event, this.details});

  /// من بطاقة صفحة الفعاليات في الموقع
  EventDetailsScreen.fromSite(String ref, Map<String, String> d, {super.key})
      : event = EventItem.fromSite(ref, d),
        details = EventDetails.fromSite(d);

  @override
  State<EventDetailsScreen> createState() => _EventDetailsScreenState();
}

class _EventDetailsScreenState extends State<EventDetailsScreen> {
  late final Future<EventDetails> _future;
  late final Future<String?> _ref;

  @override
  void initState() {
    super.initState();
    final e = widget.event;
    _ref = e.ref.isNotEmpty ? Future.value(e.ref) : SiteContent.refFor('event', e.title, e.country);
    _future = widget.details != null
        ? Future.value(widget.details)
        : e.id == 0
            ? SiteContent.cards('event').then((all) => EventDetails.fromSite(all[e.ref]!))
            : fetchEventDetails(e.id);
  }

  Widget _infoTile(IconData icon, String label, String value, AppPalette pal) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: pal.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: pal.line),
      ),
      child: Row(
        children: [
          Icon(icon, size: 20, color: pal.accentInk),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: AppText.sans(size: 12, color: pal.ink3)),
                Text(sfMoney(context, value), style: AppText.sans(size: 14, weight: FontWeight.w600, color: pal.ink)),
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
    final e = widget.event;
    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        body: ListView(
          padding: EdgeInsets.zero,
          children: [
            SfPageHero(
              image: e.imageUrl,
              thumb: sfThumb(e.imageUrl, 320),
              underNav: !SfHeroBar.isStandalone(context),
              leading: SfHeroBar(
                trailing: FavoriteBookmark(type: 'event', id: _ref, name: e.title, img: e.imageUrl),
              ),
              eyebrow: e.dateInfo.isEmpty ? 'فعالية' : e.dateInfo,
              title: e.title,
              subtitle: e.country,
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 24, 18, 40),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (e.description.isNotEmpty)
                    Text(sfMoney(context, e.description), style: AppText.body(pal.ink2)),
                  FutureBuilder<EventDetails>(
                    future: _future,
                    builder: (context, snap) {
                      if (snap.connectionState == ConnectionState.waiting) {
                        return const SfMessage('نجهّز لك التفاصيل…', loading: true);
                      }
                      if (snap.hasError || snap.data == null) {
                        return const SfMessage('تعذر تحميل تفاصيل الفعالية. جرّب مرة ثانية.');
                      }
                      final d = snap.data!;
                      final tiles = <Widget>[
                        if (d.duration.isNotEmpty) _infoTile(Icons.schedule, 'المدة', d.duration, pal),
                        if (d.weather.isNotEmpty) _infoTile(Icons.wb_sunny_outlined, 'الطقس', d.weather, pal),
                        if (d.airport.isNotEmpty) _infoTile(Icons.flight_land, 'أقرب مطار', d.airport, pal),
                        if (d.hotelPrice.isNotEmpty && isStayEvent(e.title)) _infoTile(Icons.hotel_outlined, 'الفندق', d.hotelPrice, pal),
                        if (d.eventFee.isNotEmpty) _infoTile(Icons.confirmation_number_outlined, 'رسوم الفعالية', d.eventFee, pal),
                        if (d.totalCost.isNotEmpty) _infoTile(Icons.payments_outlined, 'التكلفة التقديرية', d.totalCost, pal),
                      ];
                      final acts = splitPipeGroups(d.activities, 2);
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          for (final t in tiles)
                            Padding(padding: const EdgeInsets.only(top: 10), child: t),
                          if (acts.isNotEmpty) ...[
                            const SizedBox(height: 28),
                            Text('الأنشطة والأسعار', style: AppText.h3(pal.brand)),
                            const SizedBox(height: 10),
                            Container(
                              decoration: BoxDecoration(
                                color: pal.surface,
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(color: pal.line),
                              ),
                              child: Column(
                                children: [
                                  for (var i = 0; i < acts.length; i++)
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                                      decoration: BoxDecoration(
                                        border: i == acts.length - 1
                                            ? null
                                            : Border(bottom: BorderSide(color: pal.line)),
                                      ),
                                      child: Row(
                                        children: [
                                          Expanded(child: Text(acts[i][0], style: AppText.body(pal.ink))),
                                          if (acts[i].length > 1)
                                            Text(sfMoney(context, acts[i][1]), style: AppText.sans(size: 13, weight: FontWeight.w600, color: pal.accentInk)),
                                        ],
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ],
                      );
                    },
                  ),
                  SfCountryGo(e.country),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
