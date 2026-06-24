// ============ FIREBASE INTEGRATION ============
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    deleteDoc,
    query,
    orderBy,
    onSnapshot,
    where,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged,
    setPersistence,
    browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

// ⭐ FIREBASE CONFIG ⭐
const firebaseConfig = {};//Need to add details
// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const complaintsRef = collection(db, "complaints");
const libraryRef = collection(db, "library_requests");  // ✅ NEW
const rolesRef = collection(db, "admin_roles");          // ✅ NEW: Admin Roles

// ✅ NEW: Settings References
const locationsRef = collection(db, "settings_locations");
const categoriesRef = collection(db, "settings_categories");

// ✅ Set persistence to LOCAL
setPersistence(auth, browserLocalPersistence)
    .then(() => console.log("✅ Auth persistence set to LOCAL"))
    .catch((error) => console.error("❌ Persistence error:", error));

// ✅ Admin & company config
const ADMIN_EMAIL = "sagar.t@aubergine.co";
const COMPANY_DOMAIN = "@aubergine.co";
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzlR5uegiBlgMrCkGF0xVXzVAAHCQ0NlEHPT0figr006l4hdF9LecPzVaV8oVkYl-eG/exec';

provider.setCustomParameters({ hd: 'aubergine.co' });

// Cache
let complaintsCache = [];
let libraryCache = [];  // ✅ NEW
let locationsCache = []; // ✅ NEW
let categoriesCache = []; // ✅ NEW
let currentUser = null;

// ============ GOOGLE SIGN-IN ============
async function signInWithGoogle() {
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        console.log("✅ Signed in:", user.email);

        if (!user.email.endsWith(COMPANY_DOMAIN) && user.email !== ADMIN_EMAIL) {
            await signOut(auth);
            alert('❌ Please use your Aubergine company email to sign in.');
            return null;
        }
        currentUser = user;
        return user;
    } catch (error) {
        console.error("❌ Sign-in error:", error);
        if (error.code !== 'auth/popup-closed-by-user') {
            alert('Sign-in failed: ' + error.message);
        }
        return null;
    }
}

// ============ SIGN OUT ============
async function signOutUser() {
    try {
        await signOut(auth);
        currentUser = null;
        console.log("✅ Signed out");
        window.location.href = '/';
    } catch (error) {
        console.error("❌ Sign-out error:", error);
    }
}

function getCurrentUser() { return currentUser; }
function getFirebaseAuth() { return auth; }

function listenToAuthState(callback) {
    onAuthStateChanged(auth, (user) => {
        currentUser = user;
        if (callback) callback(user);
    });
}

// ============ COMPLAINTS - LOAD ALL (ADMIN) ============
async function loadComplaintsFromFirebase() {
    try {
        const q = query(complaintsRef, orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        complaintsCache = [];
        snapshot.forEach(doc => {
            complaintsCache.push({ docId: doc.id, ...doc.data() });
        });
        console.log("✅ Loaded " + complaintsCache.length + " complaints");
        return complaintsCache;
    } catch (error) {
        console.error("❌ Error loading complaints:", error);
        return [];
    }
}

// ============ COMPLAINTS - LOAD MY (EMPLOYEE) ============
async function loadMyComplaintsFromFirebase(email) {
    try {
        const q = query(complaintsRef, where("empEmail", "==", email), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        const myComplaints = [];
        snapshot.forEach(doc => {
            myComplaints.push({ docId: doc.id, ...doc.data() });
        });
        return myComplaints;
    } catch (error) {
        console.error("❌ Error loading my complaints:", error);
        return [];
    }
}

// ============ COMPLAINTS - REAL-TIME LISTENERS ============
function listenToComplaints(callback) {
    const q = query(complaintsRef, orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
        complaintsCache = [];
        snapshot.forEach(doc => {
            complaintsCache.push({ docId: doc.id, ...doc.data() });
        });
        if (callback) callback(complaintsCache);
    }, (error) => console.error("❌ Listen error:", error));
}

function listenToMyComplaints(email, callback) {
    const q = query(complaintsRef, where("empEmail", "==", email), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
        const myComplaints = [];
        snapshot.forEach(doc => {
            myComplaints.push({ docId: doc.id, ...doc.data() });
        });
        if (callback) callback(myComplaints);
    });
}

function getComplaints() { return complaintsCache; }

// ============ COMPLAINTS - ADD/UPDATE/DELETE ============
async function addComplaint(complaint) {
    try {
        if (currentUser) {
            complaint.userId = currentUser.uid;
            complaint.userPhotoURL = currentUser.photoURL || '';
        }
        const docRef = await addDoc(complaintsRef, complaint);
        complaint.docId = docRef.id;
        complaintsCache.unshift(complaint);
        console.log("✅ Complaint added: " + docRef.id);
        return docRef.id;
    } catch (error) {
        console.error("❌ Error adding complaint:", error);
        alert("Failed to submit. Please try again.");
        return null;
    }
}

async function updateComplaint(ticketId, updates) {
    try {
        const complaint = complaintsCache.find(c => c.ticketId === ticketId);
        if (!complaint || !complaint.docId) return false;
        const docRef = doc(db, "complaints", complaint.docId);
        await updateDoc(docRef, updates);
        Object.assign(complaint, updates);
        return true;
    } catch (error) {
        console.error("❌ Error updating:", error);
        return false;
    }
}

async function deleteComplaintFromDB(ticketId) {
    try {
        const complaint = complaintsCache.find(c => c.ticketId === ticketId);
        if (!complaint || !complaint.docId) return false;
        const docRef = doc(db, "complaints", complaint.docId);
        await deleteDoc(docRef);
        complaintsCache = complaintsCache.filter(c => c.ticketId !== ticketId);
        return true;
    } catch (error) {
        console.error("❌ Error deleting:", error);
        return false;
    }
}

function getComplaintById(ticketId) {
    return complaintsCache.find(c => c.ticketId === ticketId);
}

// ============================================================
// ============ LIBRARY FUNCTIONS (NEW) ============
// ============================================================

// LOAD ALL LIBRARY REQUESTS (ADMIN)
async function loadLibraryFromFirebase() {
    try {
        const q = query(libraryRef, orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        libraryCache = [];
        snapshot.forEach(doc => {
            libraryCache.push({ docId: doc.id, ...doc.data() });
        });
        console.log("✅ Loaded " + libraryCache.length + " library requests");
        return libraryCache;
    } catch (error) {
        console.error("❌ Error loading library:", error);
        return [];
    }
}

// LOAD MY LIBRARY REQUESTS (EMPLOYEE)
async function loadMyLibraryFromFirebase(email) {
    try {
        const q = query(libraryRef, where("empEmail", "==", email), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        const myRequests = [];
        snapshot.forEach(doc => {
            myRequests.push({ docId: doc.id, ...doc.data() });
        });
        return myRequests;
    } catch (error) {
        console.error("❌ Error loading my library:", error);
        return [];
    }
}

// REAL-TIME LISTENERS - LIBRARY
function listenToLibraryRequests(callback) {
    const q = query(libraryRef, orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
        libraryCache = [];
        snapshot.forEach(doc => {
            libraryCache.push({ docId: doc.id, ...doc.data() });
        });
        if (callback) callback(libraryCache);
    }, (error) => console.error("❌ Library listen error:", error));
}

function listenToMyLibraryRequests(email, callback) {
    const q = query(libraryRef, where("empEmail", "==", email), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snapshot) => {
        const myRequests = [];
        snapshot.forEach(doc => {
            myRequests.push({ docId: doc.id, ...doc.data() });
        });
        if (callback) callback(myRequests);
    });
}

function getLibraryRequests() { return libraryCache; }

// ADD LIBRARY REQUEST
async function addLibraryRequest(request) {
    try {
        if (currentUser) {
            request.userId = currentUser.uid;
            request.userPhotoURL = currentUser.photoURL || '';
        }
        const docRef = await addDoc(libraryRef, request);
        request.docId = docRef.id;
        libraryCache.unshift(request);
        console.log("✅ Library request added: " + docRef.id);
        return docRef.id;
    } catch (error) {
        console.error("❌ Error adding library request:", error);
        alert("Failed to submit library request. Please try again.");
        return null;
    }
}

// UPDATE LIBRARY REQUEST
async function updateLibraryRequest(ticketId, updates) {
    try {
        const request = libraryCache.find(r => r.ticketId === ticketId);
        if (!request || !request.docId) return false;
        const docRef = doc(db, "library_requests", request.docId);
        await updateDoc(docRef, updates);
        Object.assign(request, updates);
        return true;
    } catch (error) {
        console.error("❌ Error updating library:", error);
        return false;
    }
}

// DELETE LIBRARY REQUEST
async function deleteLibraryFromDB(ticketId) {
    try {
        const request = libraryCache.find(r => r.ticketId === ticketId);
        if (!request || !request.docId) return false;
        const docRef = doc(db, "library_requests", request.docId);
        await deleteDoc(docRef);
        libraryCache = libraryCache.filter(r => r.ticketId !== ticketId);
        return true;
    } catch (error) {
        console.error("❌ Error deleting library:", error);
        return false;
    }
}

function getLibraryById(ticketId) {
    return libraryCache.find(r => r.ticketId === ticketId);
}

// ============ TICKET ID GENERATORS ============
function generateTicketId() {
    const now = new Date();
    const date = now.getFullYear().toString() +
        String(now.getMonth() + 1).padStart(2, '0') +
        String(now.getDate()).padStart(2, '0');
    const todayCount = complaintsCache.filter(c =>
        c.ticketId && c.ticketId.includes(date)
    ).length;
    const seq = String(todayCount + 1).padStart(3, '0');
    return `FCM-${date}-${seq}`;
}

// ============ DATE FORMATTERS ============
function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function formatDateShort(dateStr) {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric'
    });
}

function timeAgo(dateStr) {
    if (!dateStr) return 'N/A';
    const now = new Date();
    const date = new Date(dateStr);
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + ' min ago';
    if (diff < 86400) return Math.floor(diff / 3600) + ' hours ago';
    if (diff < 604800) return Math.floor(diff / 86400) + ' days ago';
    return formatDateShort(dateStr);
}

// ============================================================
// ============ LIBRARY BOOKS COLLECTION (Firebase) ============
// ============================================================
const booksRef = collection(db, "library_books");  // ✅ NEW: Books collection
let booksCache = [];

const DEFAULT_BOOKS = [
    { id: 1, name: "Color Harmony Logos", author: "", category: "Other", copies: 1, available: 1 },
    { id: 2, name: "Web from Design", author: "", category: "Other", copies: 1, available: 1 },
    { id: 3, name: "The Pulse of Wisdom", author: "", category: "Other", copies: 1, available: 1 },
    { id: 4, name: "Laws of UX", author: "", category: "Other", copies: 1, available: 1 },
    { id: 5, name: "Visual Grammar - Christian Leborg", author: "", category: "Other", copies: 1, available: 1 },
    { id: 6, name: "Sketchbook by Shivaji Tupe", author: "", category: "Other", copies: 1, available: 1 },
    { id: 7, name: "Change by Design by Tim Brown", author: "", category: "Other", copies: 1, available: 1 },
    { id: 8, name: "The Maverick Effect by Harish Mehta", author: "", category: "Other", copies: 1, available: 1 },
    { id: 9, name: "Angular Essentials - Dhananjay Kumar", author: "", category: "Other", copies: 1, available: 1 },
    { id: 10, name: "The Secret", author: "", category: "Other", copies: 1, available: 1 },
    { id: 11, name: "Chimamanda Ngozi Adichie We Should All be Feminists", author: "", category: "Other", copies: 1, available: 1 },
    { id: 12, name: "The Power of Paradox - Daaji Kamlesh D Patel", author: "", category: "Other", copies: 1, available: 1 },
    { id: 13, name: "I, steve - Steve Jobs in his own words", author: "", category: "Other", copies: 1, available: 1 },
    { id: 14, name: "Deliberate Success", author: "", category: "Other", copies: 1, available: 1 },
    { id: 15, name: "From Brand vision to brand Evaluation", author: "", category: "Other", copies: 1, available: 1 },
    { id: 16, name: "The Visual Display of Quantitative Information - 2nd Edition", author: "", category: "Other", copies: 1, available: 1 },
    { id: 17, name: "Envisioning Information", author: "", category: "Other", copies: 1, available: 1 },
    { id: 18, name: "Beautiful Evidence", author: "", category: "Other", copies: 1, available: 1 },
    { id: 19, name: "Multipliers by Liz Wiseman", author: "", category: "Other", copies: 1, available: 1 },
    { id: 20, name: "Chasing Digital", author: "", category: "Other", copies: 1, available: 1 },
    { id: 21, name: "Rework by Jason Fried & David Heinemeier Hansson", author: "", category: "Other", copies: 1, available: 1 },
    { id: 22, name: "Talk like TED", author: "", category: "Other", copies: 1, available: 1 },
    { id: 23, name: "The 7 Habits of highly effective people", author: "", category: "Other", copies: 1, available: 1 },
    { id: 24, name: "How come no one told me that ?", author: "", category: "Other", copies: 1, available: 1 },
    { id: 25, name: "Super couple by prachi garg", author: "", category: "Other", copies: 1, available: 1 },
    { id: 26, name: "Visual Explanations - Edward R Tufte", author: "", category: "Other", copies: 1, available: 1 },
    { id: 27, name: "The Habit Of Winning - Prakash Iyer", author: "", category: "Other", copies: 1, available: 1 },
    { id: 28, name: "The Power of your subconscious mind", author: "", category: "Other", copies: 1, available: 1 },
    { id: 29, name: "One Click Rechard L Brandt", author: "", category: "Other", copies: 1, available: 1 },
    { id: 30, name: "The New One Minute Manager", author: "", category: "Other", copies: 1, available: 1 },
    { id: 31, name: "The Alchemist - Panlo Coelho", author: "", category: "Other", copies: 1, available: 1 },
    { id: 32, name: "Creative Workshop", author: "", category: "Other", copies: 1, available: 1 },
    { id: 33, name: "100 Things", author: "", category: "Other", copies: 1, available: 1 },
    { id: 34, name: "The Extraordinary Leader", author: "", category: "Other", copies: 1, available: 1 },
    { id: 35, name: "Graphic Design", author: "", category: "Other", copies: 1, available: 1 },
    { id: 36, name: "Best Practices - Time Management", author: "", category: "Other", copies: 1, available: 1 },
    { id: 37, name: "Best Practices - Achieving Goals", author: "", category: "Other", copies: 1, available: 1 },
    { id: 38, name: "Best Practices - Hiring People", author: "", category: "Other", copies: 1, available: 1 },
    { id: 39, name: "Best Practices - Difficult People", author: "", category: "Other", copies: 1, available: 1 },
    { id: 40, name: "Best Practices - Motivating Employees", author: "", category: "Other", copies: 1, available: 1 },
    { id: 41, name: "NIR EYAL HOOKED", author: "", category: "Other", copies: 1, available: 1 },
    { id: 42, name: "Ikigai", author: "", category: "Other", copies: 1, available: 1 },
    { id: 43, name: "How to Win Friends and Influence People", author: "", category: "Other", copies: 1, available: 1 },
    { id: 44, name: "Energize your mind", author: "", category: "Other", copies: 1, available: 1 },
    { id: 45, name: "Life's amazing secrets", author: "", category: "Other", copies: 1, available: 1 },
    { id: 46, name: "Nr narayana murthy a biography", author: "", category: "Other", copies: 1, available: 1 },
    { id: 47, name: "Deep work", author: "", category: "Other", copies: 1, available: 1 },
    { id: 48, name: "Getting things done", author: "", category: "Other", copies: 1, available: 1 },
    { id: 49, name: "Marino escape from chernobyl", author: "", category: "Other", copies: 1, available: 1 },
    { id: 50, name: "Namo Mantra of Narendra Modi", author: "", category: "Other", copies: 1, available: 1 },
    { id: 51, name: "encyclopaedia of typefaces", author: "", category: "Other", copies: 1, available: 1 },
    { id: 52, name: "International yearbook brands & communication design 2022/2023 Vol 1", author: "", category: "Other", copies: 1, available: 1 },
    { id: 53, name: "International yearbook brands & communication design 2022/2023 Vol 2", author: "", category: "Other", copies: 1, available: 1 },
    { id: 54, name: "Designing Brand Identity - Fourth Edition Alina Wheeler", author: "", category: "Other", copies: 1, available: 1 },
    { id: 55, name: "Philosophy In Minutes", author: "", category: "Other", copies: 1, available: 1 }
];

// ✅ Initialize library books from Firebase (one-time)
async function initializeLibraryBooks() {
    try {
        console.log('📚 Loading books from Firebase...');
        const q = query(booksRef, orderBy("id", "asc"));
        const snapshot = await getDocs(q);
        
        const ADMIN_EMAILS = ["sagar.t@aubergine.co"];
        const isAdmin = currentUser && ADMIN_EMAILS.includes(currentUser.email);
        
        if (snapshot.empty) {
            if (isAdmin) {
                console.log('⚠️ No books found in Firebase. Seeding default books...');
                for (const book of DEFAULT_BOOKS) {
                    await addDoc(booksRef, {
                        id: book.id,
                        name: book.name,
                        author: book.author,
                        category: book.category,
                        description: '',
                        copies: book.copies,
                        available: book.available,
                        createdAt: new Date().toISOString()
                    });
                }
                console.log('✅ Seeding complete.');
                const newSnapshot = await getDocs(q);
                booksCache = newSnapshot.docs.map(doc => ({
                    id: doc.data().id,
                    name: doc.data().name,
                    author: doc.data().author || '',
                    category: doc.data().category || 'Other',
                    description: doc.data().description || '',
                    copies: doc.data().copies || 1,
                    available: doc.data().available || 1
                }));
                return booksCache;
            } else {
                console.warn('⚠️ No books found in Firebase. Employee user cannot seed. Using default local books.');
                booksCache = [...DEFAULT_BOOKS];
                return booksCache;
            }
        }
        
        booksCache = snapshot.docs.map(doc => ({
            id: doc.data().id,
            name: doc.data().name,
            author: doc.data().author || '',
            category: doc.data().category || 'Other',
            description: doc.data().description || '',
            copies: doc.data().copies || 1,
            available: doc.data().available || 1
        }));
        
        console.log(`✅ Loaded ${booksCache.length} books from Firebase`);
        return booksCache;
    } catch (error) {
        console.error('❌ Error loading books from Firebase:', error);
        return DEFAULT_BOOKS;
    }
}

// ✅ Get all books from cache
function getAllBooks() {
    return booksCache.length > 0 ? booksCache : window.LIBRARY_BOOKS || [];
}

// ✅ Listen to real-time library books updates
function listenToLibraryBooks(callback) {
    const q = query(booksRef, orderBy("id", "asc"));
    return onSnapshot(q, (snapshot) => {
        booksCache = snapshot.docs.map(doc => doc.data());
        if (callback) callback(booksCache);
    });
}

// --- TEMPORARY MIGRATION FOR Talk like TED ---
async function migrateTalkLikeTed() {
    try {
        console.log("🔍 Checking for 'Talk like ted' migrations...");
        const booksSnap = await getDocs(query(booksRef));
        booksSnap.forEach(async (d) => {
            if (d.data().name === "Talk like ted") {
                await updateDoc(doc(db, "library_books", d.id), { name: "Talk like TED" });
                console.log("✅ Migrated library_books ID:", d.id);
            }
        });

        const reqSnap = await getDocs(query(libraryRef));
        reqSnap.forEach(async (d) => {
            if (d.data().bookName === "Talk like ted") {
                await updateDoc(doc(db, "library_requests", d.id), { bookName: "Talk like TED" });
                console.log("✅ Migrated library_requests ID:", d.id);
            }
        });
    } catch(e) {
        console.error("Migration error:", e);
    }
}
setTimeout(migrateTalkLikeTed, 3000); // Run migration shortly after load
// ----------------------------------------------

// ✅ Update book availability (when a request is made)
async function updateBookAvailability(bookId, newAvailable) {
    try {
        const q = query(booksRef, where("id", "==", bookId));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            const docRef = doc(db, "library_books", snapshot.docs[0].id);
            await updateDoc(docRef, { available: newAvailable });
            console.log('✅ Book availability updated');
        }
    } catch (error) {
        console.error('❌ Error updating book availability:', error);
    }
}

// ✅ Add a new book to Firebase Firestore
async function addLibraryBook(book) {
    try {
        const docRef = await addDoc(booksRef, {
            id: book.id,
            name: book.name,
            author: book.author || '',
            category: book.category || 'Other',
            description: book.description || '',
            copies: book.copies || 1,
            available: book.available || 1,
            createdAt: new Date().toISOString()
        });
        console.log("✅ Book added to Firebase with ID:", docRef.id);
        return true;
    } catch (error) {
        console.error("❌ Error adding book to Firebase:", error);
        throw error;
    }
}

// ✅ Delete a book from Firebase Firestore
async function deleteLibraryBook(bookId) {
    try {
        const q = query(booksRef, where("id", "==", bookId));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
            const docRef = doc(db, "library_books", snapshot.docs[0].id);
            await deleteDoc(docRef);
            console.log("✅ Book deleted from Firebase:", bookId);
            return true;
        } else {
            console.warn("⚠️ Book not found in Firebase with ID:", bookId);
            return false;
        }
    } catch (error) {
        console.error("❌ Error deleting book from Firebase:", error);
        throw error;
    }
}

// ✅ Update an existing book in Firebase Firestore
async function updateLibraryBook(bookId, updatedFields) {
    try {
        const q = query(booksRef, where("id", "in", [Number(bookId), String(bookId)]));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
            const docRef = doc(db, "library_books", snapshot.docs[0].id);
            await updateDoc(docRef, updatedFields);
            console.log("✅ Book updated in Firebase:", bookId, updatedFields);
            return true;
        } else {
            console.warn("⚠️ Book not found in Firebase with ID:", bookId);
            return false;
        }
    } catch (error) {
        console.error("❌ Error updating book in Firebase:", error);
        throw error;
    }
}

// ✅ Fetch a user's role from Firestore admin_roles
async function getAdminRole(email) {
    try {
        const docRef = doc(db, "admin_roles", email.toLowerCase().trim());
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return docSnap.data().role;
        }
        return null;
    } catch (error) {
        console.error("❌ Error fetching admin role:", error);
        return null;
    }
}

// ✅ Add or update an admin's role in Firestore
async function addOrUpdateAdminRole(email, role, addedBy, receiveEmails = false) {
    try {
        const emailClean = email.toLowerCase().trim();
        const docRef = doc(db, "admin_roles", emailClean);
        await setDoc(docRef, {
            email: emailClean,
            role: role,
            addedBy: addedBy || "system",
            receiveEmails: !!receiveEmails,
            updatedAt: new Date().toISOString()
        });
        console.log("✅ Admin role set in Firebase:", emailClean, role, "receiveEmails:", receiveEmails);
        return true;
    } catch (error) {
        console.error("❌ Error setting admin role in Firebase:", error);
        throw error;
    }
}

// ✅ Fetch emails of admins who have receiveEmails enabled
async function getNotificationEmails() {
    try {
        const q = query(rolesRef);
        const snapshot = await getDocs(q);
        const dbAdmins = [];
        const dbEmails = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            dbAdmins.push(data);
            dbEmails.push(data.email.toLowerCase().trim());
        });

        const recipients = [];
        
        // Add database admins who have enabled notifications
        dbAdmins.forEach(admin => {
            if (admin.receiveEmails === true) {
                recipients.push(admin.email.toLowerCase().trim());
            }
        });

        // Always check if owners (bootstrap emails) are in the database. 
        // If they are NOT in the database, we include sagar.t@aubergine.co by default.
        // If they ARE in the database, we respect their receiveEmails setting.
        const defaultOwner = "sagar.t@aubergine.co";
        if (!dbEmails.includes(defaultOwner)) {
            recipients.push(defaultOwner);
        }
        
        return [...new Set(recipients)]; // return unique emails
    } catch (error) {
        console.error("❌ Error fetching notification emails:", error);
        return ["sagar.t@aubergine.co"]; // absolute fallback
    }
}

// ✅ Delete an admin's role in Firestore
async function deleteAdminRole(email) {
    try {
        const docRef = doc(db, "admin_roles", email.toLowerCase().trim());
        await deleteDoc(docRef);
        console.log("✅ Admin role deleted in Firebase:", email);
        return true;
    } catch (error) {
        console.error("❌ Error deleting admin role in Firebase:", error);
        throw error;
    }
}

// ✅ Listen to admin roles collection changes in real-time
function listenToAdminRoles(callback) {
    const q = query(rolesRef, orderBy("email", "asc"));
    return onSnapshot(q, (snapshot) => {
        const admins = [];
        snapshot.forEach(doc => {
            admins.push(doc.data());
        });
        if (callback) callback(admins);
    }, (error) => console.error("❌ Admin roles listen error:", error));
}

// ============================================================
// ============ SETTINGS (LOCATIONS & CATEGORIES) ============
// ============================================================
const DEFAULT_LOCATIONS = [
    "Workstation A", "Workstation B", "Receiption", "HR Cabin", 
    "Macro Micro Cabin", "Tall Deep Cabin", "Fast Slow Cabin", 
    "Reading Corner (Open Library)", "Sarthak's Cabin", "Account/Admin", 
    "Bhakti's Cabin", "Madness Method - Conference Room", 
    "Inhale Exhale - Room", "Studio Room", "Cafeteria", 
    "Play Pause", "Yin Yang - Conference Room"
];

const DEFAULT_CATEGORIES = [
    "Electrical Issue", "Plumbing", "AC / Heating", "Cleaning / Housekeeping", 
    "Furniture / Fixtures", "Network / Internet", "Security", "Parking", 
    "Cafeteria", "Pest Control", "Fire Safety", "Other"
];

async function initializeSettings() {
    try {
        console.log('⚙️ Loading settings from Firebase...');
        const [locSnapshot, catSnapshot] = await Promise.all([
            getDocs(query(locationsRef, orderBy("name", "asc"))),
            getDocs(query(categoriesRef, orderBy("name", "asc")))
        ]);

        const ADMIN_EMAILS = ["sagar.t@aubergine.co"];
        const isAdmin = currentUser && ADMIN_EMAILS.includes(currentUser.email);

        if (locSnapshot.empty && isAdmin) {
            console.log('⚠️ No locations found. Seeding default locations...');
            for (const loc of DEFAULT_LOCATIONS) {
                await addDoc(locationsRef, { name: loc });
            }
        }
        if (catSnapshot.empty && isAdmin) {
            console.log('⚠️ No categories found. Seeding default categories...');
            for (const cat of DEFAULT_CATEGORIES) {
                await addDoc(categoriesRef, { name: cat });
            }
        }

        // Re-fetch to ensure we have the generated IDs
        const newLocSnapshot = await getDocs(query(locationsRef, orderBy("name", "asc")));
        const newCatSnapshot = await getDocs(query(categoriesRef, orderBy("name", "asc")));

        locationsCache = newLocSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        categoriesCache = newCatSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        console.log(`✅ Loaded ${locationsCache.length} locations, ${categoriesCache.length} categories.`);
    } catch (error) {
        console.error('❌ Error loading settings from Firebase:', error);
        locationsCache = DEFAULT_LOCATIONS.map(l => ({ id: l, name: l }));
        categoriesCache = DEFAULT_CATEGORIES.map(c => ({ id: c, name: c }));
    }
}

function getLocations() { return locationsCache; }
function getCategories() { return categoriesCache; }

function listenToLocations(callback) {
    const q = query(locationsRef, orderBy("name", "asc"));
    return onSnapshot(q, (snapshot) => {
        locationsCache = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (callback) callback(locationsCache);
    });
}

function listenToCategories(callback) {
    const q = query(categoriesRef, orderBy("name", "asc"));
    return onSnapshot(q, (snapshot) => {
        categoriesCache = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (callback) callback(categoriesCache);
    });
}

async function addLocation(name) {
    try {
        const docRef = await addDoc(locationsRef, { name });
        console.log("✅ Location added:", docRef.id);
        return docRef.id;
    } catch (e) {
        console.error("❌ Error adding location:", e);
        return null;
    }
}

async function deleteLocation(id) {
    try {
        await deleteDoc(doc(db, "settings_locations", id));
        console.log("✅ Location deleted:", id);
        return true;
    } catch (e) {
        console.error("❌ Error deleting location:", e);
        return false;
    }
}

async function addCategory(name) {
    try {
        const docRef = await addDoc(categoriesRef, { name });
        console.log("✅ Category added:", docRef.id);
        return docRef.id;
    } catch (e) {
        console.error("❌ Error adding category:", e);
        return null;
    }
}

async function deleteCategory(id) {
    try {
        await deleteDoc(doc(db, "settings_categories", id));
        console.log("✅ Category deleted:", id);
        return true;
    } catch (e) {
        console.error("❌ Error deleting category:", e);
        return false;
    }
}

// ✅ EXPOSE GLOBALLY ============
window.DEFAULT_BOOKS = DEFAULT_BOOKS;
window.addLibraryBook = addLibraryBook;
window.deleteLibraryBook = deleteLibraryBook;
window.updateLibraryBook = updateLibraryBook;
window.getAdminRole = getAdminRole;
window.addOrUpdateAdminRole = addOrUpdateAdminRole;
window.deleteAdminRole = deleteAdminRole;
window.listenToAdminRoles = listenToAdminRoles;
window.ADMIN_EMAIL = ADMIN_EMAIL;
window.COMPANY_DOMAIN = COMPANY_DOMAIN;
window.signInWithGoogle = signInWithGoogle;
window.signOutUser = signOutUser;
window.getCurrentUser = getCurrentUser;
window.getFirebaseAuth = getFirebaseAuth;
window.listenToAuthState = listenToAuthState;
window.initializeLibraryBooks = initializeLibraryBooks;
window.getAllBooks = getAllBooks;
window.listenToLibraryBooks = listenToLibraryBooks;
window.updateBookAvailability = updateBookAvailability;
window.GOOGLE_SCRIPT_URL = GOOGLE_SCRIPT_URL;
window.getNotificationEmails = getNotificationEmails;

// Complaints
window.getComplaints = getComplaints;
window.addComplaint = addComplaint;
window.updateComplaint = updateComplaint;
window.deleteComplaintFromDB = deleteComplaintFromDB;
window.getComplaintById = getComplaintById;
window.loadComplaintsFromFirebase = loadComplaintsFromFirebase;
window.loadMyComplaintsFromFirebase = loadMyComplaintsFromFirebase;
window.listenToComplaints = listenToComplaints;
window.listenToMyComplaints = listenToMyComplaints;

// Library (NEW)
window.getLibraryRequests = getLibraryRequests;
window.addLibraryRequest = addLibraryRequest;
window.updateLibraryRequest = updateLibraryRequest;
window.deleteLibraryFromDB = deleteLibraryFromDB;
window.getLibraryById = getLibraryById;
window.loadLibraryFromFirebase = loadLibraryFromFirebase;
window.loadMyLibraryFromFirebase = loadMyLibraryFromFirebase;
window.listenToLibraryRequests = listenToLibraryRequests;
window.listenToMyLibraryRequests = listenToMyLibraryRequests;

// Settings (NEW)
window.initializeSettings = initializeSettings;
window.getLocations = getLocations;
window.getCategories = getCategories;
window.listenToLocations = listenToLocations;
window.listenToCategories = listenToCategories;
window.addLocation = addLocation;
window.deleteLocation = deleteLocation;
window.addCategory = addCategory;
window.deleteCategory = deleteCategory;

// Utilities
window.generateTicketId = generateTicketId;
window.formatDate = formatDate;
window.formatDateShort = formatDateShort;
window.timeAgo = timeAgo;

// ============ AUTH STATE - BOTTOM OF app.js ============
onAuthStateChanged(auth, (user) => {
    currentUser = user;
    
    // Dispatch firebaseReady immediately so portal page loaders can proceed instantly
    console.log("✅ Firebase Ready - Dispatching event");
    setTimeout(() => {
        window.dispatchEvent(new Event('firebaseReady'));
    }, 50);

    if (user) {
        // Load data in the background (non-blocking) to populate caches
        initializeSettings().then(() => {
            initializeLibraryBooks().then(() => {
                Promise.all([
                    loadComplaintsFromFirebase(),
                    loadLibraryFromFirebase()
                ]).catch(err => console.error("❌ Error loading initial Firebase data in background:", err));
            }).catch(err => {
                console.error("❌ Error initializing library books in background:", err);
            });
        }).catch(err => {
            console.error("❌ Error initializing settings in background:", err);
        });
    }
});

console.log("✅ Firebase app.js loaded - Complaints + Library");
