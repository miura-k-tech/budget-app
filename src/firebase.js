import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDpd1ehN_M8ucn-WtGSF9YDwrE3_cl0lrI",
  authDomain: "budget-app-e69e8.firebaseapp.com",
  projectId: "budget-app-e69e8",
  storageBucket: "budget-app-e69e8.firebasestorage.app",
  messagingSenderId: "1056823060393",
  appId: "1:1056823060393:web:6677dd4a349ce8c8f2c6b8"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);