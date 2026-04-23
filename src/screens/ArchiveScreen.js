// src/screens/ArchiveScreen.js
import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TextInput, TouchableOpacity, ActivityIndicator
} from 'react-native';
import { colors } from '../utils/colors';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

export default function ArchiveScreen({ navigation }) {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState('');
  const [search, setSearch] = useState('');

  const MONTHS = [
    { label: 'يناير', value: '01' }, { label: 'فبراير', value: '02' },
    { label: 'مارس', value: '03' }, { label: 'أبريل', value: '04' },
    { label: 'مايو', value: '05' }, { label: 'يونيو', value: '06' },
    { label: 'يوليو', value: '07' }, { label: 'أغسطس', value: '08' },
    { label: 'سبتمبر', value: '09' }, { label: 'أكتوبر', value: '10' },
    { label: 'نوفمبر', value: '11' }, { label: 'ديسمبر', value: '12' },
  ];

  const fetchArchived = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'invoices'),
        where('userId', '==', user.id),
        where('isArchived', '==', true)
      );
      const snap = await getDocs(q);
      const data = snap.docs.map(d => ({ docId: d.id, ...d.data() }));
      setInvoices(data);
      applyFilter(data, month, search);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { fetchArchived(); }, []));

  const applyFilter = (data, m, s) => {
    let result = data;
    if (m) result = result.filter(i => i.month === m);
    if (s.trim()) result = result.filter(i => i.clientName?.includes(s));
    setFiltered(result);
  };

  const handleMonthSelect = (m) => {
    const selected = month === m ? '' : m;
    setMonth(selected);
    applyFilter(invoices, selected, search);
  };

  const handleSearch = (text) => {
    setSearch(text);
    applyFilter(invoices, month, text);
  };

  const getAvatarColor = name => {
    const palette = ['#6C5CE7', '#00B894', '#E17055', '#0984E3', '#FDCB6E'];
    if (!name) return palette[0];
    let hash = 0;
    for (let c of name) hash += c.charCodeAt(0);
    return palette[hash % palette.length];
  };

  const getInitials = name => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]) : parts[0][0];
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {/* <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-forward" size={22} color={colors.textSecondary} />
        </TouchableOpacity> */}
        <Text style={styles.title}>الأرشيف</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* Month picker */}
      <View style={styles.section}>
        <Text style={styles.label}>الشهر التاريخي</Text>
        <View style={styles.pickerBox}>
          <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
          <Text style={styles.pickerText}>
            {month ? MONTHS.find(m => m.value === month)?.label : 'اختر الشهر...'}
          </Text>
        </View>
        <FlatList
          data={MONTHS}
          horizontal showsHorizontalScrollIndicator={false}
          keyExtractor={m => m.value}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.monthChip, month === item.value && styles.monthChipActive]}
              onPress={() => handleMonthSelect(item.value)}
            >
              <Text style={[styles.monthText, month === item.value && styles.monthTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ gap: 6, paddingVertical: 8 }}
        />
      </View>

      {/* Search */}
      <View style={styles.searchWrapper}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="اكتب اسم العميل للبحث..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={handleSearch}
          textAlign="right"
        />
      </View>

      {loading
        ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} size="large" />
        : filtered.length === 0
          ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="folder-outline" size={60} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>استعراض فواتير الأرشيف</Text>
              <Text style={styles.emptySub}>اختر شهراً أو اكتب اسماً لبدء في عرض النتائج</Text>
            </View>
          )
          : (
            <FlatList
              data={filtered}
              keyExtractor={i => i.docId}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => {
                const isPaid = item.status === 'مدفوعة';
                return (
                  <View style={styles.card}>
                    <View style={[styles.avatar, { backgroundColor: getAvatarColor(item.clientName) }]}>
                      <Text style={styles.avatarText}>{getInitials(item.clientName)}</Text>
                    </View>
                    <View style={styles.info}>
                      <Text style={styles.clientName}>{item.clientName}</Text>
                      <Text style={styles.meta}>{item.date}</Text>
                    </View>
                    <View style={styles.right}>
                      <Text style={styles.amount}>₪{item.amount}</Text>
                      <View style={[styles.badge, { backgroundColor: isPaid ? '#1A3A2A' : '#3A1A1A' }]}>
                        <Text style={[styles.badgeText, { color: isPaid ? colors.success : colors.danger }]}>
                          {item.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              }}
            />
          )
      }
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
  section: { paddingHorizontal: 16, marginBottom: 8 },
  label: { color: colors.textMuted, fontSize: 12, textAlign: 'right', marginBottom: 6 },
  pickerBox: {
    flexDirection: 'row-reverse', alignItems: 'center',
    backgroundColor: colors.bgCard, borderRadius: 10,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 14, height: 44, gap: 8,
  },
  pickerText: { color: colors.textSecondary, flex: 1, textAlign: 'right' },
  monthChip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, backgroundColor: colors.bgCard,
    borderWidth: 1, borderColor: colors.border,
  },
  monthChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  monthText: { color: colors.textSecondary, fontSize: 13 },
  monthTextActive: { color: '#000', fontWeight: '700' },
  searchWrapper: {
    flexDirection: 'row-reverse', alignItems: 'center',
    backgroundColor: colors.bgCard, marginHorizontal: 16,
    borderRadius: 10, paddingHorizontal: 14, gap: 8,
    marginBottom: 12, borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, height: 44, color: colors.textPrimary, fontSize: 14 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 8 },
  emptySub: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
  card: {
    backgroundColor: colors.bgCard, borderRadius: 12, padding: 14,
    flexDirection: 'row-reverse', alignItems: 'center',
    marginBottom: 10, gap: 12, borderWidth: 1, borderColor: colors.border,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  info: { flex: 1 },
  clientName: { color: colors.textPrimary, fontWeight: '600', fontSize: 15, textAlign: 'right' },
  meta: { color: colors.textMuted, fontSize: 12, textAlign: 'right', marginTop: 2 },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { color: colors.primary, fontWeight: '800', fontSize: 16 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '600' },
});
