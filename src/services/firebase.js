// src/services/firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// ضع هنا بيانات مشروعك في Firebase
const firebaseConfig = {
  // apiKey: "YOUR_API_KEY",
  // authDomain: "YOUR_AUTH_DOMAIN",
  // projectId: "YOUR_PROJECT_ID",
  // storageBucket: "YOUR_STORAGE_BUCKET",
  // messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  // appId: "1:880878625737:android:d827cd51e19e6a26923e18"
  
   apiKey: "AIzaSyBgRNNkbJGRu4DkVrLRnc4fbUG80z_JnfQ",
  authDomain: "sanad-c31a3.firebaseapp.com",
  projectId: "sanad-c31a3",
  storageBucket: "sanad-c31a3.firebasestorage.app",
  messagingSenderId: "880878625737",
  appId: "1:880878625737:web:3aac7eb381d9731a923e18",
  measurementId: "G-CV4FMCEDRT"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
