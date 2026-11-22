import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Konfigurasi dibaca dari .env.local dengan fallback ke konfigurasi project
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBL6ap7GAxYjCi3Dd9ZK1rq8t94SVQ6WG0",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "portal-84c62.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "portal-84c62",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "portal-84c62.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "609804337880",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:609804337880:web:ee3500e5e3f4cd90fbcdad",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-PCK9BJNF9R",
};

// Pakai app yang sudah ada supaya tidak dobel saat halaman dimuat ulang (Next.js hot reload)
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Ekspor instance Cloud Firestore
export const db = getFirestore(app);

// Ekspor instance Firebase Authentication
export const auth = getAuth(app);
