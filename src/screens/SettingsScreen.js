 // src/screens/SettingsScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Platform
} from 'react-native';
import { colors } from '../utils/colors';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, addDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

// دالة تنبيه تعمل على الويب والموبايل
const showAlert = (title, message, onConfirm) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
    if (onConfirm) onConfirm();
  } else {
    const { Alert } = require('react-native');
    if (onConfirm) {
      Alert.alert(title, message, [{ text: 'حسناً', onPress: onConfirm }]);
    } else {
      Alert.alert(title, message);
    }
  }
};

const showConfirm = (title, message, onConfirm) => {
  if (Platform.OS === 'web') {
    const confirmed = window.confirm(`${title}\n${message}`);
    if (confirmed && onConfirm) onConfirm();
  } else {
    const { Alert } = require('react-native');
    Alert.alert(title, message, [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'تأكيد', onPress: onConfirm },
    ]);
  }
};

export default function SettingsScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showPackages, setShowPackages] = useState(false);
  const [packages, setPackages] = useState([]);
  const [pkgLoading, setPkgLoading] = useState(false);

  const fetchPackages = async () => {
    setPkgLoading(true);
    try {
      const snap = await getDocs(collection(db, 'packages'));
      setPackages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
    setPkgLoading(false);
  };

  const handleShowPackages = () => {
    if (!showPackages) fetchPackages();
    setShowPackages(!showPackages);
  };

  const requestPackageChange = (pkg) => {
    showConfirm(
      'طلب تغيير الباقة',
      `هل تريد الانتقال إلى باقة "${pkg.name}" بسعر ₪${pkg.price}/شهر؟`,
      async () => {
        setLoading(true);
        try {
          await addDoc(collection(db, 'subscription_requests'), {
            fullName: user.fullName,
            phone: user.phone,
            companyName: user.companyName || '',
            packageId: pkg.id,
            packageName: pkg.name,
            duration: '30',
            status: 'قيد المراجعة',
            createdAt: serverTimestamp(),
          });
          showAlert('تم ✓', 'تم إرسال طلب تغيير الباقة بنجاح، سيتم مراجعته قريباً');
          setShowPackages(false);
        } catch (e) {
          console.error(e);
          showAlert('خطأ', 'حدث خطأ أثناء إرسال الطلب');
        }
        setLoading(false);
      }
    );
  };

  const handleLogout = () => {
    showConfirm(
      'تسجيل الخروج',
      'هل أنت متأكد من تسجيل الخروج؟',
      logout
    );
  };

  const getStatusColor = (status) => {
    if (status === 'نشط') return colors.success;
    if (status === 'موقوف') return colors.danger;
    return colors.warning;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {/* <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-forward" size={22} color={colors.textSecondary} />
        </TouchableOpacity> */}
        <Text style={styles.title}>الإعدادات</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView style={styles.body}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>
              {user?.fullName?.[0] || '?'}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.fullName}</Text>
            <Text style={styles.profilePhone}>{user?.phone}</Text>
            {user?.companyName && (
              <Text style={styles.profileCompany}>{user.companyName}</Text>
            )}
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(user?.status) + '22' }]}>
              <Text style={[styles.statusText, { color: getStatusColor(user?.status) }]}>
                {user?.status}
              </Text>
            </View>
          </View>
        </View>

        {/* Subscription Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>معلومات الاشتراك</Text>
          <InfoRow label="الباقة الحالية" value={user?.packageName} valueColor={colors.primary} />
          <InfoRow label="التكلفة الشهرية" value={`₪${user?.monthlyCost}`} />
          <InfoRow label="مدة الاشتراك" value={`${user?.durationDays} يوم`} />
          {user?.subscriptionStartDate && (
            <InfoRow
              label="تاريخ البداية"
              value={user.subscriptionStartDate?.toDate?.()?.toLocaleDateString('ar') || ''}
            />
          )}
          {user?.subscriptionEndDate && (
            <InfoRow
              label="تاريخ الانتهاء"
              value={user.subscriptionEndDate?.toDate?.()?.toLocaleDateString('ar') || ''}
            />
          )}
        </View>

        {/* Change Package */}
        <TouchableOpacity style={styles.actionBtn} onPress={handleShowPackages}>
          <Ionicons name="swap-horizontal-outline" size={20} color={colors.primary} />
          <Text style={styles.actionBtnText}>تغيير الباقة</Text>
          <Ionicons
            name={showPackages ? 'chevron-up' : 'chevron-down'}
            size={18} color={colors.textMuted}
          />
        </TouchableOpacity>

        {showPackages && (
          <View style={styles.packagesContainer}>
            {pkgLoading
              ? <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
              : packages.length === 0
                ? <Text style={styles.noPackages}>لا توجد باقات متاحة</Text>
                : packages.map(pkg => (
                  <TouchableOpacity
                    key={pkg.id}
                    style={[
                      styles.pkgCard,
                      user?.packageName === pkg.name && styles.pkgCardActive
                    ]}
                    onPress={() => requestPackageChange(pkg)}
                    disabled={loading}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pkgName}>{pkg.name}</Text>
                      <Text style={styles.pkgType}>{pkg.type}</Text>
                      {pkg.features?.map((f, i) => (
                        <View key={i} style={styles.pkgFeatureRow}>
                          <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                          <Text style={styles.pkgFeature}>{f}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={styles.pkgPriceBox}>
                      <Text style={styles.pkgPrice}>₪{pkg.price}</Text>
                      <Text style={styles.pkgPriceSub}>/شهر</Text>
                      {user?.packageName === pkg.name && (
                        <View style={styles.currentBadge}>
                          <Text style={styles.currentBadgeText}>حالية</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))
            }
          </View>
        )}

        {loading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.primary} size="small" />
            <Text style={styles.loadingText}>جاري إرسال الطلب...</Text>
          </View>
        )}

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const InfoRow = ({ label, value, valueColor }) => (
  <View style={styles.infoRow}>
    <Text style={[styles.infoValue, valueColor && { color: valueColor }]}>{value}</Text>
    <Text style={styles.infoLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  body: { padding: 16 },
  profileCard: {
    backgroundColor: colors.bgCard, borderRadius: 16, padding: 20,
    flexDirection: 'row-reverse', gap: 16, marginBottom: 16,
    borderWidth: 1, borderColor: colors.border, alignItems: 'flex-start',
  },
  profileAvatar: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  profileAvatarText: { fontSize: 24, fontWeight: '700', color: '#000' },
  profileInfo: { flex: 1 },
  profileName: { color: colors.textPrimary, fontSize: 17, fontWeight: '700', textAlign: 'right' },
  profilePhone: { color: colors.textSecondary, fontSize: 13, textAlign: 'right', marginTop: 2 },
  profileCompany: { color: colors.textMuted, fontSize: 12, textAlign: 'right', marginTop: 2 },
  statusBadge: {
    alignSelf: 'flex-end', marginTop: 6,
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10,
  },
  statusText: { fontSize: 12, fontWeight: '600' },
  card: {
    backgroundColor: colors.bgCard, borderRadius: 14, padding: 16,
    marginBottom: 16, borderWidth: 1, borderColor: colors.border,
  },
  cardTitle: {
    color: colors.primary, fontSize: 14, fontWeight: '700',
    textAlign: 'right', marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row-reverse', justifyContent: 'space-between',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  infoLabel: { color: colors.textMuted, fontSize: 13 },
  infoValue: { color: colors.textPrimary, fontSize: 14, fontWeight: '500' },
  actionBtn: {
    backgroundColor: colors.bgCard, borderRadius: 12, padding: 16,
    flexDirection: 'row-reverse', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 8,
    borderWidth: 1, borderColor: colors.border,
  },
  actionBtnText: { color: colors.textPrimary, fontSize: 15, flex: 1, textAlign: 'right', marginRight: 10 },
  packagesContainer: { gap: 10, marginBottom: 16 },
  noPackages: { color: colors.textMuted, textAlign: 'center', paddingVertical: 20 },
  pkgCard: {
    backgroundColor: colors.bgCard, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: colors.border,
    flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center',
  },
  pkgCardActive: { borderColor: colors.primary, borderWidth: 2 },
  pkgName: { color: colors.textPrimary, fontWeight: '700', fontSize: 15, textAlign: 'right' },
  pkgType: { color: colors.textMuted, fontSize: 12, textAlign: 'right', marginBottom: 8 },
  pkgFeatureRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginBottom: 3 },
  pkgFeature: { color: colors.textSecondary, fontSize: 12 },
  pkgPriceBox: { alignItems: 'center', gap: 4 },
  pkgPrice: { color: colors.primary, fontSize: 20, fontWeight: '800' },
  pkgPriceSub: { fontSize: 11, color: colors.textMuted },
  currentBadge: {
    backgroundColor: colors.primary + '22', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 2, marginTop: 4,
  },
  currentBadgeText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  loadingRow: {
    flexDirection: 'row-reverse', alignItems: 'center',
    justifyContent: 'center', gap: 8, marginBottom: 16,
  },
  loadingText: { color: colors.textSecondary, fontSize: 13 },
  logoutBtn: {
    flexDirection: 'row-reverse', alignItems: 'center',
    justifyContent: 'center', gap: 8,
    paddingVertical: 16, marginBottom: 40,
  },
  logoutText: { color: colors.danger, fontSize: 16, fontWeight: '600' },
});