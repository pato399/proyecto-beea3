// firebase-config.js
const firebaseConfig = {
  apiKey: "AIzaSyCKPCMYtbZeRBwQmAtAWGIleD8YZEZXMm0",
  authDomain: "proyecto-beea3.firebaseapp.com",
  projectId: "proyecto-beea3",
  storageBucket: "proyecto-beea3.firebasestorage.app",
  messagingSenderId: "25460704938",
  appId: "1:25460704938:web:2b7d858b54ff8abea372d3",
  measurementId: "G-F0X4NZEYPJ"
};

// Firebase v8
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();
