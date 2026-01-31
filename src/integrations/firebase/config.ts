// Firebase configuration
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyA-foK244BPHJq54yLm77WLQ5GWt5-Zz0w",
  authDomain: "eating-optimizer.firebaseapp.com",
  projectId: "eating-optimizer",
  storageBucket: "eating-optimizer.firebasestorage.app",
  messagingSenderId: "461312490602",
  appId: "1:461312490602:web:3d121f12d184ee434e1e13",
  measurementId: "G-9HX8KH6P65"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Auth
export const auth = getAuth(app);

// Initialize Storage (for report images)
export const storage = getStorage(app);

export default app;
