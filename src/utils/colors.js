// src/utils/colors.js
export const colors = {
  // خلفيات
  // 1E293C
  bg: '#1E293C',
  bgCard: '#0F172A',
  bgCardLight: '#1C2230',
  bgInput: '#0F172A',
//  
  // ألوان رئيسية
  primary: '#F5A623',      // البرتقالي / الذهبي
  primaryDark: '#C8851B',
  accent: '#6C5CE7',       // البنفسجي

  // حالات
  success: '#2ECC71',      // مدفوعة
  danger: '#E74C3C',       // غير مدفوعة
  warning: '#F39C12',

  // نصوص
  textPrimary: '#FFFFFF',
  textSecondary: '#8B98A5',
  textMuted: '#4A5568',

  // حدود
  border: '#21262D',
  borderLight: '#30363D',
};

export const typography = {
  title: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  subtitle: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  body: { fontSize: 14, fontWeight: '400', color: colors.textSecondary },
  small: { fontSize: 12, fontWeight: '400', color: colors.textMuted },
  amount: { fontSize: 16, fontWeight: '700', color: colors.primary },
};
