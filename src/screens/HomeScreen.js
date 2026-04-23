// src/screens/HomeScreen.js
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { colors } from "../utils/colors";
import { useAuth } from "../context/AuthContext";
import { db } from "../services/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, paid: 0, unpaid: 0 });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const invQ = query(
        collection(db, "invoices"),
        where("userId", "==", user.id),
      );
      const invSnap = await getDocs(invQ);
      const invoices = invSnap.docs.map((d) => d.data());
      const paid = invoices.filter((i) => i.status === "مدفوعة").length;
      const unpaid = invoices.filter((i) => i.status === "غير مدفوعة").length;
      setStats({ total: invoices.length, paid, unpaid });

      const notifQ = query(
        collection(db, "bank_notifications"),
        orderBy("createdAt", "desc"),
        limit(10),
      );
      const notifSnap = await getDocs(notifQ);
      const notifData = notifSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      notifData.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      setNotifications(notifData);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, []),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const formatTime = (createdAt) => {
    if (!createdAt?.seconds) return "";
    const date = new Date(createdAt.seconds * 1000);
    const now = new Date();
    const diffMins = Math.floor((now - date) / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffMins < 1) return "الآن";
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    return `منذ ${diffDays} يوم`;
  };

  if (loading)
    return (
      <View
        style={[
          styles.container,
          { justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>الاشعارات التلقائية</Text>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsRow}>
        <StatCard
          label="إشعارات البنك"
          value={notifications.length} 
          color={colors.primary}
        />
      </View>

      {/* Bank Notifications */}
      <View style={styles.section}>
        {/* <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>إشعارات البنك</Text>
          <Text style={styles.sectionCount}>{notifications.length}</Text>
        </View> */}

        {notifications.length === 0 ? (
          <Text style={styles.empty}>لا توجد إشعارات</Text>
        ) : (
          notifications.map((n) => (
            <NotifCard key={n.id} notif={n} time={formatTime(n.createdAt)} />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const StatCard = ({ label, value, color }) => (
  <View style={[styles.statCard, { borderTopColor: color }]}>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const NotifCard = ({ notif, time }) => {
  const isPositive = notif.status === "1" || notif.status === "مكتمل";
  return (
 <View style={styles.notifCard}>
  {/* نقطة الحالة */}
  <View
    style={[
      styles.notifDot,
      { backgroundColor:colors.success  },
    ]}
  />

  <View style={styles.notifContent}>
    <View style={styles.notifRow}>
      
      {/* القسم الأيمن: النص + الاسم */}
      <View style={styles.rightSection}>
        <Text style={styles.notifText} numberOfLines={1}>
          {notif.rawText}
        </Text>
        {notif.senderName ? (
          <Text style={styles.notifSender} numberOfLines={1}>
            {notif.senderName}
          </Text>
        ) : null}
                <Text style={styles.notifAmount}>₪{notif.amount}</Text>

      </View>

      {/* القسم الأيسر: المبلغ والوقت */}
      <View style={styles.leftSection}>
         {time ? <Text style={styles.notifTime}>{time}</Text> : null}
      </View>

    </View>
  </View>
</View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  title: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  statsRow: {
    flexDirection: "row-reverse",
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    padding: 8,
    alignItems: "center",
    borderTopWidth: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { fontSize: 22, fontWeight: "800", marginBottom: 4 },
  statLabel: { fontSize: 11, color: colors.textSecondary, textAlign: "center" },
  section: { paddingHorizontal: 16, marginBottom: 20 },
  sectionHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "right",
  },
  sectionCount: {
    fontSize: 12,
    color: colors.textMuted,
    backgroundColor: colors.bgCard,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  empty: { color: colors.textMuted, textAlign: "center", marginTop: 20 },
  notifCard: {
backgroundColor: colors.bgCard,
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row-reverse', // لتبدأ النقطة من اليمين
    marginBottom: 4,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  notifDot: {
width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  notifContent: { flex: 1 },
  notifRow: {
 flexDirection: 'row-reverse', // ترتيب العناصر من اليمين لليسار
    justifyContent: 'space-between', // يدفع القسم الأيمن لليمين والأيسر لليسار
    alignItems: 'center',
  },
  rightSection: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    flex: 1, // يأخذ المساحة المتاحة
  },
  leftSection: {
    alignItems: 'flex-start', // محاذاة المحتوى لليسار
    gap: 2,
  },
  notifText: {
color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  notifSender: {
color: colors.textSecondary,
    fontSize: 13,
  },
  notifAmount: {
color: '#FFD700', // اللون الذهبي
    fontWeight: 'bold',
    fontSize: 13,
  },
  timeRow: {
    flexDirection: "row-reverse",
    marginTop: 4,
  },
  notifTime: {
color: colors.textMuted,
    fontSize: 10,
    textAlign: 'left',
  },
});


