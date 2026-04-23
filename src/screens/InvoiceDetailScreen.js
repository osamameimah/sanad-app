 // src/screens/InvoiceDetailScreen.js
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, ScrollView, Platform
} from 'react-native';
import { colors } from '../utils/colors';
import { db } from '../services/firebase';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

// دالة تأكيد تعمل على الويب والموبايل
const showConfirm = (title, message, onConfirm) => {
  if (Platform.OS === 'web') {
    const confirmed = window.confirm(`${title}\n${message}`);
    if (confirmed && onConfirm) onConfirm();
  } else {
    const { Alert } = require('react-native');
    Alert.alert(title, message, [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'تأكيد', style: 'destructive', onPress: onConfirm },
    ]);
  }
};

export default function InvoiceDetailScreen({ route, navigation }) {
  const { invoice } = route.params;
  const [loading, setLoading] = useState(false);
  const isPaid = invoice.status === 'مدفوعة';

  const toggleStatus = async () => {
    const newStatus = isPaid ? 'غير مدفوعة' : 'مدفوعة';
    showConfirm(
      'تغيير الحالة',
      `هل تريد تغيير الحالة إلى "${newStatus}"؟`,
      async () => {
        setLoading(true);
        await updateDoc(doc(db, 'invoices', invoice.docId), { status: newStatus });
        setLoading(false);
        navigation.goBack();
      }
    );
  };

  const handleDelete = () => {
    showConfirm(
      'حذف الفاتورة',
      'هل أنت متأكد من حذف هذه الفاتورة؟',
      async () => {
        setLoading(true);
        await deleteDoc(doc(db, 'invoices', invoice.docId));
        setLoading(false);
        navigation.goBack();
      }
    );
  };

  const handleArchive = () => {
    showConfirm(
      'أرشفة الفاتورة',
      'هل تريد أرشفة هذه الفاتورة؟',
      async () => {
        setLoading(true);
        await updateDoc(doc(db, 'invoices', invoice.docId), { isArchived: true });
        setLoading(false);
        navigation.goBack();
      }
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleDelete} disabled={loading}>
          <Ionicons name="trash-outline" size={22} color={colors.danger} />
        </TouchableOpacity>
        <Text style={styles.title}>تفاصيل الفاتورة</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-forward" size={22} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      )}

      <ScrollView style={styles.body}>
        {/* رقم الفاتورة + الحالة */}
        <View style={styles.invNumRow}>
          <Text style={styles.invNum}>{invoice.invoiceNumber}</Text>
          <View style={[styles.badge, { backgroundColor: isPaid ? '#1A3A2A' : '#3A1A1A' }]}>
            <Text style={[styles.badgeText, { color: isPaid ? colors.success : colors.danger }]}>
              {invoice.status}
            </Text>
          </View>
        </View>

        {/* المبلغ */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>المبلغ</Text>
          <Text style={styles.amountValue}>₪{invoice.amount}</Text>
        </View>

        {/* التفاصيل */}
        <View style={styles.detailsCard}>
          <DetailRow label="اسم العميل" value={invoice.clientName} />
          <DetailRow label="رقم الهاتف" value={invoice.phone} />
          <DetailRow label="التاريخ" value={`${invoice.date} ${invoice.time}`} />
          {invoice.notes ? <DetailRow label="الملاحظات" value={invoice.notes} /> : null}
          {invoice.bankNotificationId
            ? <DetailRow label="رقم التحويل" value={invoice.bankNotificationId} />
            : null
          }
        </View>

        {/* زر تغيير الحالة */}
        <TouchableOpacity
          style={[styles.statusBtn, { backgroundColor: isPaid ? '#3A1A1A' : '#1A3A2A' }]}
          onPress={toggleStatus}
          disabled={loading}
        >
          <Ionicons
            name={isPaid ? 'close-circle-outline' : 'checkmark-circle-outline'}
            size={20}
            color={isPaid ? colors.danger : colors.success}
          />
          <Text style={[styles.statusBtnText, { color: isPaid ? colors.danger : colors.success }]}>
            {isPaid ? 'تحديد كغير مدفوعة' : 'تحديد كمدفوعة'}
          </Text>
        </TouchableOpacity>

        {/* زر الأرشفة */}
        <TouchableOpacity style={styles.archiveBtn} onPress={handleArchive} disabled={loading}>
          <Ionicons name="archive-outline" size={18} color={colors.textSecondary} />
          <Text style={styles.archiveBtnText}>أرشفة الفاتورة</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const DetailRow = ({ label, value }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailValue}>{value}</Text>
    <Text style={styles.detailLabel}>{label}</Text>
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
  loadingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#00000044', zIndex: 99,
  },
  body: { padding: 16 },
  invNumRow: {
    flexDirection: 'row-reverse', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 16,
  },
  invNum: { color: colors.textMuted, fontSize: 13 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 },
  badgeText: { fontWeight: '600', fontSize: 13 },
  amountCard: {
    backgroundColor: colors.bgCard, borderRadius: 14,
    padding: 24, alignItems: 'center',
    marginBottom: 16, borderWidth: 1, borderColor: colors.border,
  },
  amountLabel: { color: colors.textSecondary, fontSize: 13, marginBottom: 8 },
  amountValue: { color: colors.primary, fontSize: 40, fontWeight: '800' },
  detailsCard: {
    backgroundColor: colors.bgCard, borderRadius: 14,
    padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  detailRow: {
    flexDirection: 'row-reverse', justifyContent: 'space-between',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  detailLabel: { color: colors.textMuted, fontSize: 13 },
  detailValue: {
    color: colors.textPrimary, fontSize: 14, fontWeight: '500',
    flex: 1, textAlign: 'right', marginRight: 12,
  },
  statusBtn: {
    borderRadius: 12, height: 50,
    flexDirection: 'row-reverse',
    justifyContent: 'center', alignItems: 'center',
    gap: 8, marginBottom: 12,
  },
  statusBtnText: { fontWeight: '700', fontSize: 15 },
  archiveBtn: {
    flexDirection: 'row-reverse', justifyContent: 'center',
    alignItems: 'center', gap: 6, paddingVertical: 14,
  },
  archiveBtnText: { color: colors.textSecondary, fontSize: 14 },
});