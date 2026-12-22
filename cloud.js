// Google sign-in and storage. The keys below only identify the project;
// the database rules decide who can read or write.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,onSnapshot,setDoc,updateDoc,deleteDoc,writeBatch,waitForPendingWrites,terminate,clearIndexedDbPersistence} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const app=initializeApp({
  apiKey:'AIzaSyAOKc4PGPv7fT3TrTgHNpH3ahnoAFwqWb0',
  authDomain:'habits-2d8a7.firebaseapp.com',
  projectId:'habits-2d8a7',
  storageBucket:'habits-2d8a7.firebasestorage.app',
  messagingSenderId:'1069265493294',
  appId:'1:1069265493294:web:51249f70158b5943d4eebf'
});
const auth=getAuth(app);
// keeps a copy on the device, so the page opens and saves without a connection
const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const at=(name,id)=>doc(db,'users',auth.currentUser.uid,name,id);

let failed=()=>{},leaving=false;
// A write lands on this device at once and is sent when there is a connection,
// so callers don't wait for the server. A refused write is reported and undone.
const send=p=>{p.catch(e=>failed(e))};

window.startHabits({
  onUser:cb=>onAuthStateChanged(auth,u=>{if(!leaving)cb(u&&{email:u.email})}),
  onFailedSave:f=>{failed=f},
  signIn:()=>{const g=new GoogleAuthProvider();g.setCustomParameters({prompt:'select_account'});return signInWithPopup(auth,g)},
  // waits for unsent changes, then removes this device's copy
  async signOut(){
    await Promise.race([waitForPendingWrites(db),new Promise((_,no)=>setTimeout(()=>no(new Error('unsent')),8000))]);
    leaving=true;await signOut(auth);
    try{await terminate(db);await clearIndexedDbPersistence(db)}catch{}
    location.replace(location.pathname);
  },
  watch(name,cb,fail){
    let live;
    return onSnapshot(collection(db,'users',auth.currentUser.uid,name),{includeMetadataChanges:true},s=>{
      const now=!s.metadata.fromCache;
      if(live===now&&!s.docChanges().length)return;
      live=now;cb(s.docs.map(d=>({id:d.id,data:d.data()})),live);
    },fail);
  },
  create:(name,id,data)=>send(setDoc(at(name,id),data)),
  update:(name,id,data)=>send(updateDoc(at(name,id),data)),
  merge:(name,id,data)=>send(setDoc(at(name,id),data,{merge:true})),
  remove:(name,id)=>send(deleteDoc(at(name,id))),
  // rows: [name,id,data]; waits for the server
  async load(rows){for(let i=0;i<rows.length;i+=400){const b=writeBatch(db);for(const [n,id,d] of rows.slice(i,i+400))b.set(at(n,id),d,{merge:true});await b.commit()}}
});
