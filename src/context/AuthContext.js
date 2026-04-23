 // src/context/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Platform } from 'react-native';

// يعمل على الويب والموبايل
const Storage = Platform.OS === 'web'
  ? {
      getItem: (key) => Promise.resolve(localStorage.getItem(key)),
      setItem: (key, value) => Promise.resolve(localStorage.setItem(key, value)),
      removeItem: (key) => Promise.resolve(localStorage.removeItem(key)),
    }
  : require('@react-native-async-storage/async-storage').default;

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const stored = await Storage.getItem('currentUser');
      if (stored) setUser(JSON.parse(stored));
    } catch (e) {}
    setLoading(false);
  };

const login = async (phone, password) => {
  try {
    console.log('جاري البحث...', phone, password);
    
    const q = query(
      collection(db, 'users'),
      where('phone', '==', phone)
    );
    
    const snap = await getDocs(q);
    console.log('عدد النتائج:', snap.size);
    
    if (snap.empty) {
      console.log('لم يُوجد مستخدم!');
      throw new Error('رقم الهاتف غير موجود');
    }
    
    const data = snap.docs[0].data();
    console.log('بيانات المستخدم:', data);
    console.log('كلمة المرور المدخلة:', password);
    console.log('كلمة المرور في DB:', data.password);
    
    if (data.password !== password) {
      throw new Error('كلمة المرور غير صحيحة');
    }
    
    const userData = { id: snap.docs[0].id, ...data };
    setUser(userData);
    await Storage.setItem('currentUser', JSON.stringify(userData));
    return userData;
    
  } catch (e) {
    console.log('خطأ:', e.message);
    throw e;
  }
};

  const logout = async () => {
    setUser(null);
    await Storage.removeItem('currentUser');
  };

  const refreshUser = async () => {
    if (!user?.id) return;
    const snap = await getDocs(
      query(collection(db, 'users'), where('__name__', '==', user.id))
    );
    if (!snap.empty) {
      const updated = { id: snap.docs[0].id, ...snap.docs[0].data() };
      setUser(updated);
      await Storage.setItem('currentUser', JSON.stringify(updated));
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);