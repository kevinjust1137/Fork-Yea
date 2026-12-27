import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, addDoc, deleteDoc, collection, query, orderBy, limit, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyDL-3zCN54ImqBSusanLrjPuOvxs72m0hI",
  authDomain: "fork-yea-65398.firebaseapp.com",
  projectId: "fork-yea-65398",
  storageBucket: "fork-yea-65398.firebasestorage.app",
  messagingSenderId: "998657885923",
  appId: "1:998657885923:web:a4a9a9faeb81e157b827d6"
});
const auth = getAuth(app), db = getFirestore(app);
const userDoc = () => doc(db, "users", auth.currentUser.uid);
let timer = 0, pending = null;

function flush() {
  clearTimeout(timer);
  if (!pending || !auth.currentUser) return;
  const data = pending; pending = null;
  setDoc(userDoc(), data).catch(() => window.FY.toast("Saved on this phone only. Cloud save failed"));
}
document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });

window.FYCloud = {
  uid: () => auth.currentUser && auth.currentUser.uid,
  email: () => (auth.currentUser && auth.currentUser.email) || "",
  google: () => signInWithPopup(auth, new GoogleAuthProvider()),
  signin: (e, p) => signInWithEmailAndPassword(auth, e, p),
  signup: (e, p) => createUserWithEmailAndPassword(auth, e, p),
  reset: (e) => sendPasswordResetEmail(auth, e),
  signOut: () => { flush(); return signOut(auth); },
  saveState(json, at) { pending = { state: json, at }; clearTimeout(timer); timer = setTimeout(flush, 1500); },
  watchFeed(code, next, fail) {
    const q = query(collection(db, "circles", code, "posts"), orderBy("createdAt", "desc"), limit(50));
    return onSnapshot(q, (s) => next(s.docs.map((d) => ({ id: d.id, ...d.data() }))), fail);
  },
  post(code, p) {
    const u = auth.currentUser;
    const name = (u.displayName || "").split(" ")[0] || (u.email || "A friend").split("@")[0];
    return addDoc(collection(db, "circles", code, "posts"), {
      uid: u.uid, name: name.slice(0, 40), title: p.title, note: p.note || "", recipeId: p.recipeId || "", createdAt: serverTimestamp()
    });
  },
  remove: (code, id) => deleteDoc(doc(db, "circles", code, "posts", id))
};

async function load(user) {
  try {
    const snap = await getDoc(userDoc());
    const d = snap.exists() ? snap.data() : {};
    window.FY.start(user.uid, d.state || null, d.at || 0);
  } catch (e) {
    /* never start blank over saved data: only fall back to this phone's copy */
    if (localStorage.getItem("forkyeah_v2_" + user.uid)) window.FY.start(user.uid, null, 0);
    else { window.FY.gate("Could not load your data. Check your connection and reopen the app."); }
  }
}
onAuthStateChanged(auth, (user) => { if (user) load(user); else window.FY.gate(""); });
