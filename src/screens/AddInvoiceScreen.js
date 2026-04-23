 // src/screens/AddInvoiceScreen.js
import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, ScrollView,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { colors } from "../utils/colors";
import { useAuth } from "../context/AuthContext";
import { db } from "../services/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";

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

export default function AddInvoiceScreen({ navigation }) {
  const { user } = useAuth();
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  // أخطاء التحقق
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!clientName.trim()) newErrors.clientName = 'اسم العميل مطلوب';
    if (!phone.trim()) newErrors.phone = 'رقم الهاتف مطلوب';
    if (!amount.trim()) newErrors.amount = 'المبلغ مطلوب';
    else if (isNaN(parseFloat(amount))) newErrors.amount = 'المبلغ يجب أن يكون رقماً';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const generateInvoiceNumber = () => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const random = Math.floor(Math.random() * 9000 + 1000);
    return `INV-${month}-00-${random}`;
  };

  const handleSave = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const now = new Date();
      const day = String(now.getDate()).padStart(2, "0");
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const year = String(now.getFullYear());
      const dateStr = `${day}-${month}-${year}`;
      const timeStr = now.toTimeString().substring(0, 8);

      await addDoc(collection(db, "invoices"), {
        clientName: clientName.trim(),
        phone: phone.trim(),
        amount: amount.trim(),
        notes: notes.trim(),
        status: "غير مدفوعة",
        userId: user.id,
        invoiceNumber: generateInvoiceNumber(),
        date: dateStr,
        day, month, year,
        time: timeStr,
        isArchived: false,
        bankNotificationId: "",
        createdAt: serverTimestamp(),
      });

      // إظهار رسالة نجاح ثم الرجوع
      showAlert('تم', 'تم إضافة الفاتورة بنجاح', () => {
        navigation.goBack();
      });

    } catch (e) {
      console.error(e);
      showAlert('خطأ', 'حدث خطأ أثناء الحفظ');
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView>
        {/* Header */}
        <View style={styles.header}>
 
          <Text style={styles.title}>إضافة فاتورة</Text>
          <View style={{ width: 22 }} />

                    <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-forward" size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          {/* معلومات العميل */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>معلومات العميل</Text>

            <InputField
              icon="person-outline"
              placeholder="أدخل اسم العميل"
              value={clientName}
              onChangeText={(v) => { setClientName(v); setErrors(p => ({ ...p, clientName: '' })); }}
              error={errors.clientName}
            />
            <InputField
              icon="call-outline"
              placeholder="05XXXXXXXX"
              value={phone}
              onChangeText={(v) => { setPhone(v); setErrors(p => ({ ...p, phone: '' })); }}
              keyboardType="phone-pad"
              error={errors.phone}
            />
          </View>

          {/* تفاصيل الفاتورة */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>تفاصيل الفاتورة</Text>

            <InputField
              icon="wallet-outline"
              placeholder="المبلغ (شيكل)"
              value={amount}
              onChangeText={(v) => { setAmount(v); setErrors(p => ({ ...p, amount: '' })); }}
              keyboardType="numeric"
              suffix="₪"
              error={errors.amount}
            />

            <View style={styles.inputWrapper}>
              <Ionicons name="document-text-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: "top", paddingTop: 10 }]}
                placeholder="ملاحظات (اختياري)"
                placeholderTextColor={colors.textMuted}
                value={notes}
                onChangeText={setNotes}
                multiline
                textAlign="right"
              />
            </View>
          </View>

          {/* ربط تلقائي */}
          <View style={[styles.section, styles.linkSection]}>
            <Ionicons name="link-outline" size={20} color={colors.primary} />
            <Text style={styles.linkText}>
              ربط تلقائي بالإشعارات{"\n"}
              <Text style={styles.linkSub}>سيتم تحديث الحالة تلقائياً عند استلام تحويل</Text>
            </Text>
          </View>

          {/* زر الحفظ */}
          <TouchableOpacity
            style={[styles.saveBtn, loading && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#000" />
              : <Text style={styles.saveBtnText}>حفظ الفاتورة</Text>
            }
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const InputField = ({ icon, placeholder, value, onChangeText, keyboardType, suffix, error }) => (
  <View style={{ marginBottom: 12 }}>
    <View style={[styles.inputWrapper, error && { borderColor: colors.danger }]}>
      <Ionicons name={icon} size={18} color={error ? colors.danger : colors.textMuted} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType || "default"}
        textAlign="right"
      />
      {suffix && <Text style={{ color: colors.textMuted }}>{suffix}</Text>}
    </View>
    {/* رسالة الخطأ */}
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12,
  },
  title: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
  body: { padding: 16 },
  section: {
    backgroundColor: colors.bgCard, borderRadius: 14,
    padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  sectionTitle: {
    color: colors.primary, fontWeight: "700", fontSize: 14,
    textAlign: "right", marginBottom: 14,
  },
  inputWrapper: {
    flexDirection: "row-reverse", alignItems: "center",
    backgroundColor: colors.bgInput, borderRadius: 10,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 12, gap: 10,
  },
  input: { flex: 1, height: 46, color: colors.textPrimary, fontSize: 14 },
  errorText: {
    color: colors.danger, fontSize: 12,
    textAlign: 'right', marginTop: 4, marginRight: 4,
  },
  linkSection: {
    flexDirection: "row-reverse", alignItems: "flex-start", gap: 12,
    backgroundColor: "#1A2A1A", borderColor: colors.success + "44",
  },
  linkText: { flex: 1, color: colors.textPrimary, fontSize: 14, textAlign: "right" },
  linkSub: { fontSize: 12, color: colors.textMuted },
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: 12,
    height: 52, justifyContent: "center", alignItems: "center", marginTop: 8,
  },
  saveBtnText: { fontSize: 16, fontWeight: "700", color: "#000" },
});