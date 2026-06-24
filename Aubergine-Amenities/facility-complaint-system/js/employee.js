// ============================================================
// ============ EMPLOYEE PORTAL - COMPLETE FIXED FILE ============
// ============================================================

// ============ ADMIN EMAIL ============
const ADMIN_EMAILS = ["sagar.t@aubergine.co"];

// ============ EMAIL CONFIG ============
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzlR5uegiBlgMrCkGF0xVXzVAAHCQ0NlEHPT0figr006l4hdF9LecPzVaV8oVkYl-eG/exec';
const ADMIN_WHATSAPP = '919998806844';
const ADMIN_EMAIL = 'sagar.t@aubergine.co';

let myComplaintsCache = [];
let myLibraryCache = [];
let currentTicketId = '';
let currentLibraryTicketId = '';
let currentComplaintData = null;
let currentLibraryData = null;
let uploadedPhotos = [];
const MAX_PHOTOS = 5;

function getAdminPortalUrl() {
    return `${window.location.origin}/admin`;
}

function getAdminPortalLinkFields() {
    const adminPortalUrl = getAdminPortalUrl();
    return {
        adminUrl: adminPortalUrl,
        adminLink: adminPortalUrl,
        adminPortal: adminPortalUrl,
        adminPortalUrl,
        admin_portal: adminPortalUrl,
        admin_url: adminPortalUrl,
        dashboardUrl: adminPortalUrl,
        portalUrl: adminPortalUrl,
        buttonUrl: adminPortalUrl,
        actionUrl: adminPortalUrl,
        appUrl: window.location.origin,
        baseUrl: window.location.origin,
        siteUrl: window.location.origin
    };
}

function postEmailNotification(payload, successMessage, errorMessage) {
    const url = window.GOOGLE_SCRIPT_URL;
    if (!url) {
        console.warn('⚠️ GOOGLE_SCRIPT_URL is not defined on window.');
        return;
    }
    fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
        .then(() => console.log(successMessage))
        .catch(error => console.error(errorMessage, error));
}

// ============================================================
// ============ SUCCESS MODALS & SHARING HELPERS ============
// ============================================================
function showSuccessModal(ticketId, complaint) {
    currentTicketId = ticketId;
    const ticketDisplay = document.getElementById('ticketDisplay');
    if (ticketDisplay) {
        ticketDisplay.textContent = ticketId;
    }
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeSuccessModal() {
    const modal = document.getElementById('successModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function showLibrarySuccessModal(ticketId, request) {
    currentLibraryTicketId = ticketId;
    const ticketDisplay = document.getElementById('libraryTicketDisplay');
    if (ticketDisplay) {
        ticketDisplay.textContent = ticketId;
    }
    const modal = document.getElementById('librarySuccessModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeLibrarySuccessModal() {
    const modal = document.getElementById('librarySuccessModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function copyTicketId(event) {
    if (event) event.preventDefault();
    if (currentTicketId) {
        navigator.clipboard.writeText(currentTicketId)
            .then(() => {
                alert('📋 Ticket ID copied to clipboard: ' + currentTicketId);
            })
            .catch(err => {
                console.error('Failed to copy ticket ID:', err);
            });
    }
}

function copyLibraryTicketId(event) {
    if (event) event.preventDefault();
    if (currentLibraryTicketId) {
        navigator.clipboard.writeText(currentLibraryTicketId)
            .then(() => {
                alert('📋 Library Ticket ID copied to clipboard: ' + currentLibraryTicketId);
            })
            .catch(err => {
                console.error('Failed to copy library ticket ID:', err);
            });
    }
}

function shareWhatsApp() {
    if (currentTicketId && currentComplaintData) {
        const priorityEmoji = currentComplaintData.priority === 'Critical' ? '🚨' : currentComplaintData.priority === 'High' ? '⚠️' : '📋';
        const text = encodeURIComponent(
            `*Aubergine Amenities Desk*\n\n` +
            `Hi, a new complaint has been raised:\n` +
            `- *Ticket ID:* ${currentTicketId}\n` +
            `- *Subject:* ${currentComplaintData.subject}\n` +
            `- *Priority:* ${priorityEmoji} ${currentComplaintData.priority}\n` +
            `- *Location:* ${currentComplaintData.empLocation}\n` +
            `- *Status:* Pending\n\n` +
            `Please review it here: ${getAdminPortalUrl()}`
        );
        window.open(`https://api.whatsapp.com/send?phone=${ADMIN_WHATSAPP}&text=${text}`, '_blank');
    }
}

// Bind to window scope for inline onclick event handlers
window.showSuccessModal = showSuccessModal;
window.closeSuccessModal = closeSuccessModal;
window.showLibrarySuccessModal = showLibrarySuccessModal;
window.closeLibrarySuccessModal = closeLibrarySuccessModal;
window.copyTicketId = copyTicketId;
window.copyLibraryTicketId = copyLibraryTicketId;
window.shareWhatsApp = shareWhatsApp;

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
let LIBRARY_BOOKS = getSortedUniqueBooks(DEFAULT_BOOKS);  // Will be populated from Firebase
let libraryBooksListenerStarted = false;

function normalizeBookName(name) {
    return String(name || '').trim().replace(/\s+/g, ' ');
}

function getSortedUniqueBooks(books) {
    const uniqueBooks = new Map();

    (books || []).forEach(book => {
        const cleanName = normalizeBookName(book.name);
        if (!cleanName) return;

        const key = cleanName.toLowerCase();
        if (!uniqueBooks.has(key)) {
            uniqueBooks.set(key, { ...book, name: cleanName });
        }
    });

    return Array.from(uniqueBooks.values()).sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true })
    );
}

function setLibraryBooks(books) {
    LIBRARY_BOOKS = getSortedUniqueBooks(books && books.length ? books : DEFAULT_BOOKS);
    window.LIBRARY_BOOKS = LIBRARY_BOOKS;
    populateBookDropdown();
}

function setupLibraryBooks() {
    if (libraryBooksListenerStarted) {
        setLibraryBooks(LIBRARY_BOOKS);
        return;
    }

    libraryBooksListenerStarted = true;

    if (typeof window.listenToLibraryBooks === 'function') {
        window.listenToLibraryBooks((books) => {
            setLibraryBooks(books);
        });
    }

    if (typeof window.initializeLibraryBooks === 'function') {
        window.initializeLibraryBooks()
            .then(books => {
                if (books && books.length) setLibraryBooks(books);
            })
            .catch(error => {
                console.error('Failed to initialize library books:', error);
                setLibraryBooks(DEFAULT_BOOKS);
            });
    } else {
        setLibraryBooks(DEFAULT_BOOKS);
    }
}

// ============================================================
// ============ GOOGLE SIGN-IN ============
// ============================================================
async function handleGoogleSignIn() {
    try {
        const signMethod = window.signInWithGoogle || signInWithGoogle;
        const user = await signMethod();
        if (user) {
            console.log('✅ User signed in:', user.email);
            showMainApp(user);
        }
    } catch (error) {
        console.error('❌ Sign-in error:', error);
        alert('Sign-in failed. Please try again.');
    }
}

async function handleSignOut() {
    if (confirm('Are you sure you want to sign out?')) {
        if (typeof window.signOutUser === 'function') {
            await window.signOutUser();
        } else {
            window.location.href = '/';
        }
    }
}

// ============================================================
// ============ SHOW MAIN APP ============
// ============================================================
function showMainApp(user) {
    const loginScreen = document.getElementById('loginScreen');
    const mainApp = document.getElementById('mainApp');

    if (loginScreen) loginScreen.style.display = 'none';
    if (mainApp) mainApp.style.display = 'block';

    const userName = document.getElementById('userName');
    const userEmail = document.getElementById('userEmail');
    const userPhoto = document.getElementById('userPhoto');
    const empName = document.getElementById('empName');
    const empEmail = document.getElementById('empEmail');
    const libEmpName = document.getElementById('libEmpName');
    const libEmpEmail = document.getElementById('libEmpEmail');

    if (userName) userName.textContent = user.displayName || 'User';
    if (userEmail) userEmail.textContent = user.email;

    if (userPhoto) {
        if (user.photoURL) {
            userPhoto.src = user.photoURL;
        } else {
            userPhoto.src = 'https://ui-avatars.com/api/?name=' +
                encodeURIComponent(user.displayName || 'U') +
                '&background=524FF4&color=fff';
        }
    }

    if (empName) empName.value = user.displayName || '';
    if (empEmail) empEmail.value = user.email;
    if (libEmpName) libEmpName.value = user.displayName || '';
    if (libEmpEmail) libEmpEmail.value = user.email;

    // Auto-set department for hidden fields so validation always passes
    const empDeptEl = document.getElementById('empDept');
    const libEmpDeptEl = document.getElementById('libEmpDept');
    if (empDeptEl) empDeptEl.value = 'Other';
    if (libEmpDeptEl) libEmpDeptEl.value = 'Other';

    // Set default return date (14 days from now)
    const returnDateInput = document.getElementById('returnDate');
    if (returnDateInput) {
        const defaultReturn = new Date();
        defaultReturn.setDate(defaultReturn.getDate() + 14);
        returnDateInput.value = defaultReturn.toISOString().split('T')[0];
        const today = new Date().toISOString().split('T')[0];
        returnDateInput.min = today;
    }

    // Admin badge
    if (ADMIN_EMAILS.includes(user.email)) {
        const navLinks = document.querySelector('.nav-links');
        if (navLinks && !document.querySelector('[data-admin-btn]')) {
            const adminBtn = document.createElement('button');
            adminBtn.setAttribute('data-admin-btn', 'true');
            adminBtn.innerHTML = '⚙️ Admin Panel';
            adminBtn.style.cssText = `
                background: linear-gradient(135deg, #524FF4, #667eea);
                color: white; border: none; padding: 8px 16px;
                border-radius: 6px; cursor: pointer; font-weight: 600;
                font-size: 13px; margin-left: 10px;
            `;
            adminBtn.onclick = () => { window.location.href = '/admin'; };
            navLinks.appendChild(adminBtn);
        }
    }

    // ✅ Load dashboard data
    loadMyDashboard(user.email);

    setTimeout(() => {
        loadMyLibraryRequests(user.email);
        // ✅ Populate book dropdown
        setupLibraryBooks();
    }, 500);

    // Route to correct tab based on query param
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam === 'library') {
        showSection('library');
    } else if (tabParam === 'raise' || tabParam === 'complaint') {
        showSection('raise');
    } else if (tabParam === 'dashboard') {
        showSection('my-complaints');
    }

    console.log('✅ Main app shown for:', user.email);
}

function showLoginScreen() {
    const loginScreen = document.getElementById('loginScreen');
    const mainApp = document.getElementById('mainApp');
    if (loginScreen) loginScreen.style.display = 'flex';
    if (mainApp) mainApp.style.display = 'none';
}

// ============================================================
// ============ LOAD MY DASHBOARD (COMPLAINTS) ============
// ============================================================
async function loadMyDashboard(email) {
    console.log('📋 Loading complaints for:', email);

    try {
        if (typeof listenToMyComplaints === 'function') {
            console.log('✅ Using listenToMyComplaints');
            listenToMyComplaints(email, (complaints) => {
                console.log('✅ Complaints received:', complaints.length);
                myComplaintsCache = complaints;
                renderMyDashboard(complaints);
            });
            return;
        }

        if (typeof loadMyComplaintsFromFirebase === 'function') {
            console.log('✅ Using loadMyComplaintsFromFirebase fallback');
            const complaints = await loadMyComplaintsFromFirebase(email);
            myComplaintsCache = complaints;
            renderMyDashboard(complaints);
            return;
        }

        if (typeof getComplaints === 'function') {
            console.log('✅ Using getComplaints cache');
            const all = getComplaints();
            const mine = all.filter(c => c.empEmail === email);
            myComplaintsCache = mine;
            renderMyDashboard(mine);
            return;
        }

        console.error('❌ No complaint function found!');
        renderMyDashboard([]);

    } catch (error) {
        console.error('❌ Complaint load error:', error);
        renderMyDashboard([]);
    }
}
// ============ RENDER MY DASHBOARD ============
// ============================================================
function renderMyDashboard(complaints) {
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const progress = complaints.filter(c => c.status === 'In Progress').length;
    const resolved = complaints.filter(c =>
        c.status === 'Resolved' || c.status === 'Closed'
    ).length;

    const elements = {
        myStatTotal: total,
        myStatPending: pending,
        myStatProgress: progress,
        myStatResolved: resolved
    };

    Object.keys(elements).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = elements[id];
    });

    const container = document.getElementById('myComplaintsList');
    if (!container) return;

    if (complaints.length === 0) {
        container.innerHTML = `
            <div class="no-data">
                <i class="fas fa-inbox"></i>
                <h3>No Complaints Yet</h3>
                <p>Click Raise Complaint to submit your first complaint</p>
            </div>`;
        return;
    }

    let html = '';
    complaints.forEach(c => { html += renderComplaintCard(c); });
    container.innerHTML = html;
}

// ============================================================
// ============ LOAD MY LIBRARY REQUESTS - FIXED ============
// ============================================================
async function loadMyLibraryRequests(email) {
    console.log('📚 Loading library requests for:', email);

    const container = document.getElementById('myLibraryList');
    if (container && container.innerHTML.trim() === '') {
        container.innerHTML = `
            <div style="text-align:center; padding:40px; color:#666;">
                <i class="fas fa-spinner fa-spin" style="font-size:30px; margin-bottom:15px;"></i>
                <p>Loading library requests...</p>
            </div>`;
    }

    try {
        // Method 1: Real-time listener
        if (typeof listenToMyLibraryRequests === 'function') {
            console.log('✅ Using listenToMyLibraryRequests (real-time)');
            listenToMyLibraryRequests(email, (requests) => {
                console.log('✅ Library requests received:', requests.length);
                myLibraryCache = requests;
                renderMyLibrary(requests);
            });
            return;
        }

        // Method 2: Direct load fallback
        if (typeof loadMyLibraryFromFirebase === 'function') {
            console.log('✅ Using loadMyLibraryFromFirebase fallback');
            const requests = await loadMyLibraryFromFirebase(email);
            console.log('✅ Library requests loaded:', requests.length);
            myLibraryCache = requests;
            renderMyLibrary(requests);
            return;
        }

        // Method 3: Cache filter fallback
        if (typeof getLibraryRequests === 'function') {
            console.log('✅ Using getLibraryRequests cache');
            const allRequests = getLibraryRequests();
            const myRequests = allRequests.filter(r => r.empEmail === email);
            console.log('✅ My library from cache:', myRequests.length);
            myLibraryCache = myRequests;
            renderMyLibrary(myRequests);
            return;
        }

        console.error('❌ No library function found! Will retry in 2 seconds...');
        // ✅ Retry after 2 seconds if functions not ready
        setTimeout(() => {
            if (typeof listenToMyLibraryRequests === 'function' ||
                typeof loadMyLibraryFromFirebase === 'function') {
                loadMyLibraryRequests(email);
            } else {
                renderMyLibrary([]);
            }
        }, 2000);

    } catch (error) {
        console.error('❌ Library load error:', error);
        renderMyLibrary([]);
    }
}

// ============================================================
// ============ RENDER MY LIBRARY - UPDATED ============
// ============================================================
function renderMyLibrary(requests) {
    // Auto-update overdue status
    const now = new Date();
    requests.forEach(r => {
        // Don't override Lost, Damaged, Replaced
        if (r.status === 'Lost' || r.status === 'Damaged' || r.status === 'Replaced') {
            r.displayStatus = r.status;
        } else if (r.status === 'Borrowed' && r.returnDate) {
            const returnDt = new Date(r.returnDate);
            if (returnDt < now) {
                r.displayStatus = 'Overdue';
            } else {
                r.displayStatus = r.status;
            }
        } else {
            r.displayStatus = r.status;
        }
    });

    const total = requests.length;
    const borrowed = requests.filter(r => r.displayStatus === 'Borrowed').length;
    const returned = requests.filter(r => r.displayStatus === 'Returned').length;
    const overdue = requests.filter(r => r.displayStatus === 'Overdue').length;
    const lost = requests.filter(r =>
        r.displayStatus === 'Lost' || r.displayStatus === 'Damaged'
    ).length;

    const elements = {
        myLibTotal: total,
        myLibBorrowed: borrowed,
        myLibReturned: returned,
        myLibOverdue: overdue
    };

    Object.keys(elements).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = elements[id];
    });

    const container = document.getElementById('myLibraryList');
    if (!container) return;

    if (requests.length === 0) {
        container.innerHTML = `
            <div class="no-data">
                <i class="fas fa-book"></i>
                <h3>No Library Requests Yet</h3>
                <p>Click Library Request to borrow your first book</p>
            </div>`;
        return;
    }

    // ✅ Show warning banner if any lost/damaged
    let html = '';
    if (lost > 0) {
        html += `
            <div style="background:linear-gradient(135deg,#e74c3c,#c0392b);color:white;
                padding:20px;border-radius:12px;margin-bottom:20px;display:flex;align-items:center;gap:15px;">
                <i class="fas fa-exclamation-triangle" style="font-size:40px;"></i>
                <div>
                    <h3 style="color:white;margin:0;">⚠️ Action Required!</h3>
                    <p style="margin:5px 0 0 0;font-size:14px;opacity:0.95;">
                        You have <strong>${lost} book(s)</strong> marked as Lost/Damaged. 
                        Please contact admin immediately for recovery action.
                    </p>
                </div>
            </div>`;
    }

    requests.forEach(r => { html += renderLibraryCard(r); });
    container.innerHTML = html;
}

// ============================================================
// ============ RENDER LIBRARY CARD - UPDATED ============
// ============================================================
function renderLibraryCard(r) {
    const status = r.displayStatus || r.status;
    const statusColors = {
        'Borrowed': '#4facfe',
        'Returned': '#43e97b',
        'Overdue': '#fa709a',
        'Pending': '#f6d365',
        'Lost': '#e74c3c',
        'Damaged': '#e67e22',
        'Replaced': '#9b59b6'
    };
    const statusColor = statusColors[status] || '#7f8c8d';

    let html = `<div class="complaint-card" style="border-left: 4px solid ${statusColor};">`;

    // ✅ WARNING BANNER for Lost/Damaged
    if (status === 'Lost') {
        html += `
            <div style="background:linear-gradient(135deg,#e74c3c,#c0392b);color:white;padding:12px 15px;
                border-radius:8px 8px 0 0;margin:-20px -20px 15px -20px;display:flex;align-items:center;gap:10px;">
                <i class="fas fa-exclamation-triangle" style="font-size:20px;"></i>
                <div>
                    <strong>⚠️ Book Marked as LOST</strong>
                    <div style="font-size:12px;opacity:0.9;margin-top:3px;">
                        Please contact admin immediately for recovery action
                    </div>
                </div>
            </div>`;
    } else if (status === 'Damaged') {
        html += `
            <div style="background:linear-gradient(135deg,#e67e22,#d35400);color:white;padding:12px 15px;
                border-radius:8px 8px 0 0;margin:-20px -20px 15px -20px;display:flex;align-items:center;gap:10px;">
                <i class="fas fa-exclamation-circle" style="font-size:20px;"></i>
                <div>
                    <strong>⚠️ Book Marked as DAMAGED</strong>
                    <div style="font-size:12px;opacity:0.9;margin-top:3px;">
                        Please check admin notes for further action
                    </div>
                </div>
            </div>`;
    } else if (status === 'Replaced') {
        html += `
            <div style="background:linear-gradient(135deg,#9b59b6,#8e44ad);color:white;padding:12px 15px;
                border-radius:8px 8px 0 0;margin:-20px -20px 15px -20px;display:flex;align-items:center;gap:10px;">
                <i class="fas fa-check-circle" style="font-size:20px;"></i>
                <div>
                    <strong>✅ Book Replaced Successfully</strong>
                    <div style="font-size:12px;opacity:0.9;margin-top:3px;">
                        Case closed - Thank you for the replacement
                    </div>
                </div>
            </div>`;
    } else if (status === 'Overdue') {
        html += `
            <div style="background:linear-gradient(135deg,#fa709a,#fee140);color:white;padding:12px 15px;
                border-radius:8px 8px 0 0;margin:-20px -20px 15px -20px;display:flex;align-items:center;gap:10px;">
                <i class="fas fa-clock" style="font-size:20px;"></i>
                <div>
                    <strong>⏰ Book is OVERDUE</strong>
                    <div style="font-size:12px;opacity:0.9;margin-top:3px;">
                        Please return the book as soon as possible
                    </div>
                </div>
            </div>`;
    }

    html += '<div class="complaint-header">';
    html += `<span class="ticket-id"><i class="fas fa-book"></i> ${r.ticketId}</span>`;
    html += `<div><span class="status-badge" style="background:${statusColor}; color:white; padding:4px 12px; border-radius:6px;">${status}</span></div>`;
    html += '</div>';
    html += `<div class="complaint-subject" style="font-size:18px; color:#2c3e50;">${r.bookName}</div>`;

    if (r.bookAuthor) {
        html += `<p style="color:var(--text-light);font-size:13px;margin:5px 0;">
                    <i class="fas fa-user-edit"></i> by ${r.bookAuthor}
                 </p>`;
    }

    html += '<div class="complaint-meta">';
    html += `<span><i class="fas fa-tags"></i> ${r.bookCategory}</span>`;
    html += `<span><i class="fas fa-bullseye"></i> ${r.bookPurpose}</span>`;
    html += `<span><i class="fas fa-building"></i> ${r.empDept}</span>`;
    html += `<span><i class="fas fa-clock"></i> ${timeAgo(r.createdAt)}</span>`;
    html += '</div>';

    html += `<div style="display:flex; gap:15px; margin-top:10px; padding:10px; 
                background:#f8f9fa; border-radius:6px; font-size:13px; flex-wrap:wrap;">`;
    html += `<span><strong>📅 Borrowed:</strong> ${formatDateShort(r.createdAt)}</span>`;
    html += `<span><strong>📅 Return By:</strong> ${formatDateShort(r.returnDate)}</span>`;
    if (r.returnedDate) {
        html += `<span><strong>✅ Returned:</strong> ${formatDateShort(r.returnedDate)}</span>`;
    }
    html += '</div>';

    if (r.notes) {
        html += `<div style="margin-top:10px;padding:10px;background:#fff8e1;
                    border-radius:6px;font-size:13px;">
                    <strong><i class="fas fa-sticky-note"></i> Your Notes:</strong> ${r.notes}
                 </div>`;
    }

    if (r.adminNotes) {
        const noteColor = (status === 'Lost' || status === 'Damaged') ? '#ffebee' : '#f0f7ff';
        const borderColor = (status === 'Lost' || status === 'Damaged') ? '#e74c3c' : '#11998e';
        html += `<div style="margin-top:10px;padding:12px;background:${noteColor};
                    border-radius:6px;font-size:13px;border-left:4px solid ${borderColor};">
                    <strong><i class="fas fa-comment"></i> Admin Response:</strong><br>
                    <span style="margin-top:5px;display:inline-block;">${r.adminNotes}</span>
                 </div>`;
    }

    html += '</div>';
    return html;
}

// ============================================================
// ============ RENDER COMPLAINT CARD ============
// ============================================================
function renderComplaintCard(c) {
    const statusClass = c.status.replace(/\s+/g, '-');
    let html = `<div class="complaint-card priority-${c.priority}">`;
    html += '<div class="complaint-header">';
    html += `<span class="ticket-id"><i class="fas fa-ticket-alt"></i> ${c.ticketId}</span>`;
    html += `<div>
                <span class="status-badge status-${statusClass}">${c.status}</span>
                <span class="priority-badge ${c.priority}">${c.priority}</span>
             </div>`;
    html += '</div>';
    html += `<div class="complaint-subject">${c.subject}</div>`;
    html += `<p style="color:var(--text-light);font-size:13px;margin:8px 0;">${c.description}</p>`;
    html += '<div class="complaint-meta">';
    html += `<span><i class="fas fa-tag"></i> ${c.category}</span>`;
    html += `<span><i class="fas fa-building"></i> ${c.empDept}</span>`;
    html += `<span><i class="fas fa-map-marker-alt"></i> ${c.empLocation}</span>`;
    html += `<span><i class="fas fa-clock"></i> ${timeAgo(c.createdAt)}</span>`;
    html += '</div>';

    if (c.photos && c.photos.length > 0) {
        html += '<div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">';
        c.photos.forEach(photo => {
            html += `<img src="${photo}" 
                        style="width:80px; height:80px; object-fit:cover; border-radius:6px; cursor:pointer;" 
                        onclick="window.open('${photo}', '_blank')">`;
        });
        html += '</div>';
    }

    if (c.adminNotes) {
        html += `<div style="margin-top:10px;padding:10px;background:#f0f7ff;
                    border-radius:6px;font-size:13px;">
                    <strong><i class="fas fa-comment"></i> Admin Response:</strong> ${c.adminNotes}
                 </div>`;
    }

    html += '</div>';
    return html;
}

// ============================================================
// ============ NAVIGATION ============
// ============================================================
function showSection(section) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

    const targetSection = document.getElementById(section + '-section');
    if (targetSection) targetSection.classList.add('active');

    document.querySelectorAll('.nav-link').forEach(link => {
        if (link.getAttribute('onclick') &&
            link.getAttribute('onclick').includes(section)) {
            link.classList.add('active');
        }
    });

    // ✅ Reload data when entering different sections
    if (section === 'my-complaints') {
        const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
        if (user) {
            loadMyDashboard(user.email);
            loadMyLibraryRequests(user.email);
        }
    }
}

function toggleMobileMenu() {
    const menu = document.getElementById('mobileMenu');
    if (menu) menu.classList.toggle('active');
}

// ============================================================
// ============ POPULATE BOOK DROPDOWN ============
// ============================================================
function populateBookDropdown() {
    const bookSelect = document.getElementById('bookName');
    if (!bookSelect) return;

    // Clear existing options (keep the default one)
    bookSelect.innerHTML = '<option value="">-- Select a Book --</option>';

    // Add all books to the dropdown in A-Z order.
    getSortedUniqueBooks(LIBRARY_BOOKS).forEach(book => {
        const option = document.createElement('option');
        option.value = book.id;
        option.dataset.author = book.author;
        option.dataset.category = book.category;

        if (book.available === 0) {
            option.textContent = `🚫 ${book.name} (Currently Borrowed)`;
            option.disabled = true;
            option.style.color = '#999';
        } else {
            option.textContent = book.name;
        }
        bookSelect.appendChild(option);
    });

    console.log('✅ Book dropdown populated with ' + LIBRARY_BOOKS.length + ' books');
}

// ============================================================
// ============ POPULATE SETTINGS DROPDOWNS ============
// ============================================================
function populateLocations(locations) {
    const locSelect = document.getElementById('empLocation');
    if (!locSelect) return;
    locSelect.innerHTML = '<option value="">-- Select Location --</option>';
    if (locations) {
        locations.forEach(loc => {
            const option = document.createElement('option');
            option.value = loc.name;
            option.textContent = loc.name;
            locSelect.appendChild(option);
        });
    }
}

function populateCategories(categories) {
    const catSelect = document.getElementById('compCategory');
    if (!catSelect) return;
    catSelect.innerHTML = '<option value="">Select Category</option>';
    if (categories) {
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.name;
            option.textContent = cat.name;
            catSelect.appendChild(option);
        });
    }
}


// ============================================================
// ============ UPDATE BOOK DETAILS WHEN SELECTED ============
// ============================================================
function updateBookDetails() {
    const bookSelect = document.getElementById('bookName');
    if (!bookSelect || !bookSelect.value) return;

    const selectedOption = bookSelect.options[bookSelect.selectedIndex];
    const book = LIBRARY_BOOKS.find(b => String(b.id) === String(bookSelect.value));

    if (!book) return;

    // Check availability
    if (book.available === 0) {
        alert('⚠️ This book is currently unavailable!');
        bookSelect.value = '';
        return;
    }

    console.log('✅ Book selected: ' + book.name);
}

// ============================================================
// ============ IMAGE PREVIEW (MAX 5) ============
// ============================================================
function previewImages(event) {
    const files = Array.from(event.target.files);
    const previewContainer = document.getElementById('imagePreview');
    if (!previewContainer) return;

    if (uploadedPhotos.length + files.length > MAX_PHOTOS) {
        alert(`⚠️ Maximum ${MAX_PHOTOS} photos allowed!`);
        event.target.value = '';
        return;
    }

    files.forEach((file) => {
        if (file.size > 8 * 1024 * 1024) {
            alert(`⚠️ ${file.name} is too large! Max 2MB.`);
            return;
        }
        if (!file.type.startsWith('image/')) {
            alert(`⚠️ ${file.name} is not a valid image!`);
            return;
        }
        compressImage(file)
            .then((compressedPhoto) => {
                uploadedPhotos.push(compressedPhoto);
                renderImagePreviews();
            })
            .catch((error) => {
                console.error('Photo compression failed:', error);
                alert('Could not process ' + file.name + '. Please try another photo.');
            });
    });
    event.target.value = '';
}

function compressImage(file, maxWidth = 700, quality = 0.5) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = function (event) {
            const img = new Image();
            img.onerror = reject;
            img.onload = function () {
                const scale = Math.min(1, maxWidth / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function getComplaintPayloadSizeKb(complaint) {
    try {
        return Math.round(new Blob([JSON.stringify(complaint)]).size / 1024);
    } catch (error) {
        return 0;
    }
}

function shrinkComplaintPhotosForFirestore(complaint) {
    let photos = Array.isArray(complaint.photos) ? [...complaint.photos] : [];
    let draft = { ...complaint, photos, photo: photos[0] || '' };

    while (photos.length > 0 && getComplaintPayloadSizeKb(draft) > 750) {
        photos.pop();
        draft = { ...draft, photos, photo: photos[0] || '' };
    }

    if (photos.length !== (complaint.photos || []).length) {
        alert('Photos were too large, so only ' + photos.length + ' photo(s) were attached. The complaint details were saved.');
    }

    return draft;
}

function renderImagePreviews() {
    const preview = document.getElementById('imagePreview');
    if (!preview) return;

    if (uploadedPhotos.length === 0) {
        preview.style.display = 'none';
        preview.innerHTML = '';
        return;
    }

    preview.style.display = 'grid';
    preview.style.gridTemplateColumns = 'repeat(auto-fit, minmax(150px, 1fr))';
    preview.style.gap = '10px';
    preview.style.marginTop = '15px';

    let html = '';
    uploadedPhotos.forEach((photo, index) => {
        html += `
            <div style="position:relative; border-radius:8px; overflow:hidden; border:2px solid #e0e6ed;">
                <img src="${photo}" style="width:100%; height:140px; object-fit:cover;">
                <button type="button" onclick="removePhoto(${index})" 
                    style="position:absolute; top:5px; right:5px; background:rgba(231,76,60,0.95); 
                    color:white; border:none; width:28px; height:28px; border-radius:50%; 
                    cursor:pointer; font-weight:bold;">×</button>
                <div style="padding:6px; background:white; font-size:11px; text-align:center;">
                    Photo ${index + 1}
                </div>
            </div>`;
    });

    if (uploadedPhotos.length < MAX_PHOTOS) {
        html += `
            <div onclick="document.getElementById('compPhoto').click()" 
                style="border:2px dashed #cbd5e0; border-radius:8px; display:flex; 
                flex-direction:column; align-items:center; justify-content:center; 
                min-height:140px; cursor:pointer; background:#fafbfc;">
                <i class="fas fa-plus" style="font-size:24px; margin-bottom:8px;"></i>
                <span style="font-size:13px;">Add More</span>
                <small style="font-size:11px;">${uploadedPhotos.length}/${MAX_PHOTOS}</small>
            </div>`;
    }
    preview.innerHTML = html;
}

function removePhoto(index) {
    uploadedPhotos.splice(index, 1);
    renderImagePreviews();
}

function clearImagePreview() {
    uploadedPhotos = [];
    const preview = document.getElementById('imagePreview');
    if (preview) {
        preview.style.display = 'none';
        preview.innerHTML = '';
    }
    const input = document.getElementById('compPhoto');
    if (input) input.value = '';
}

// ============================================================
// ============ SUBMIT COMPLAINT ============
// ============================================================
async function submitComplaint(e) {
    e.preventDefault();

    const user = getCurrentUser();
    if (!user) {
        alert('Please sign in first');
        return false;
    }

    const empName = document.getElementById('empName').value.trim();
    const empEmail = document.getElementById('empEmail').value.trim();
    const empDept = document.getElementById('empDept').value;
    const empLocation = document.getElementById('empLocation').value.trim();
    const category = document.getElementById('compCategory').value;
    const priority = document.getElementById('compPriority').value;
    const subject = document.getElementById('compSubject').value.trim();
    const description = document.getElementById('compDescription').value.trim();

    if (!empName || !empEmail || !empLocation ||
        !category || !priority || !subject || !description) {
        alert('⚠️ Please fill all required fields!');
        return false;
    }

    const ticketId = generateTicketId();
    const now = new Date().toISOString();

    let complaint = {
        ticketId, empName, empEmail, empDept, empLocation,
        category, priority, subject, description,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
        assignedTo: '',
        adminNotes: '',
        photos: uploadedPhotos,
        photo: uploadedPhotos[0] || '',
        history: [{
            status: 'Pending',
            date: now,
            note: 'Complaint registered by ' + empName
        }]
    };

    complaint = shrinkComplaintPhotosForFirestore(complaint);

    const submitBtn = document.querySelector('#complaintForm button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : '';

    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
        submitBtn.disabled = true;
    }

    try {
        const result = await addComplaint(complaint);
        if (result) {
            showSuccessModal(ticketId, complaint);

            ['empDept', 'empLocation', 'compCategory', 'compPriority',
                'compSubject', 'compDescription'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });

            clearImagePreview();
            uploadedPhotos = [];
            document.getElementById('empName').value = user.displayName || '';
            document.getElementById('empEmail').value = user.email;

            // ✅ Fetch alerts recipients dynamically
            let recipients = ['sagar.t@aubergine.co'];
            try {
                if (typeof window.getNotificationEmails === 'function') {
                    recipients = await window.getNotificationEmails();
                }
            } catch (err) {
                console.error('Failed to get notification emails:', err);
            }

            sendAdminNotification(complaint, recipients);
            sendEmployeeComplaintConfirmation(complaint);
            currentComplaintData = complaint;

            // ✅ Reload dashboard
            setTimeout(() => loadMyDashboard(user.email), 500);
        }
    } catch (error) {
        console.error('❌ Submit error:', error);
        alert('❌ Failed to submit. Please try again.');
    } finally {
        if (submitBtn) {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    }
    return false;
}

// ============================================================
// ============ SUBMIT LIBRARY REQUEST ============
// ============================================================
async function submitLibraryRequest(e) {
    e.preventDefault();

    const user = getCurrentUser();
    if (!user) {
        alert('Please sign in first');
        return false;
    }

    const empName = document.getElementById('libEmpName').value.trim();
    const empEmail = document.getElementById('libEmpEmail').value.trim();
    const empDept = document.getElementById('libEmpDept').value;

    // Get book name from selected option (not from value, which is the ID)
    const bookNameSelect = document.getElementById('bookName');
    const book = LIBRARY_BOOKS.find(b => String(b.id) === String(bookNameSelect.value));
    const bookName = book ? book.name : (bookNameSelect.options[bookNameSelect.selectedIndex]?.textContent || '');

    // Find book details automatically
    const bookAuthor = book ? (book.author || '') : '';
    const bookCategory = book ? (book.category || 'Other') : 'Other';

    const bookPurpose = document.getElementById('bookPurpose').value;
    const returnDate = document.getElementById('returnDate').value;
    const notes = document.getElementById('bookNotes').value.trim();

    if (!empName || !empEmail || !bookName ||
        !bookPurpose || !returnDate) {
        alert('⚠️ Please fill all required fields!');
        return false;
    }

    const returnDt = new Date(returnDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (returnDt < today) {
        alert('⚠️ Return date must be today or in the future!');
        return false;
    }

    const ticketId = generateLibraryTicketId();
    const now = new Date().toISOString();

    const libraryRequest = {
        ticketId, empName, empEmail, empDept,
        bookId: book ? book.id : bookNameSelect.value,
        bookName, bookAuthor, bookCategory, bookPurpose,
        returnDate, notes,
        status: 'Borrowed',
        createdAt: now,
        updatedAt: now,
        returnedDate: '',
        adminNotes: '',
        history: [{
            status: 'Borrowed',
            date: now,
            note: 'Book borrowed by ' + empName
        }]
    };

    const submitBtn = document.querySelector('#libraryForm button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : '';

    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
        submitBtn.disabled = true;
    }

    try {
        const result = await addLibraryRequest(libraryRequest);
        if (result) {
            // Update book availability in Firebase to 0 (Currently Borrowed)
            if (book && typeof updateBookAvailability === 'function') {
                await updateBookAvailability(book.id, 0);
            }
            showLibrarySuccessModal(ticketId, libraryRequest);

            ['libEmpDept', 'bookName', 'bookPurpose', 'bookNotes'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });

            const defaultReturn = new Date();
            defaultReturn.setDate(defaultReturn.getDate() + 14);
            document.getElementById('returnDate').value =
                defaultReturn.toISOString().split('T')[0];

            document.getElementById('libEmpName').value = user.displayName || '';
            document.getElementById('libEmpEmail').value = user.email;

            // ✅ Fetch alerts recipients dynamically
            let recipients = ['sagar.t@aubergine.co'];
            try {
                if (typeof window.getNotificationEmails === 'function') {
                    recipients = await window.getNotificationEmails();
                }
            } catch (err) {
                console.error('Failed to get notification emails:', err);
            }

            sendLibraryNotification(libraryRequest, recipients);
            sendEmployeeLibraryConfirmation(libraryRequest);
            currentLibraryData = libraryRequest;

            // ✅ Reload library after submit
            setTimeout(() => loadMyLibraryRequests(user.email), 500);
        }
    } catch (error) {
        console.error('❌ Submit error:', error);
        alert('❌ Failed to submit. Please try again.');
    } finally {
        if (submitBtn) {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    }
    return false;
}

// ============================================================
// ============ GENERATE LIBRARY TICKET ID ============
// ============================================================
function generateLibraryTicketId() {
    const now = new Date();
    const date = now.getFullYear().toString() +
        String(now.getMonth() + 1).padStart(2, '0') +
        String(now.getDate()).padStart(2, '0');
    const todayCount = myLibraryCache.filter(r =>
        r.ticketId && r.ticketId.includes(date)
    ).length;
    const seq = String(todayCount + 1).padStart(3, '0');
    return `LIB-${date}-${seq}`;
}

// ============================================================
// ============ SEND ADMIN NOTIFICATION ============
// ============================================================
function sendAdminNotification(complaint, recipients) {
    const emojiMap = {
        'Critical': '🚨',
        'High': '⚠️',
        'Medium': '📋',
        'Low': 'ℹ️'
    };
    const emoji = emojiMap[complaint.priority] || '📝';

    postEmailNotification({
        type: 'complaint',
        recipients: recipients || ['sagar.t@aubergine.co'],
        ticketId: complaint.ticketId,
        empName: complaint.empName,
        empEmail: complaint.empEmail,
        empDept: complaint.empDept,
        empLocation: complaint.empLocation,
        category: complaint.category,
        priority: complaint.priority,
        subject: complaint.subject,
        emailSubject: emoji + ' [' + complaint.priority + '] New Complaint - ' + complaint.ticketId,
        description: complaint.description,
        createdAt: complaint.createdAt,
        ...getAdminPortalLinkFields()
    }, '✅ Complaint admin notification sent', '⚠️ Admin email failed:');
}

function sendEmployeeComplaintConfirmation(complaint) {
    if (!complaint || !complaint.empEmail) return;

    postEmailNotification({
        type: 'complaint_update',
        recipient: complaint.empEmail.trim(),
        ticketId: complaint.ticketId,
        empName: complaint.empName || 'Employee',
        subject: complaint.subject,
        newStatus: 'Pending',
        adminNotes: 'Your complaint has been received by the admin team.',
        emailSubject: `✅ Complaint Raised Successfully - ${complaint.ticketId}`
    }, `✅ Employee complaint confirmation sent for ${complaint.ticketId}`, '⚠️ Employee complaint confirmation failed:');
}

// ============================================================
// ============ SEND LIBRARY NOTIFICATION ============
// ============================================================
function sendLibraryNotification(request, recipients) {
    postEmailNotification({
        type: 'library',
        recipients: recipients || ['sagar.t@aubergine.co'],
        ticketId: request.ticketId,
        empName: request.empName,
        empEmail: request.empEmail,
        empDept: request.empDept,
        bookName: request.bookName,
        bookAuthor: request.bookAuthor || 'N/A',
        bookCategory: request.bookCategory,
        bookPurpose: request.bookPurpose,
        returnDate: request.returnDate,
        notes: request.notes || 'No notes',
        emailSubject: '📚 New Book Request - ' + request.ticketId,
        createdAt: request.createdAt,
        ...getAdminPortalLinkFields()
    }, '✅ Library admin notification sent', '⚠️ Library admin email failed:');
}

function sendEmployeeLibraryConfirmation(request) {
    if (!request || !request.empEmail) return;

    postEmailNotification({
        type: 'library_update',
        recipient: request.empEmail.trim(),
        ticketId: request.ticketId,
        empName: request.empName || 'Employee',
        bookName: request.bookName,
        newStatus: request.status || 'Borrowed',
        adminNotes: 'Your library request has been received by the admin team.',
        emailSubject: `✅ Library Request Raised Successfully - ${request.ticketId}`
    }, `✅ Employee library confirmation sent for ${request.ticketId}`, '⚠️ Employee library confirmation failed:');
}


let authChecked = false;

function hideLoadingScreen() {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
        loadingScreen.style.opacity = '0';
        setTimeout(() => { loadingScreen.style.display = 'none'; }, 300);
    }
}

function initializeEmployeeAuth() {
    if (authChecked) return;

    if (typeof window.listenToAuthState === 'function') {
        window.listenToAuthState(async (user) => {
            authChecked = true;
            if (user) {
                console.log('👤 Employee authenticated:', user.email);
                window.currentUser = user;

                // Fetch settings locations and categories to populate dropdowns
                try {
                    const locations = (typeof window.getLocations === 'function') ? window.getLocations() : [];
                    const categories = (typeof window.getCategories === 'function') ? window.getCategories() : [];
                    populateLocations(locations);
                    populateCategories(categories);

                    // Listen to location and category updates in real-time
                    if (typeof window.listenToLocations === 'function') {
                        window.listenToLocations((locs) => {
                            populateLocations(locs);
                        });
                    }
                    if (typeof window.listenToCategories === 'function') {
                        window.listenToCategories((cats) => {
                            populateCategories(cats);
                        });
                    }
                } catch (err) {
                    console.error('Failed to populate dropdowns:', err);
                }

                showMainApp(user);
                hideLoadingScreen();
            } else {
                console.log('👤 No user authenticated. Showing login screen.');
                window.currentUser = null;
                showLoginScreen();
                hideLoadingScreen();
            }
        });
    } else {
        // Fallback for local preview if Firebase auth doesn't exist
        console.warn('⚠️ listenToAuthState not found. Falling back to local test user.');
        authChecked = true;
        const mockUser = {
            email: 'test@aubergine.co',
            displayName: 'Test Employee',
            photoURL: 'https://via.placeholder.com/150'
        };
        window.currentUser = mockUser;

        // Populate static defaults if functions are missing
        const defaultLocs = [{ name: 'Studio Room' }, { name: 'Cafeteria' }];
        const defaultCats = [{ name: 'Electrical Issue' }, { name: 'Plumbing' }];
        populateLocations(defaultLocs);
        populateCategories(defaultCats);

        showMainApp(mockUser);
        hideLoadingScreen();
    }
}

function showLoginScreen() {
    const loginScreen = document.getElementById('loginScreen');
    const mainApp = document.getElementById('mainApp');
    if (loginScreen) loginScreen.style.display = 'flex';
    if (mainApp) mainApp.style.display = 'none';
}

// ============================================================
// ============ DASHBOARD TAB SWITCHING ============
// ============================================================
function switchDashboardTab(tab) {
    const complaintsContent = document.getElementById('complaintsTabContent');
    const libraryContent = document.getElementById('libraryTabContent');
    const tabComplaints = document.getElementById('tabComplaints');
    const tabLibrary = document.getElementById('tabLibrary');

    if (tab === 'complaints') {
        if (complaintsContent) complaintsContent.style.display = 'block';
        if (libraryContent) libraryContent.style.display = 'none';
        if (tabComplaints) tabComplaints.classList.add('active');
        if (tabLibrary) tabLibrary.classList.remove('active');
    } else {
        if (complaintsContent) complaintsContent.style.display = 'none';
        if (libraryContent) libraryContent.style.display = 'block';
        if (tabLibrary) tabLibrary.classList.add('active');
        if (tabComplaints) tabComplaints.classList.remove('active');

        // ✅ Reload library data when tab is clicked
        const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
        if (user) {
            loadMyLibraryRequests(user.email);
        }
    }
}

// Try running immediately
if (typeof window.listenToAuthState === 'function') {
    initializeEmployeeAuth();
} else {
    // Wait for events
    window.addEventListener('firebaseReady', initializeEmployeeAuth);
    window.addEventListener('load', () => {
        setTimeout(initializeEmployeeAuth, 500);
    });
}

console.log('✅ employee.js loaded - Complaints + Library feature!');
