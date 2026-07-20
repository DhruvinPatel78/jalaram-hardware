import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBSeFmD3IVntyCrSEHl-SM5Xa_YfqRAr7Q",
  authDomain: "jalaram-hardware.firebaseapp.com",
  projectId: "jalaram-hardware",
  storageBucket: "jalaram-hardware.firebasestorage.app",
  messagingSenderId: "250934451661",
  appId: "1:250934451661:web:09cda40720a784f5b07884"
};

// Initialize Firebase
let app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;