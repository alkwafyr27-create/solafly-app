import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC7Y47MiF6259VxjhAAuQ9MNCw0lvSQoXU",
  authDomain: "sawlefli.firebaseapp.com",
  projectId: "sawlefli",
  storageBucket: "sawlefli.firebasestorage.app",
  messagingSenderId: "1047361976243",
  appId: "1:1047361976243:web:4b0898775f8995d4cabdc6",
  measurementId: "G-EJX9RYN66Y"
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
