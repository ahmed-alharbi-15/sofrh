import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'app_colors.dart';
import 'signup_screen.dart';
import 'settings_screen.dart';
import 'user_session.dart';
import 'remember_me.dart';
import 'loading_overlay.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _isLoading = false;
  bool _rememberMe = false;

  @override
  void initState() {
    super.initState();
    _loadRemembered();
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _loadRemembered() async {
    final savedEmail = await RememberMe.loadEmail();
    if (savedEmail != null && mounted) {
      setState(() {
        _emailController.text = savedEmail;
        _rememberMe = true;
      });
    }
  }

  Future<void> _login() async {
    final email = _emailController.text.trim();
    final password = _passwordController.text.trim();

    if (email.isEmpty || password.isEmpty) {
      _showMessage('عبّي البريد الإلكتروني وكلمة المرور');
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() {
      _isLoading = true;
    });

    try {
      final response = await http.post(
        Uri.parse('https://sofrh-1.onrender.com/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'password': password,
        }),
      );

      if (!mounted) return;

      if (response.statusCode == 200) {
        String name = '';
        try {
          final data = jsonDecode(utf8.decode(response.bodyBytes));
          if (data is Map) {
            final user = data['user'];
            name = (data['name'] ??
                    data['username'] ??
                    (user is Map ? (user['name'] ?? user['username']) : null) ??
                    '')
                .toString();
          }
        } catch (_) {}
        if (name.isEmpty) {
          name = email.split('@').first;
        }

        String? token;
        try {
          final data = jsonDecode(utf8.decode(response.bodyBytes));
          if (data is Map && data['token'] != null) token = data['token'].toString();
        } catch (_) {}
        await UserSession.saveToken(token);
        await UserSession.saveUser(name: name, email: email);

        if (_rememberMe) {
          await RememberMe.save(email);
        } else {
          await RememberMe.clear();
        }

        // مثل الموقع: تبقى شاشة التحميل ظاهرة 1.5 ثانية قبل الانتقال
        await Future.delayed(const Duration(milliseconds: 1500));
        if (!mounted) return;
        final overlay = Overlay.of(context, rootOverlay: true);
        Navigator.pop(context);
        SfToast.showOn(overlay, 'أهلاً بك يا $name', type: SfToastType.success);
      } else {
        setState(() {
          _isLoading = false;
        });
        String message = 'بيانات الدخول غير صحيحة';
        try {
          final data = jsonDecode(utf8.decode(response.bodyBytes));
          if (data is Map && data['detail'] != null) {
            message = data['detail'].toString();
          }
        } catch (_) {}
        _showMessage(message);
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
      });
      _showMessage('تعذر الاتصال بالسيرفر، تأكد من الإنترنت');
    }
  }

  Future<void> _openForgot() async {
    final email = await Navigator.push<String>(
      context,
      MaterialPageRoute(builder: (_) => ForgotPasswordScreen(initialEmail: _emailController.text.trim())),
    );
    if (email != null && mounted) {
      setState(() {
        _emailController.text = email;
        _passwordController.clear();
      });
      _showMessage('تم تغيير كلمة المرور، سجّل دخولك بالكلمة الجديدة', type: SfToastType.success);
    }
  }

  void _showMessage(String message, {SfToastType type = SfToastType.error}) =>
      SfToast.show(context, message, type: type);

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);

    return Scaffold(
      body: Stack(
        children: [
          SfAuthLayout(
            eyebrow: 'حسابك في سفرة',
            title: 'حيّاك في سفرة',
            subtitle: 'احفظ وجهاتك ووصفاتك وفعالياتك، وخل خطتك جاهزة قبل التذكرة.',
            children: [
              Text('تسجيل الدخول', style: AppText.h2(pal.brand)),
              const SizedBox(height: 4),
              Text('أهلاً بك مجدداً', style: AppText.small(pal.ink3)),
              const SizedBox(height: 20),
              SfField(
                label: 'البريد الإلكتروني',
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                hint: 'name@email.com',
              ),
              const SizedBox(height: 14),
              SfField(
                label: 'كلمة المرور',
                controller: _passwordController,
                obscure: _obscurePassword,
                onToggleObscure: () =>
                    setState(() => _obscurePassword = !_obscurePassword),
              ),
              Align(
                alignment: AlignmentDirectional.centerEnd,
                child: TextButton(
                  onPressed: _isLoading ? null : _openForgot,
                  child: const Text('نسيت كلمة المرور؟',
                      style: TextStyle(color: AppColors.accent, fontWeight: FontWeight.w700)),
                ),
              ),
              CheckboxListTile(
                value: _rememberMe,
                onChanged: (value) =>
                    setState(() => _rememberMe = value ?? false),
                title: Text('تذكرني', style: AppText.sans(size: 14, color: pal.ink)),
                activeColor: AppColors.accent,
                checkColor: AppColors.ink,
                controlAffinity: ListTileControlAffinity.leading,
                contentPadding: EdgeInsets.zero,
              ),
              const SizedBox(height: 6),
              SfPrimaryButton(label: 'دخول', onPressed: _isLoading ? null : _login),
              const SizedBox(height: 12),
              TextButton(
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(builder: (context) => const SignupScreen()),
                  );
                },
                child: Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: 'ما عندك حساب؟ ', style: TextStyle(color: pal.ink3)),
                      const TextSpan(text: 'أنشئ حساب جديد', style: TextStyle(color: AppColors.accent)),
                    ],
                  ),
                  style: AppText.sans(size: 14, weight: FontWeight.w600),
                ),
              ),
              const SfPushSwitch(),
            ],
          ),
          if (_isLoading)
            const Positioned.fill(
              child: LoadingOverlay(
                message: 'جاري تسجيل الدخول...',
                style: LoadingStyle.cinematic,
              ),
            ),
        ],
      ),
    );
  }
}


/// نسيت كلمة المرور: الإيميل ← رمز التحقق ← كلمة مرور جديدة
class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key, this.initialEmail = '', this.signedIn = false});
  final String initialEmail;

  /// مفتوحة من الإعدادات: الإيميل ثابت (إيميل الحساب)، ويبقى المستخدم داخل حسابه بعد التغيير
  final bool signedIn;

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  static const _api = 'https://sofrh-1.onrender.com';
  late final TextEditingController _emailController = TextEditingController(text: widget.initialEmail);
  final _passController = TextEditingController();
  final _confirmController = TextEditingController();
  bool _obscure = true, _loading = false, _verified = false;
  String _email = '';

  @override
  void initState() {
    super.initState();
    _passController.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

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

  void _msg(String m) => SfToast.show(context, m, type: SfToastType.error);

  Map<String, bool> get _rules {
    final p = _passController.text;
    return {
      '8 خانات أو أكثر': p.length >= 8,
      'حرف كبير (A-Z)': RegExp(r'[A-Z]').hasMatch(p),
      'حرف صغير (a-z)': RegExp(r'[a-z]').hasMatch(p),
      'رقم (0-9)': RegExp(r'[0-9]').hasMatch(p),
    };
  }

  Future<void> _sendCode() async {
    final email = _emailController.text.trim();
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      _msg('اكتب بريد إلكتروني صحيح');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);
    try {
      final r = await _post('/api/send-otp', {'email': email, 'purpose': 'reset'});
      if (!mounted) return;
      setState(() => _loading = false);
      if (r['_ok'] != true) {
        _msg((r['detail'] ?? 'ما قدرنا نرسل الرمز').toString());
        return;
      }
      if (r['verification'] == false) {
        _msg('خدمة استعادة كلمة المرور غير مفعلة حالياً');
        return;
      }
      _email = email;
      final ok = await showModalBottomSheet<bool>(
        context: context,
        isScrollControlled: true,
        backgroundColor: Colors.transparent,
        builder: (_) => OtpSheet(
          email: email,
          subtitle: 'إذا كان البريد مسجّل عندنا، بيوصلك رمز من 6 أرقام على',
          buttonLabel: 'متابعة',
          verify: (code) => _post('/api/verify-otp', {'email': email, 'code': code, 'purpose': 'reset'}),
          resend: () => _post('/api/send-otp', {'email': email, 'purpose': 'reset'}),
        ),
      );
      if (ok == true && mounted) setState(() => _verified = true);
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
      _msg('تعذر الاتصال بالسيرفر، تأكد من الإنترنت');
    }
  }

  // تغيّرت كلمة المرور → السيرفر يبطل التوكن القديم، فنجيب واحد جديد بالكلمة الجديدة
  Future<void> _renewSession() async {
    try {
      final r = await _post('/login', {'email': _email, 'password': _passController.text});
      if (r['_ok'] == true && r['token'] != null) {
        await UserSession.saveToken(r['token'].toString());
        return;
      }
    } catch (_) {}
    await UserSession.clearUser();
    UserSession.changes.value++;
  }

  Future<void> _save() async {
    if (_rules.values.contains(false)) {
      _msg('كلمة المرور ما تطابق الشروط');
      return;
    }
    if (_passController.text != _confirmController.text) {
      _msg('كلمتا المرور غير متطابقتين');
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);
    try {
      final r = await _post('/reset-password', {'email': _email, 'new_password': _passController.text});
      if (r['_ok'] == true && widget.signedIn) await _renewSession();
      if (!mounted) return;
      setState(() => _loading = false);
      if (r['_ok'] == true) {
        Navigator.pop(context, _email);
      } else {
        _msg((r['detail'] ?? 'صار خطأ، حاول مرة ثانية').toString());
        if ((r['detail'] ?? '').toString().contains('تحقق')) setState(() => _verified = false);
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
      _msg('تعذر الاتصال بالسيرفر، تأكد من الإنترنت');
    }
  }

  @override
  Widget build(BuildContext context) {
    final pal = AppPalette.of(context);
    return Scaffold(
      body: Stack(
        children: [
          SfAuthLayout(
            eyebrow: 'استعادة الحساب',
            title: 'نسيت كلمة المرور؟',
            subtitle: 'ولا يهمك، بنرسل لك رمز على إيميلك وتختار كلمة مرور جديدة.',
            children: _verified
                ? [
                    Text('كلمة مرور جديدة', style: AppText.h2(pal.brand)),
                    const SizedBox(height: 4),
                    Text('اختر كلمة مرور قوية ما استخدمتها قبل', style: AppText.small(pal.ink3)),
                    const SizedBox(height: 20),
                    SfField(
                      label: 'كلمة المرور الجديدة',
                      controller: _passController,
                      obscure: _obscure,
                      onToggleObscure: () => setState(() => _obscure = !_obscure),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 14,
                      runSpacing: 4,
                      children: _rules.entries
                          .map((e) => Text('${e.value ? '✓' : '○'} ${e.key}',
                              style: AppText.sans(size: 13,
                                  color: e.value ? const Color(0xFF2FB36D) : pal.ink3)))
                          .toList(),
                    ),
                    const SizedBox(height: 14),
                    SfField(
                      label: 'تأكيد كلمة المرور',
                      controller: _confirmController,
                      obscure: _obscure,
                    ),
                    const SizedBox(height: 22),
                    SfPrimaryButton(label: 'حفظ كلمة المرور', onPressed: _loading ? null : _save),
                  ]
                : [
                    Text('نسيت كلمة المرور؟', style: AppText.h2(pal.brand)),
                    const SizedBox(height: 4),
                    Text(widget.signedIn ? 'بنرسل رمز تحقق على إيميل حسابك' : 'اكتب بريدك المسجّل وبنرسل لك رمز تحقق',
                        style: AppText.small(pal.ink3)),
                    const SizedBox(height: 20),
                    if (widget.signedIn)
                      Text(widget.initialEmail,
                          textDirection: TextDirection.ltr,
                          textAlign: TextAlign.center,
                          style: AppText.sans(size: 16, weight: FontWeight.w700, color: pal.ink))
                    else
                      SfField(
                        label: 'البريد الإلكتروني',
                        controller: _emailController,
                        keyboardType: TextInputType.emailAddress,
                        hint: 'name@email.com',
                      ),
                    const SizedBox(height: 22),
                    SfPrimaryButton(label: 'إرسال الرمز', onPressed: _loading ? null : _sendCode),
                    const SizedBox(height: 8),
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: Text(widget.signedIn ? 'رجوع للإعدادات' : 'رجوع لتسجيل الدخول', style: TextStyle(color: pal.ink3)),
                    ),
                  ],
          ),
          if (_loading)
            const Positioned.fill(
              child: LoadingOverlay(message: 'لحظة...', style: LoadingStyle.simple),
            ),
        ],
      ),
    );
  }
}
