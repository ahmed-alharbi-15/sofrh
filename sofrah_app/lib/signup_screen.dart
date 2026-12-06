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

  Future<void> _signup() async {
    final name = _nameController.text.trim();
    final email = _emailController.text.trim();
    final phone = _phoneController.text.trim();
    final password = _passwordController.text.trim();

    if (name.isEmpty || email.isEmpty || phone.isEmpty || password.isEmpty) {
      _showMessage('عبّي كل الحقول');
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() {
      _isLoading = true;
    });

    try {
      final response = await http.post(
        Uri.parse('https://sofrh-1.onrender.com/signup'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'name': name,
          'email': email,
          'phone': phone,
          'password': password,
        }),
      );

      if (!mounted) return;

      if (response.statusCode == 200 || response.statusCode == 201) {
        // مثل الموقع: تبقى شاشة التحميل ظاهرة 1.5 ثانية قبل الانتقال
        await Future.delayed(const Duration(milliseconds: 1500));
        if (!mounted) return;
        final messenger = ScaffoldMessenger.of(context);
        Navigator.pop(context);
        messenger.showSnackBar(
          const SnackBar(content: Text('تم إنشاء الحساب بنجاح')),
        );
      } else {
        setState(() {
          _isLoading = false;
        });
        String message = 'تعذر إنشاء الحساب';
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
              SfField(label: 'الاسم', controller: _nameController),
              const SizedBox(height: 14),
              SfField(
                label: 'البريد الإلكتروني',
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                hint: 'name@email.com',
              ),
              const SizedBox(height: 14),
              SfField(
                label: 'رقم الجوال',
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
