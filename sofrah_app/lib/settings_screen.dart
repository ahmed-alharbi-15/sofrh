import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:url_launcher/url_launcher.dart';
import 'app_colors.dart';
import 'user_session.dart';
import 'avatar_service.dart';
import 'account_avatar.dart';
import 'login_screen.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  static const String _base = 'https://sofrh-1.onrender.com';

  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _phoneController = TextEditingController();
  final TextEditingController _currentPasswordController =
      TextEditingController();
  final TextEditingController _newPasswordController = TextEditingController();
  final TextEditingController _confirmPasswordController =
      TextEditingController();

  String _savedName = '';
  String _email = '';
  String _avatarUrl = '';
  bool _obscurePasswords = true;
  bool _savingProfile = false;
  bool _changingPassword = false;
  bool _uploadingAvatar = false;

  @override
  void initState() {
    super.initState();
    _loadCurrentData();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _currentPasswordController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _loadCurrentData() async {
    final name = await UserSession.getUserName() ?? '';
    final email = await UserSession.getUserEmail() ?? '';
    final phone = await UserSession.getPhone() ?? '';
    final avatar = await UserSession.getAvatar() ?? '';
    if (!mounted) return;
    setState(() {
      _savedName = name;
      _email = email;
      _avatarUrl = avatar;
      _nameController.text = name;
      _emailController.text = email;
      _phoneController.text = phone;
    });
  }

  void _showMessage(String message, {SfToastType type = SfToastType.error}) =>
      SfToast.show(context, message, type: type);

  String _detail(http.Response response, String fallback) {
    try {
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (data is Map && data['detail'] is String) {
        return data['detail'] as String;
      }
    } catch (_) {}
    return fallback;
  }

  Future<void> _changeAvatar() async {
    final picked = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      maxWidth: 1024,
      imageQuality: 85,
    );
    if (picked == null) return;

    setState(() => _uploadingAvatar = true);
    final url = await AvatarService.uploadAvatar(
      username: _savedName,
      filePath: picked.path,
    );
    if (!mounted) return;
    setState(() => _uploadingAvatar = false);

    if (url == null) {
      _showMessage('تعذر رفع الصورة');
      return;
    }

    await UserSession.saveAvatar(url);
    if (!mounted) return;
    setState(() => _avatarUrl = url);
    _showMessage('تم تحديث الصورة', type: SfToastType.success);
  }

  Future<void> _saveProfile() async {
    final name = _nameController.text.trim();
    final phone = _phoneController.text.trim();

    if (name.isEmpty) {
      _showMessage('عبّي الاسم');
      return;
    }

    setState(() => _savingProfile = true);

    try {
      final response = await http.post(
        Uri.parse('$_base/update-profile'),
        headers: await UserSession.authHeaders(json: true),
        body: jsonEncode({
          'name': name,
          'email': _email,
          'phone': phone,
        }),
      );

      if (!mounted) return;
      setState(() => _savingProfile = false);

      if (response.statusCode == 200) {
        await UserSession.saveUser(name: name, email: _email);
        await UserSession.savePhone(phone);
        if (!mounted) return;
        setState(() => _savedName = name);
        _showMessage('تم حفظ التغييرات', type: SfToastType.success);
      } else {
        _showMessage(_detail(response, 'تعذر حفظ التغييرات'));
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _savingProfile = false);
      _showMessage('تعذر الاتصال بالسيرفر');
    }
  }

  Future<void> _changePassword() async {
    final current = _currentPasswordController.text;
    final next = _newPasswordController.text;
    final confirm = _confirmPasswordController.text;

    if (current.isEmpty || next.isEmpty || confirm.isEmpty) {
      _showMessage('عبّي كل حقول كلمة المرور');
      return;
    }
    if (next != confirm) {
      _showMessage('كلمة المرور الجديدة وتأكيدها غير متطابقين');
      return;
    }

    setState(() => _changingPassword = true);

    try {
      final response = await http.post(
        Uri.parse('$_base/change-password'),
        headers: await UserSession.authHeaders(json: true),
        body: jsonEncode({
          'currentPassword': current,
          'newPassword': next,
          'email': _email,
        }),
      );

      if (!mounted) return;
      setState(() => _changingPassword = false);

      if (response.statusCode == 200) {
        // كلمة المرور تغيّرت → التوكن القديم بطل، نحفظ الجديد
        try {
          final data = jsonDecode(utf8.decode(response.bodyBytes));
          if (data is Map && data['token'] != null) {
            await UserSession.saveToken(data['token'].toString());
          }
        } catch (_) {}
        if (!mounted) return;
        _currentPasswordController.clear();
        _newPasswordController.clear();
        _confirmPasswordController.clear();
        _showMessage('تم تغيير كلمة المرور', type: SfToastType.success);
      } else {
        _showMessage(_detail(response, 'تعذر تغيير كلمة المرور'));
      }
    } catch (_) {
      if (!mounted) return;
      setState(() => _changingPassword = false);
      _showMessage('تعذر الاتصال بالسيرفر');
    }
  }

  // نسي كلمة المرور الحالية، أو مسجل بقوقل وما عنده وحدة: رمز على إيميله ثم كلمة جديدة
  Future<void> _forgotPassword() async {
    final done = await Navigator.push<String>(
      context,
      MaterialPageRoute(builder: (_) => ForgotPasswordScreen(initialEmail: _email, signedIn: true)),
    );
    if (done == null || !mounted) return;
    final stillIn = await UserSession.isLoggedIn();
    if (!mounted) return;
    _currentPasswordController.clear();
    _newPasswordController.clear();
    _confirmPasswordController.clear();
    _showMessage(
      stillIn ? 'تم تغيير كلمة المرور' : 'تم تغيير كلمة المرور، سجّل دخولك بالكلمة الجديدة',
      type: SfToastType.success,
    );
    if (!stillIn) Navigator.of(context).popUntil((r) => r.isFirst);
  }

  Widget _field({
    required TextEditingController controller,
    required String label,
    required Color cardColor,
    required Color textColor,
    TextInputType? keyboardType,
    bool obscure = false,
    bool enabled = true,
  }) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      obscureText: obscure,
      enabled: enabled,
      style: TextStyle(color: textColor),
      decoration: InputDecoration(
        labelText: label,
        filled: true,
        fillColor: cardColor,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
      ),
    );
  }

  Widget _spinner() {
    return const SizedBox(
      height: 20,
      width: 20,
      child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
    );
  }

  ButtonStyle _buttonStyle() {
    return ElevatedButton.styleFrom(
      backgroundColor: AppColors.primary,
      foregroundColor: AppColors.textOnPrimary,
      padding: const EdgeInsets.symmetric(vertical: 16),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bgColor = isDark ? AppColors.darkBackground : AppColors.lightBackground;
    final cardColor = isDark ? AppColors.darkCard : AppColors.lightCard;
    final textColor = isDark ? AppColors.darkText : AppColors.textOnBackground;

    return Scaffold(
      backgroundColor: bgColor,
      appBar: AppBar(
        backgroundColor: bgColor,
        foregroundColor: AppPalette.of(context).brand,
        surfaceTintColor: Colors.transparent,
        title: Text('الإعدادات', style: AppText.h3(AppPalette.of(context).brand)),
        shape: Border(bottom: BorderSide(color: AppPalette.of(context).line)),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: AccountAvatar(
                  name: _savedName,
                  avatarUrl: _avatarUrl,
                  radius: 44,
                ),
              ),
              const SizedBox(height: 8),
              TextButton.icon(
                onPressed: _uploadingAvatar ? null : _changeAvatar,
                icon: _uploadingAvatar
                    ? const SizedBox(
                        height: 16,
                        width: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : const SfIcon('edit', size: 20, color: AppColors.accent),
                label: const Text('تغيير الصورة'),
                style: TextButton.styleFrom(foregroundColor: AppColors.accent),
              ),
              const SizedBox(height: 16),
              _field(
                controller: _nameController,
                label: 'الاسم',
                cardColor: cardColor,
                textColor: textColor,
              ),
              const SizedBox(height: 16),
              _field(
                controller: _emailController,
                label: 'البريد الإلكتروني (لا يمكن تغييره)',
                cardColor: cardColor,
                textColor: textColor,
                keyboardType: TextInputType.emailAddress,
                enabled: false,
              ),
              const SizedBox(height: 16),
              _field(
                controller: _phoneController,
                label: 'رقم الجوال (اختياري)',
                cardColor: cardColor,
                textColor: textColor,
                keyboardType: TextInputType.phone,
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: _savingProfile ? null : _saveProfile,
                style: _buttonStyle(),
                child: _savingProfile ? _spinner() : Row(mainAxisSize: MainAxisSize.min, children: const [
                        SfIcon('save', size: 20, color: AppColors.textOnPrimary),
                        SizedBox(width: 8),
                        Text('حفظ التغييرات'),
                      ]),
              ),
              const SfPushSwitch(),
              const SizedBox(height: 32),
              Divider(color: textColor.withValues(alpha: 0.2)),
              const SizedBox(height: 16),
              Text(
                'تغيير كلمة المرور',
                style: TextStyle(
                  color: textColor,
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'لازم تكون 8 خانات على الأقل وفيها حرف كبير وحرف صغير ورقم',
                style: TextStyle(
                  color: textColor.withValues(alpha: 0.7),
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 16),
              _field(
                controller: _currentPasswordController,
                label: 'كلمة المرور الحالية',
                cardColor: cardColor,
                textColor: textColor,
                obscure: _obscurePasswords,
              ),
              const SizedBox(height: 16),
              _field(
                controller: _newPasswordController,
                label: 'كلمة المرور الجديدة',
                cardColor: cardColor,
                textColor: textColor,
                obscure: _obscurePasswords,
              ),
              const SizedBox(height: 16),
              _field(
                controller: _confirmPasswordController,
                label: 'تأكيد كلمة المرور الجديدة',
                cardColor: cardColor,
                textColor: textColor,
                obscure: _obscurePasswords,
              ),
              Align(
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  onPressed: () {
                    setState(() => _obscurePasswords = !_obscurePasswords);
                  },
                  icon: Icon(
                    _obscurePasswords ? Icons.visibility_off : Icons.visibility,
                    size: 18,
                  ),
                  label: Text(_obscurePasswords ? 'إظهار' : 'إخفاء'),
                  style: TextButton.styleFrom(foregroundColor: textColor),
                ),
              ),
              const SizedBox(height: 8),
              ElevatedButton(
                onPressed: _changingPassword ? null : _changePassword,
                style: _buttonStyle(),
                child: _changingPassword
                    ? _spinner()
                    : Row(mainAxisSize: MainAxisSize.min, children: const [
                        SfIcon('lock', size: 20, color: AppColors.textOnPrimary),
                        SizedBox(width: 8),
                        Text('تغيير كلمة المرور'),
                      ]),
              ),
              const SizedBox(height: 4),
              Center(
                child: TextButton(
                  onPressed: _changingPassword || _email.isEmpty ? null : _forgotPassword,
                  child: const Text('نسيت كلمة المرور؟',
                      style: TextStyle(color: AppColors.accent, fontWeight: FontWeight.w700)),
                ),
              ),
              const SizedBox(height: 24),
              Center(
                child: TextButton.icon(
                  onPressed: () => launchUrl(
                    Uri.parse('https://www.sofraah.com/privacy'),
                    mode: LaunchMode.externalApplication,
                  ),
                  icon: const Icon(Icons.privacy_tip_outlined, size: 18),
                  label: const Text('سياسة الخصوصية'),
                  style: TextButton.styleFrom(foregroundColor: textColor),
                ),
              ),
              const SizedBox(height: 24),
              // ===== شركاؤنا =====
              Text(
                'شركاؤنا',
                style: TextStyle(color: textColor, fontWeight: FontWeight.w700, fontSize: 15),
              ),
              const SizedBox(height: 10),
              Material(
                color: Colors.transparent,
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () => launchUrl(
                    Uri.parse('https://useburj.com/get'),
                    mode: LaunchMode.externalApplication,
                  ),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: textColor.withValues(alpha: 0.2)),
                    ),
                    child: Row(
                      children: [
                        Image.asset('assets/partners/burj.png', width: 34, height: 32),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Burj', style: TextStyle(color: textColor, fontWeight: FontWeight.w700, fontSize: 15)),
                              Text('شريحة eSIM بإنترنت بلا حدود', style: TextStyle(color: textColor.withValues(alpha: 0.75), fontSize: 13)),
                            ],
                          ),
                        ),
                        Icon(Icons.open_in_new, size: 18, color: textColor.withValues(alpha: 0.7)),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// زر تشغيل وإيقاف الإشعارات (الإعدادات وصفحة الدخول، عشان الزائر يقدر يوقفها بعد)
class SfPushSwitch extends StatefulWidget {
  const SfPushSwitch({super.key});

  @override
  State<SfPushSwitch> createState() => _SfPushSwitchState();
}

class _SfPushSwitchState extends State<SfPushSwitch> {
  bool _busy = false;

  Future<void> _set(bool value) async {
    setState(() => _busy = true);
    final error = value ? await SfPush.enable() : await SfPush.disable();
    await SfPush.markAsked();
    if (!mounted) return;
    setState(() => _busy = false);
    SfToast.show(
      context,
      error ?? (value ? 'تفعّلت الإشعارات' : 'توقفت الإشعارات'),
      type: error == null ? SfToastType.success : SfToastType.error,
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!SfPush.supported) return const SizedBox.shrink();
    final pal = AppPalette.of(context);
    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: ValueListenableBuilder<bool>(
        valueListenable: SfPush.on,
        builder: (_, on, _) => SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          activeTrackColor: AppColors.accent,
          value: on,
          onChanged: _busy ? null : _set,
          title: Text('إشعارات سفرة',
              style: AppText.sans(size: 15, weight: FontWeight.w600, color: pal.ink)),
          subtitle: Text('وجهات ووصفات وفعاليات جديدة. توقفها متى ما تبي.',
              style: AppText.small(pal.ink3)),
        ),
      ),
    );
  }
}
