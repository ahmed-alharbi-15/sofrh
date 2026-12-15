import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';
import 'loading_overlay.dart';

class SignupScreen extends StatefulWidget {
  const SignupScreen({super.key});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isLoading = false;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  static const _api = 'https://sofrh-1.onrender.com';

  Future<Map<String, dynamic>> _post(String path, Map<String, dynamic> body) async {
    final res = await http.post(
      Uri.parse('$_api$path'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode(body),
    );
    Map<String, dynamic> data = {};
    try {
      final d = jsonDecode(utf8.decode(res.bodyBytes));
      if (d is Map<String, dynamic>) data = d;
    } catch (_) {}
    data['_ok'] = res.statusCode >= 200 && res.statusCode < 300;
    return data;
  }

  String _detail(Map<String, dynamic> d, String fallback) =>
      (d['detail'] ?? fallback).toString();

  Future<void> _signup() async {
    final name = _nameController.text.trim();
    final email = _emailController.text.trim();
    final phone = _phoneController.text.trim();
    final password = _passwordController.text.trim();

    if (name.isEmpty || email.isEmpty || password.isEmpty) {
      _showMessage('عبّي الاسم والإيميل وكلمة المرور');
      return;
    }
    if (name.length < 4) {
      _showMessage('الاسم لازم يكون 4 خانات على الأقل');
      return;
    }
    if (name.length > 30) {
      _showMessage('الاسم طويل، الحد 30 خانة');
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() => _isLoading = true);

    try {
      // 1) إرسال رمز التحقق
      final sent = await _post('/api/send-otp', {'email': email, 'purpose': 'signup'});
      if (!mounted) return;
      if (sent['_ok'] != true) {
        setState(() => _isLoading = false);
        _showMessage(_detail(sent, 'ما قدرنا نرسل الرمز'));
        return;
      }

      // 2) التحقق من الإيميل إجباري: لازم يدخل الرمز قبل إنشاء الحساب
      setState(() => _isLoading = false);
      final ok = await _askForCode(email);
      if (!mounted || ok != true) return;
      setState(() => _isLoading = true);

      // 3) إنشاء الحساب
      final created = await _post('/signup', {
        'username': name,
        'email': email,
        'phone': phone.isEmpty ? null : phone,
        'password': password,
      });
      if (!mounted) return;
      if (created['_ok'] == true) {
        // مثل الموقع: تبقى شاشة التحميل ظاهرة 1.5 ثانية قبل الانتقال
        await Future.delayed(const Duration(milliseconds: 1500));
        if (!mounted) return;
        final messenger = ScaffoldMessenger.of(context);
        Navigator.pop(context);
        messenger.showSnackBar(
          const SnackBar(content: Text('تم إنشاء الحساب بنجاح')),
        );
      } else {
        setState(() => _isLoading = false);
        _showMessage(_detail(created, 'تعذر إنشاء الحساب'));
      }
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
      _showMessage('تعذر الاتصال بالسيرفر، تأكد من الإنترنت');
    }
  }

  /// نافذة خانات الرمز — ترجع true إذا الرمز صحيح
  Future<bool?> _askForCode(String email) {
    return showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => OtpSheet(
        email: email,
        verify: (code) => _post('/api/verify-otp', {'email': email, 'code': code, 'purpose': 'signup'}),
        resend: () => _post('/api/send-otp', {'email': email, 'purpose': 'signup'}),
      ),
    );
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);

    return Scaffold(
      body: Stack(
        children: [
          SfAuthLayout(
            eyebrow: 'حساب جديد',
            title: 'ابدأ سفرتك',
            subtitle: 'سجّل واحفظ دولك ووصفاتك وفعالياتك في مكان واحد.',
            children: [
              Text('إنشاء حساب', style: AppText.h2(pal.brand)),
              const SizedBox(height: 4),
              Text('انضم إلى سفرة وابدأ رحلتك', style: AppText.small(pal.ink3)),
              const SizedBox(height: 20),
              SfField(label: 'اسم المستخدم (4 خانات على الأقل)', controller: _nameController),
              const SizedBox(height: 14),
              SfField(
                label: 'البريد الإلكتروني',
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                hint: 'name@email.com',
              ),
              const SizedBox(height: 14),
              SfField(
                label: 'رقم الجوال (اختياري)',
                controller: _phoneController,
                keyboardType: TextInputType.phone,
                hint: '05xxxxxxxx',
              ),
              const SizedBox(height: 14),
              SfField(
                label: 'كلمة المرور',
                controller: _passwordController,
                obscure: _obscurePassword,
                onToggleObscure: () =>
                    setState(() => _obscurePassword = !_obscurePassword),
              ),
              const SizedBox(height: 22),
              SfPrimaryButton(label: 'إنشاء الحساب', onPressed: _isLoading ? null : _signup),
              const SizedBox(height: 12),
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: 'عندك حساب؟ ', style: TextStyle(color: pal.ink3)),
                      const TextSpan(text: 'سجّل دخولك', style: TextStyle(color: AppColors.accent)),
                    ],
                  ),
                  style: AppText.sans(size: 14, weight: FontWeight.w600),
                ),
              ),
            ],
          ),
          if (_isLoading)
            const Positioned.fill(
              child: LoadingOverlay(
                message: 'جاري إنشاء الحساب...',
                style: LoadingStyle.simple,
              ),
            ),
        ],
      ),
    );
  }
}


/// نافذة خانات رمز التحقق — مستخدمة في التسجيل ونسيت كلمة المرور
class OtpSheet extends StatefulWidget {
  const OtpSheet({
    super.key,
    required this.email,
    required this.verify,
    required this.resend,
    this.buttonLabel = 'تأكيد وإنشاء الحساب',
    this.subtitle = 'أرسلنا رمز من 6 أرقام إلى',
  });
  final String email;
  final String buttonLabel;
  final String subtitle;
  final Future<Map<String, dynamic>> Function(String code) verify;
  final Future<Map<String, dynamic>> Function() resend;

  @override
  State<OtpSheet> createState() => OtpSheetState();
}

class OtpSheetState extends State<OtpSheet> {
  final _ctrls = List.generate(6, (_) => TextEditingController());
  final _nodes = List.generate(6, (_) => FocusNode());
  String? _error;
  bool _busy = false, _done = false;
  int _wait = 60;
  String _lastTried = '';

  @override
  void initState() {
    super.initState();
    _tick();
  }

  void _tick() async {
    while (mounted && _wait > 0) {
      await Future.delayed(const Duration(seconds: 1));
      if (mounted) setState(() => _wait--);
    }
  }

  @override
  void dispose() {
    for (final c in _ctrls) c.dispose();
    for (final n in _nodes) n.dispose();
    super.dispose();
  }

  String get _code => _ctrls.map((c) => c.text).join();

  void _onChanged(int i, String v) {
    final digits = v.replaceAll(RegExp(r'\D'), '');
    if (digits.length > 1) {
      // لصق الرمز كامل
      for (var j = 0; j < 6; j++) {
        _ctrls[j].text = j < digits.length ? digits[j] : '';
      }
      _nodes[digits.length.clamp(1, 6).toInt() - 1].requestFocus();
    } else {
      _ctrls[i].text = digits;
      if (digits.isNotEmpty && i < 5) _nodes[i + 1].requestFocus();
      if (digits.isEmpty && i > 0) _nodes[i - 1].requestFocus();
    }
    setState(() => _error = null);
    if (_code.length == 6 && _code != _lastTried) _submit();
  }

  Future<void> _submit() async {
    if (_code.length != 6 || _busy) return;
    _lastTried = _code;
    setState(() { _busy = true; _error = null; });
    try {
      final r = await widget.verify(_code);
      if (!mounted) return;
      if (r['_ok'] == true) {
        setState(() { _done = true; _busy = false; });
        await Future.delayed(const Duration(milliseconds: 500));
        if (mounted) Navigator.pop(context, true);
      } else {
        setState(() { _busy = false; _error = (r['detail'] ?? 'الرمز غير صحيح').toString(); });
      }
    } catch (_) {
      if (mounted) setState(() { _busy = false; _error = 'تعذر الاتصال بالسيرفر'; });
    }
  }

  Future<void> _resend() async {
    final r = await widget.resend();
    if (!mounted) return;
    if (r['_ok'] == true) {
      for (final c in _ctrls) c.clear();
      _lastTried = '';
      setState(() { _error = null; _wait = (r['resend_after'] ?? 60) as int; });
      _tick();
      _nodes[0].requestFocus();
    } else {
      setState(() => _error = (r['detail'] ?? 'ما قدرنا نرسل الرمز').toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    final borderColor = _done
        ? const Color(0xFF2FB36D)
        : (_error != null ? const Color(0xFFE5533D) : pal.line);
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        padding: const EdgeInsets.fromLTRB(22, 14, 22, 26),
        decoration: BoxDecoration(
          color: pal.surface,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(width: 40, height: 4, decoration: BoxDecoration(color: pal.line, borderRadius: BorderRadius.circular(4))),
              const SizedBox(height: 18),
              Text(_done ? 'تم التحقق ✨' : 'تحقق من بريدك', style: AppText.h2(pal.brand)),
              const SizedBox(height: 6),
              Text(widget.subtitle, textAlign: TextAlign.center, style: AppText.small(pal.ink3)),
              Text(widget.email, textDirection: TextDirection.ltr,
                  style: AppText.sans(size: 14, weight: FontWeight.w700, color: pal.ink)),
              const SizedBox(height: 20),
              Directionality(
                textDirection: TextDirection.ltr,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(6, (i) => Container(
                    width: 46, height: 56,
                    margin: const EdgeInsets.symmetric(horizontal: 4),
                    child: TextField(
                      controller: _ctrls[i],
                      focusNode: _nodes[i],
                      autofocus: i == 0,
                      enabled: !_busy && !_done,
                      textAlign: TextAlign.center,
                      keyboardType: TextInputType.number,
                      autofillHints: i == 0 ? const [AutofillHints.oneTimeCode] : null,
                      style: AppText.sans(size: 24, weight: FontWeight.w700, color: pal.ink),
                      onChanged: (v) => _onChanged(i, v),
                      decoration: InputDecoration(
                        counterText: '',
                        contentPadding: EdgeInsets.zero,
                        filled: true,
                        fillColor: _done ? const Color(0x1F2FB36D) : pal.surface2,
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: borderColor, width: 1.5)),
                        disabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: borderColor, width: 1.5)),
                        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: AppColors.accent, width: 1.5)),
                      ),
                    ),
                  )),
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                height: 20,
                child: Text(
                  _done ? 'تم تأكيد بريدك الإلكتروني' : (_error ?? ''),
                  style: AppText.sans(size: 13, weight: FontWeight.w600,
                      color: _done ? const Color(0xFF2FB36D) : const Color(0xFFE5533D)),
                ),
              ),
              const SizedBox(height: 6),
              _wait > 0
                  ? Text('إعادة الإرسال بعد 0:${_wait.toString().padLeft(2, '0')}', style: AppText.small(pal.ink3))
                  : TextButton(onPressed: _resend, child: const Text('ما وصلك؟ أعد الإرسال', style: TextStyle(color: AppColors.accent, fontWeight: FontWeight.w700))),
              const SizedBox(height: 10),
              SfPrimaryButton(
                label: _busy ? 'جاري التحقق…' : widget.buttonLabel,
                onPressed: (_busy || _done || _code.length != 6) ? null : _submit,
              ),
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: Text('تعديل البريد الإلكتروني', style: TextStyle(color: pal.ink3)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
