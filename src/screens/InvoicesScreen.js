 // src/screens/InvoicesScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, ActivityIndicator
} from 'react-native';
import { colors } from '../utils/colors';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, query, where, getDocs, doc, updateDoc, orderBy, limit } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const TABS = [
  { key: 'all', label: 'الكل' },
  { key: 'paid', label: 'مدفوعة' },
  { key: 'unpaid', label: 'غير مدفوعة' },
];

export default function InvoicesScreen({ navigation }) {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  // --- دالة المطابقة الآلية ---
  const runReconciliation = async (currentInvoices) => {
    try {
      // 1. جلب آخر إشعارات البنك للمقارنة
      const notifQ = query(collection(db, 'bank_notifications'), orderBy('createdAt', 'desc'), limit(50));
      const notifSnap = await getDocs(notifQ);
      const notifications = notifSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      const updates = [];

      currentInvoices.forEach(inv => {
        // نبحث عن تطابق فقط للفواتير غير المدفوعة
        if (inv.status === 'غير مدفوعة') {
          const match = notifications.find(notif => {
            const priceMatch = inv.amount?.toString() === notif.amount?.toString();
            const senderName = notif.senderName?.toLowerCase() || "";
            const clientName = inv.clientName?.toLowerCase() || "";
            const nameMatch = senderName.includes(clientName) || clientName.includes(senderName);
            
            return priceMatch && nameMatch;
          });

          if (match) {
            const invRef = doc(db, 'invoices', inv.docId);
            updates.push(updateDoc(invRef, {
              status: 'مدفوعة',
              bankNotificationId: match.id,
              reconciledAt: new Date()
            }));
            
            // تحديث الكائن محلياً ليظهر التغيير فوراً في الواجهة دون إعادة جلب
            inv.status = 'مدفوعة';
            inv.bankNotificationId = match.id;
          }
        }
      });

      if (updates.length > 0) {
        await Promise.all(updates);
        return true;
      }
    } catch (error) {
      console.error("Matching Error:", error);
    }
    return false;
  };

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      // 1. جلب الفواتير
      const q = query(collection(db, 'invoices'), where('userId', '==', user.id));
      const snap = await getDocs(q);
      let data = snap.docs.map(d => ({ docId: d.id, ...d.data() }));

      // 2. تشغيل عملية المطابقة (تعدل المصفوفة محلياً وتحدث Firebase)
      await runReconciliation(data);

      // 3. ترتيب البيانات
      data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      
      setInvoices(data);
      applyFilter(data, activeTab, search);
    } catch (e) { 
      console.error(e); 
    }
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { fetchInvoices(); }, []));

  const applyFilter = (data, tab, searchText) => {
    let result = data;
    if (tab === 'paid') result = result.filter(i => i.status === 'مدفوعة');
    if (tab === 'unpaid') result = result.filter(i => i.status === 'غير مدفوعة');
    if (searchText.trim()) {
      result = result.filter(i =>
        i.clientName?.includes(searchText) || i.phone?.includes(searchText)
      );
    }
    setFiltered(result);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    applyFilter(invoices, tab, search);
  };

  const handleSearch = (text) => {
    setSearch(text);
    applyFilter(invoices, activeTab, text);
  };

  const getAvatarColor = name => {
    const palette = ['#6C5CE7', '#00B894', '#E17055', '#0984E3', '#FDCB6E', '#A29BFE'];
    if (!name) return palette[0];
    let hash = 0;
    for (let c of name) hash += c.charCodeAt(0);
    return palette[hash % palette.length];
  };

  const getInitials = name => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : parts[0][0].toUpperCase();
  };

  const paidCount = invoices.filter(i => i.status === 'مدفوعة').length;
  const unpaidCount = invoices.filter(i => i.status === 'غير مدفوعة').length;

  const renderItem = ({ item }) => {
    const isPaid = item.status === 'مدفوعة';
    const isAutoMatched = isPaid && item.bankNotificationId;

    return (
      <TouchableOpacity
        style={[styles.card, { borderRightWidth: 3, borderRightColor: isPaid ? colors.success : colors.danger }]}
        onPress={() => navigation.navigate('InvoiceDetail', { invoice: item })}
        activeOpacity={0.8}
      >
        {/* <View style={[styles.avatar, { backgroundColor: getAvatarColor(item.clientName) }]}>
          <Text style={styles.avatarText}>{getInitials(item.clientName)}</Text>
        </View> */}

        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.clientName}>{item.clientName}</Text>
            {isAutoMatched && (
              <View style={styles.autoBadge}>
                <Ionicons name="flash" size={10} color={colors.success} />
                <Text style={styles.autoBadgeText}>تلقائي</Text>
              </View>
            )}
          </View>
          <Text style={styles.meta}>{item.phone}</Text>
          <Text style={styles.meta}>{item.date} • {item.time}</Text>
        </View>

        <View style={styles.right}>
          <Text style={styles.amount}>₪{item.amount}</Text>
          <View style={[styles.badge, { backgroundColor: isPaid ? '#1A3A2A' : '#3A1A1A' }]}>
            <Ionicons
              name={isPaid ? 'checkmark' : 'close'}
              size={10}
              color={isPaid ? colors.success : colors.danger}
            />
            <Text style={[styles.badgeText, { color: isPaid ? colors.success : colors.danger }]}>
              {item.status}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddInvoice')}>
          <Ionicons name="add" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.title}>سجل الفواتير</Text>
        {/* <View style={styles.addBtn} /> */}
      </View>

      <View style={styles.searchWrapper}>
        <Ionicons name="search-outline" size={18} color={colors.primary} />
        <TextInput
          style={styles.searchInput}
          placeholder="ابحث عن اسم أو رقم جوال..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={handleSearch}
          textAlign="right"
        />
      </View>

      <View style={styles.tabs}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => handleTabChange(tab.key)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
              {tab.key === 'paid' && ` (${paidCount})`}
              {tab.key === 'unpaid' && ` (${unpaidCount})`}
              {tab.key === 'all' && ` (${invoices.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading
        ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} size="large" />
        : (
          <FlatList
            data={filtered}
            keyExtractor={i => i.docId}
            renderItem={renderItem}
            contentContainerStyle={{ padding: 16, paddingTop: 8 }}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Ionicons name="document-outline" size={40} color={colors.textMuted} />
                <Text style={styles.empty}>لا توجد فواتير</Text>
              </View>
            }
          />
        )
      }
    </View>
  );
}

// ... الستايلات (Styles) تبقى كما هي بدون تغيير ...
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16 },
  title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  addBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  searchWrapper: { flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: colors.bgCard, marginHorizontal: 16, borderRadius: 12, paddingHorizontal: 14, gap: 8, marginBottom: 12, borderWidth: 1, borderColor: colors.border, height: 46 },
  searchInput: { flex: 1, height: 46, color: colors.textPrimary, fontSize: 14 },
  tabs: { flexDirection: 'row-reverse', paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border },
  tabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 13, color: colors.textSecondary },
  tabTextActive: { color: '#000', fontWeight: '700' },
  card: { backgroundColor: colors.bgCard, borderRadius: 12, padding: 14, flexDirection: 'row-reverse', alignItems: 'center', marginBottom: 10, gap: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  avatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginBottom: 2 },
  clientName: { color: colors.textPrimary, fontWeight: '600', fontSize: 15 },
  autoBadge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 2, backgroundColor: colors.success + '22', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  autoBadgeText: { color: colors.success, fontSize: 10, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 12, textAlign: 'right', marginTop: 1 },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { color: colors.primary, fontWeight: '800', fontSize: 16 },
  badge: { flexDirection: 'row-reverse', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  emptyBox: { alignItems: 'center', marginTop: 60, gap: 10 },
  empty: { color: colors.textMuted, fontSize: 14 },
});