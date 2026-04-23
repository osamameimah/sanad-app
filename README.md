# 📱 سند - تطبيق إدارة الفواتير

تطبيق موبايل مبني بـ React Native + Expo + Firebase

---

## 📁 هيكل المشروع

```
SandApp/
├── App.js                          # نقطة الدخول الرئيسية
├── app.json                        # إعدادات Expo
├── package.json                    # المكتبات والتبعيات
├── babel.config.js                 # إعدادات Babel
└── src/
    ├── context/
    │   └── AuthContext.js          # إدارة حالة المستخدم
    ├── navigation/
    │   └── AppNavigator.js         # إعداد التنقل بين الشاشات
    ├── screens/
    │   ├── LoginScreen.js          # شاشة تسجيل الدخول
    │   ├── HomeScreen.js           # الشاشة الرئيسية + الإشعارات
    │   ├── InvoicesScreen.js       # قائمة الفواتير
    │   ├── AddInvoiceScreen.js     # إضافة فاتورة جديدة
    │   ├── InvoiceDetailScreen.js  # تفاصيل الفاتورة
    │   ├── ArchiveScreen.js        # أرشيف الفواتير
    │   └── SettingsScreen.js       # الإعدادات والباقات
    ├── services/
    │   └── firebase.js             # إعداد Firebase
    └── utils/
        └── colors.js               # الألوان والثيمات
```

---

## 🚀 خطوات التثبيت والتشغيل

### 1. المتطلبات الأساسية

تأكد من تثبيت هذه الأدوات أولاً:

- **Node.js** (الإصدار 18+): https://nodejs.org
- **Git**: https://git-scm.com
- **Expo Go** (على هاتفك): من App Store أو Google Play

### 2. إنشاء مشروع Firebase

1. اذهب إلى https://console.firebase.google.com
2. انقر **Add project** وأدخل اسم المشروع
3. من القائمة الجانبية → **Firestore Database** → **Create database** → اختر **Start in test mode**
4. من القائمة الجانبية → **Authentication** → لا حاجة لتفعيلها (نستخدم Firestore للمصادقة)
5. من أيقونة الترس ⚙️ → **Project settings** → قسم **Your apps** → انقر أيقونة **</>** (Web)
6. انسخ بيانات `firebaseConfig`

### 3. إعداد Firebase في المشروع

افتح الملف: `src/services/firebase.js`

استبدل القيم الوهمية ببياناتك:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456:web:abc123"
};
```

### 4. إعداد Firestore Collections

في لوحة تحكم Firebase → Firestore، أنشئ هذه المجموعات يدوياً أو تلقائياً عند أول استخدام:

| Collection | الوصف |
|---|---|
| `users` | بيانات المستخدمين |
| `invoices` | الفواتير |
| `bank_notifications` | إشعارات البنك |
| `packages` | الباقات المتاحة |
| `payment_history` | سجل المدفوعات |
| `subscription_requests` | طلبات تغيير الباقة |

**أضف مستخدم تجريبي في `users`:**
```
fullName: "اسمك الكامل"
phone: "0599123456"
password: "your_password"
role: "admin"
status: "نشط"
packageName: "الاحترافية"
monthlyCost: "150"
durationDays: "30"
companyName: "اسم شركتك"
```

**أضف باقة في `packages`:**
```
name: "الاحترافية"
price: "150"
type: "احترافية"
features: ["دعم 24/7", "تقارير متقدمة"]
```

### 5. تثبيت التطبيق

افتح Terminal أو Command Prompt في مجلد المشروع:

```bash
# الدخول إلى مجلد المشروع
cd SandApp

# تثبيت المكتبات
npm install

# تشغيل التطبيق
npx expo start
```

### 6. تشغيل التطبيق على هاتفك

بعد تشغيل الأمر السابق سيظهر **QR Code** في الـ Terminal:

- **Android**: افتح تطبيق **Expo Go** وامسح الـ QR Code
- **iPhone**: افتح كاميرا الهاتف وامسح الـ QR Code

> **ملاحظة**: يجب أن يكون الهاتف والكمبيوتر على نفس الشبكة WiFi

---

## 📱 شاشات التطبيق

| الشاشة | الوصف |
|---|---|
| **تسجيل الدخول** | إدخال رقم الهاتف وكلمة المرور |
| **الرئيسية** | إحصائيات الفواتير + إشعارات البنك |
| **الفواتير** | قائمة الفواتير مع فلتر وبحث |
| **إضافة فاتورة** | نموذج إضافة فاتورة جديدة |
| **تفاصيل الفاتورة** | عرض التفاصيل + تغيير الحالة + الأرشفة |
| **الأرشيف** | الفواتير المؤرشفة مع فلتر بالشهر |
| **الإعدادات** | بيانات المستخدم + معلومات الباقة + تغيير الباقة |

---

## 🔧 حل المشاكل الشائعة

**خطأ في Firebase:**
- تأكد من إدخال بيانات `firebaseConfig` الصحيحة
- تأكد من إعداد Firestore بوضع **Test mode**

**المكتبات لا تُثبَّت:**
```bash
npm install --legacy-peer-deps
```

**التطبيق لا يتصل بالهاتف:**
- تأكد من اتصال الهاتف والكمبيوتر بنفس الشبكة
- جرب: `npx expo start --tunnel`

---

## 🎨 التصميم

- **ثيم**: داكن (Dark Mode)
- **الألوان الرئيسية**: ذهبي `#F5A623` + بنفسجي `#6C5CE7`
- **اللغة**: العربية (RTL)
