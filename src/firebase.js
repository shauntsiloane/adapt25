import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBdzIulxkNoc5PE-wzr2YCQbpii_dgR2OE",
  authDomain: "geoloc-fccea.firebaseapp.com",
  projectId: "geoloc-fccea",
  storageBucket: "geoloc-fccea.firebasestorage.app",
  messagingSenderId: "614836959879",
  appId: "1:614836959879:web:6937177c06e25189d35622",
};

const app = initializeApp(firebaseConfig);

const database = getFirestore(app);

const auth = getAuth(app);

export { database, auth, signInAnonymously };
