import 'dart:math' as math;
import 'dart:ui' show ImageFilter;
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';

/// شاشة التحميل — تصميم «فسيفساء الوجهات»:
/// مربعات صور الوجهات تظهر وحدة وحدة، وفي النص كرت زجاجي فيه الشعار وحلقة تحميل.
class SplashScreen extends StatefulWidget {
  final Widget next;

  const SplashScreen({super.key, required this.next});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with TickerProviderStateMixin {
  static const String _logoAsset = 'assets/icon/app_icon.png';
  static const String _logoUrl =
      'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_600/logo-img.PNG';
  static const String _cdn =
      'https://res.cloudinary.com/dqe6mmkzz/image/upload/f_webp,q_auto,w_360/';

  // صور الوجهات (نفس صور كروت الدول في الموقع)
  static const List<String> _photos = [
    'Turkey.jpg',
    'Maldives.jpg',
    'japan-logo.jpg',
    'Riyadh_Skyline.jpg',
    'UAE.jpg',
    'Thailand.jpg',
    'China.jpg',
    'Qatar.jpg',
    'jordan-logo.jpg',
  ];

  // ترتيب ظهور المربعات (عشان ما تطلع بالتسلسل)
  static const List<int> _order = [
    4, 1, 7, 0, 9, 3, 11, 6, 13, 2, 15, 8, 17, 5, 10, 14, 12, 16, 18, 20, 19,
  ];

  static const int _rows = 7;
  static const int _cols = 3;

  late final AnimationController _intro; // ظهور المربعات والكرت
  late final AnimationController _drift; // حركة الفسيفساء البطيئة
  late final AnimationController _ring; // حلقة التحميل

  bool _finished = false;

  @override
  void initState() {
    super.initState();
    _intro = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2800),
    )..forward();
    _drift = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 12),
    )..repeat(reverse: true);
    _ring = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3200),
    )..animateTo(0.85, curve: Curves.easeOutCubic);

    _run();
  }

  @override
  void dispose() {
    _intro.dispose();
    _drift.dispose();
    _ring.dispose();
    super.dispose();
  }

  Future<void> _run() async {
    // نبقي الشاشة مدة معقولة، ونصحّي السيرفر بنفس الوقت
    await Future.wait([
      Future.delayed(const Duration(milliseconds: 2800)),
      _warmUpServer(),
    ]);
    if (!mounted) return;
    await _ring.animateTo(1, duration: const Duration(milliseconds: 350), curve: Curves.easeOut);
    if (!mounted) return;
    setState(() => _finished = true);
  }

  /// طلب خفيف يصحّي سيرفر Render، وما نستنى أكثر من 6 ثواني
  Future<void> _warmUpServer() async {
    try {
      await http
          .get(Uri.parse('https://sofrh-1.onrender.com/countries'))
          .timeout(const Duration(seconds: 6));
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 600),
      switchInCurve: Curves.easeOut,
      layoutBuilder: (currentChild, previousChildren) {
        return Stack(
          fit: StackFit.expand,
          children: [
            ...previousChildren,
            ?currentChild,
          ],
        );
      },
      child: _finished
          ? KeyedSubtree(key: const ValueKey('app'), child: widget.next)
          : KeyedSubtree(key: const ValueKey('splash'), child: _buildSplash()),
    );
  }

  Widget _buildSplash() {
    return Material(
      color: AppColors.bgDark,
      child: Stack(
        fit: StackFit.expand,
        children: [
          _buildMosaic(),
          // تظليل يخلي الكرت واضح
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: RadialGradient(
                radius: 0.95,
                colors: [Color(0x8C110A22), Color(0xEB110A22)],
              ),
            ),
          ),
          Center(child: _buildCard()),
          Positioned(
            left: 0,
            right: 0,
            bottom: 28 + MediaQuery.of(context).padding.bottom,
            child: Text(
              'SOFRAH · TRAVEL & TASTE',
              textAlign: TextAlign.center,
              textDirection: TextDirection.ltr,
              style: AppText.mono(
                size: 11,
                letterSpacing: 2,
                color: Colors.white.withValues(alpha: 0.45),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── الفسيفساء ──────────────────────────────────────────────────────
  Widget _buildMosaic() {
    return LayoutBuilder(builder: (context, box) {
      const gap = 6.0;
      const tileH = 142.0;
      final width = box.maxWidth * 1.25;
      final tileW = (width - gap * (_cols - 1)) / _cols;

      return ClipRect(
        child: OverflowBox(
          maxWidth: width,
          maxHeight: _rows * (tileH + gap),
          alignment: Alignment.center,
          child: AnimatedBuilder(
            animation: _drift,
            builder: (context, child) => Transform.translate(
              offset: Offset(0, -40 * Curves.easeInOut.transform(_drift.value)),
              child: Transform.rotate(angle: -6 * math.pi / 180, child: child),
            ),
            child: Column(
              children: [
                for (var r = 0; r < _rows; r++)
                  Padding(
                    padding: const EdgeInsets.only(bottom: gap),
                    child: Row(
                      children: [
                        for (var c = 0; c < _cols; c++) ...[
                          if (c > 0) const SizedBox(width: gap),
                          SizedBox(
                            width: tileW,
                            height: tileH,
                            child: _tile(r * _cols + c),
                          ),
                        ],
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      );
    });
  }

  Widget _tile(int i) {
    final delay = (_order[i % _order.length] * 0.12) / 2.8;
    final anim = CurvedAnimation(
      parent: _intro,
      curve: Interval(delay.clamp(0.0, 0.9), (delay + 0.3).clamp(0.1, 1.0), curve: Curves.easeOutCubic),
    );
    return FadeTransition(
      opacity: anim,
      child: ScaleTransition(
        scale: Tween<double>(begin: 0.7, end: 1).animate(anim),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(10),
          child: CachedNetworkImage(
            imageUrl: '$_cdn${_photos[i % _photos.length]}',
            fit: BoxFit.cover,
            fadeInDuration: const Duration(milliseconds: 300),
            placeholder: (_, _) => Container(color: AppColors.surface2Dark),
            errorWidget: (_, _, _) => Container(color: AppColors.surface2Dark),
          ),
        ),
      ),
    );
  }

  // ── الكرت الزجاجي ───────────────────────────────────────────────────
  Widget _buildCard() {
    final appear = CurvedAnimation(
      parent: _intro,
      curve: const Interval(0.15, 0.55, curve: Curves.easeOutBack),
    );
    return FadeTransition(
      opacity: appear,
      child: ScaleTransition(
        scale: Tween<double>(begin: 0.9, end: 1).animate(appear),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(28),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
            child: Container(
              width: 250,
              padding: const EdgeInsets.fromLTRB(24, 30, 24, 26),
              decoration: BoxDecoration(
                color: const Color(0xB81A1233),
                borderRadius: BorderRadius.circular(28),
                border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 108,
                    height: 108,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        Positioned.fill(
                          child: AnimatedBuilder(
                            animation: _ring,
                            builder: (_, _) => CustomPaint(painter: _RingPainter(_ring.value)),
                          ),
                        ),
                        SizedBox(
                          width: 66,
                          child: Image(
                            image: CachedNetworkImageProvider(_logoUrl),
                            fit: BoxFit.contain,
                            errorBuilder: (_, _, _) => ClipRRect(
                              borderRadius: BorderRadius.circular(16),
                              child: Image.asset(_logoAsset, width: 60, height: 60),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'العالم كله على سفرتك',
                    textAlign: TextAlign.center,
                    style: AppText.sans(size: 18, weight: FontWeight.w700, color: AppColors.inkDark, height: 1.4),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'نحمّل لك الدول والأكلات والفعاليات',
                    textAlign: TextAlign.center,
                    style: AppText.sans(size: 13, color: AppColors.inkDark.withValues(alpha: 0.65)),
                  ),
                  const SizedBox(height: 16),
                  Directionality(
                    textDirection: TextDirection.ltr,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        _stat('194', 'COUNTRIES'),
                        const SizedBox(width: 18),
                        _stat('1,150+', 'RECIPES'),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _stat(String n, String label) => Column(
        children: [
          Text(n, style: AppText.mono(size: 16, weight: FontWeight.w700, color: AppColors.accentOnPurple)),
          Text(label,
              style: AppText.mono(size: 9, letterSpacing: 1.3, color: Colors.white.withValues(alpha: 0.5))),
        ],
      );
}

class _RingPainter extends CustomPainter {
  final double progress;

  _RingPainter(this.progress);

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.width / 2 - 4;
    final base = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..color = Colors.white.withValues(alpha: 0.12);
    canvas.drawCircle(center, radius, base);

    final arc = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round
      ..color = AppColors.accent;
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2,
      2 * math.pi * progress,
      false,
      arc,
    );
  }

  @override
  bool shouldRepaint(covariant _RingPainter old) => old.progress != progress;
}
