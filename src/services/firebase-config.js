import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  GoogleAuthProvider,
  getAuth,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

// Konfigurasi publik Web App Firebase project ai-coder-showcase
const firebaseConfig = {
  apiKey: "AIzaSyAJhOrsWo7LmwR-epPnQsuQj9aaJYznWeg",
  authDomain: "ai-coder-showcase.firebaseapp.com",
  projectId: "ai-coder-showcase",
  storageBucket: "ai-coder-showcase.firebasestorage.app",
  messagingSenderId: "164675663427",
  appId: "1:164675663427:web:47c011b335c61449d7c6f6",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
