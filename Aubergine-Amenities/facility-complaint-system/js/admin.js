// ============ FIREBASE AUTH CHECK ============
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

const ADMIN_EMAILS = ["sagar.t@aubergine.co"];
const auth = getAuth();

// ============================================================
// ============ LIBRARY BOOKS - LOADED FROM FIREBASE ============
// ============================================================
let LIBRARY_BOOKS = [];  // Will be populated from Firebase

// ✅ HIDE LOADING SCREEN
function hideLoadingScreen() {
    const loadingScreen = document.getElementById('loadingScreen');
    const adminLayout = document.getElementById('adminLayout');
    if (loadingScreen) {
        loadingScreen.style.opacity = '0';
        setTimeout(() => { loadingScreen.style.display = 'none'; }, 300);
    }
    if (adminLayout) adminLayout.style.display = 'flex';
}

function showLoadingScreen(message = 'Loading...') {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
        const msgEl = loadingScreen.querySelector('p');
        if (msgEl) msgEl.textContent = message;
        loadingScreen.style.display = 'flex';
        loadingScreen.style.opacity = '1';
    }
}

let authVerified = false;
let authChecked = false;

// Setup listeners when admin is authenticated
function initializeListeners() {
    // Setup initial fallback if window.DEFAULT_BOOKS is available
    if (window.DEFAULT_BOOKS) {
        LIBRARY_BOOKS = window.DEFAULT_BOOKS;
    }

    // Real-time admin roles list (Super Admin only)
    if (window.currentAdminRole === 'super_admin' && typeof window.listenToAdminRoles === 'function') {
        window.listenToAdminRoles((admins) => {
            console.log('✅ Admin roles updated in real-time:', admins.length);
            window.ADMIN_ROLES_LIST = admins;
            const activeSection = document.querySelector('.admin-section.active');
            if (activeSection && activeSection.id === 'team-management-section') {
                renderAdminsTable();
            }
        });
    }

    // ✅ Listen to library books updates from Firebase in real-time
    if (typeof listenToLibraryBooks === 'function') {
        listenToLibraryBooks((books) => {
            console.log('✅ Library books updated in real-time:', books.length);
            if (books && books.length > 0) {
                LIBRARY_BOOKS = books;
            } else if (window.DEFAULT_BOOKS) {
                LIBRARY_BOOKS = window.DEFAULT_BOOKS;
            }
            
            // If we are currently on the manage-books section, re-render the removal table
            const activeSection = document.querySelector('.admin-section.active');
            if (activeSection && activeSection.id === 'manage-books-section') {
                renderBooksForRemoval();
            }
        });
    } else if (typeof initializeLibraryBooks === 'function') {
        initializeLibraryBooks().then(() => {
            console.log('✅ Library books initialized');
            if (typeof getAllBooks === 'function') {
                const books = getAllBooks();
                if (books && books.length > 0) {

                    LIBRARY_BOOKS = books;
                }
            }
        }).catch(err => {
            console.error('❌ Error initializing library books:', err);
        });
    }
    
    // Real-time complaint listener
    if (typeof listenToComplaints === 'function') {
        listenToComplaints(() => {
            loadDashboard();
            const activeSection = document.querySelector('.admin-section.active');
            if (activeSection) {
                const sectionId = activeSection.id.replace('-section', '');
                if (sectionId === 'all-complaints') renderAllComplaints();
                if (sectionId === 'pending') renderStatusComplaints('Pending', 'pendingTable');
                if (sectionId === 'in-progress') renderStatusComplaints('In Progress', 'progressTable');
                if (sectionId === 'resolved') renderStatusComplaints('Resolved', 'resolvedTable');
                if (sectionId === 'reports') renderReports();
            }
        });
    }

    // Real-time library listener
    if (typeof listenToLibraryRequests === 'function') {
        listenToLibraryRequests(() => {
            loadDashboard();
            const activeSection = document.querySelector('.admin-section.active');
            if (activeSection) {
                const sectionId = activeSection.id.replace('-section', '');
                if (sectionId === 'all-books') renderAllLibrary();
                if (sectionId === 'borrowed-books') renderLibraryByStatus('Borrowed', 'borrowedTable');
                if (sectionId === 'returned-books') renderLibraryByStatus('Returned', 'returnedTable');
                if (sectionId === 'overdue-books') renderLibraryByStatus('Overdue', 'overdueTable');
                if (sectionId === 'lost-books') renderLostBooks();
            }
        });
    }
}

function initializeAdminAuth() {
    if (authChecked) return;
    
    // Check for local testing bypass
    if (window.location.search.includes('bypass_auth=true')) {
        console.warn('⚠️ Bypassing auth via query parameter. Falling back to local test admin user.');
        authChecked = true;
        authVerified = true;
        window.currentAdminRole = 'super_admin';
        
        const sidebarTeam = document.getElementById('sidebarTeamManagement');
        if (sidebarTeam) sidebarTeam.style.display = 'flex';
        
        const adminEmailEl = document.getElementById('adminEmailDisplay');
        if (adminEmailEl) {
            adminEmailEl.innerHTML = `sagar.t@aubergine.co <span class="badge" style="background:#9b59b6; font-size: 10px; margin-left: 5px; vertical-align: middle;">Super Admin</span>`;
        }
        loadDashboard();
        initializeListeners();
        hideLoadingScreen();
        return;
    }
    
    if (typeof window.listenToAuthState === 'function') {
        window.listenToAuthState(async (user) => {
            authChecked = true;
            if (user) {
                try {
                    let role = null;
                    if (typeof window.getAdminRole === 'function') {
                        role = await window.getAdminRole(user.email);
                    }
                    
                    const BOOTSTRAP_ADMIN_EMAILS = ["sagar.t@aubergine.co"];
                    
                    if (!role) {
                        if (BOOTSTRAP_ADMIN_EMAILS.includes(user.email.toLowerCase().trim())) {
                            role = 'super_admin';
                            if (typeof window.addOrUpdateAdminRole === 'function') {
                                try {
                                    await window.addOrUpdateAdminRole(user.email, 'super_admin', 'system');
                                } catch (seedErr) {
                                    console.warn("⚠️ Firestore write for auto-seeding role failed (likely rules are not deployed yet). Proceeding with Super Admin fallback.", seedErr);
                                }
                            }
                        }
                    }
                    
                    if (role) {
                        console.log('✅ Admin verified:', user.email, 'Role:', role);
                        authVerified = true;
                        window.currentAdminRole = role;
                        
                        // Set display of Team Management sidebar link
                        const sidebarTeam = document.getElementById('sidebarTeamManagement');
                        if (sidebarTeam) {
                            sidebarTeam.style.display = (role === 'super_admin') ? 'flex' : 'none';
                        }
                        
                        // Hide Add Book Form Card if View role
                        const addBookCard = document.getElementById('addBookFormCard');
                        if (addBookCard) {
                            addBookCard.style.display = (role === 'view') ? 'none' : 'block';
                        }
                        
                        const adminEmailEl = document.getElementById('adminEmailDisplay');
                        if (adminEmailEl) {
                            let roleName = 'Viewer';
                            let badgeColor = '#95a5a6';
                            if (role === 'super_admin') {
                                roleName = 'Super Admin';
                                badgeColor = '#9b59b6';
                            } else if (role === 'edit') {
                                roleName = 'Editor';
                                badgeColor = '#3498db';
                            }
                            adminEmailEl.innerHTML = `${user.email} <span class="badge" style="background:${badgeColor}; font-size: 10px; margin-left: 5px; vertical-align: middle;">${roleName}</span>`;
                        }
                        
                        loadDashboard();
                        initializeListeners();
                        hideLoadingScreen();
                    } else {
                        console.warn('❌ Unauthorized or not logged in as Admin. Redirecting to landing page.');
                        if (typeof window.signOutUser === 'function') {
                            await window.signOutUser();
                        } else {
                            await signOut(auth);
                            window.location.href = '/';
                        }
                    }
                } catch (err) {
                    console.error("❌ Error verifying admin role:", err);
                    // Even on error (e.g. Firestore rules not yet deployed), allow bootstrap admins in
                    const BOOTSTRAP_ADMIN_EMAILS = ["sagar.t@aubergine.co"];
                    if (BOOTSTRAP_ADMIN_EMAILS.includes(user.email.toLowerCase().trim())) {
                        console.warn("⚠️ Firestore error but user is a bootstrap admin. Allowing Super Admin access.", err.message);
                        authVerified = true;
                        window.currentAdminRole = 'super_admin';
                        const sidebarTeam = document.getElementById('sidebarTeamManagement');
                        if (sidebarTeam) sidebarTeam.style.display = 'flex';
                        const adminEmailEl = document.getElementById('adminEmailDisplay');
                        if (adminEmailEl) {
                            adminEmailEl.innerHTML = `${user.email} <span class="badge" style="background:#9b59b6; font-size: 10px; margin-left: 5px; vertical-align: middle;">Super Admin</span>`;
                        }
                        loadDashboard();
                        initializeListeners();
                        hideLoadingScreen();
                    } else {
                        alert("Verification error: " + err.message);
                        window.location.href = '/';
                    }
                }
            } else {
                console.warn('❌ Not logged in as Admin. Redirecting to landing page.');
                window.location.href = '/';
            }
        });
    } else {
        // Fallback for local testing without Firebase
        console.warn('⚠️ listenToAuthState not found. Falling back to local test admin user.');
        authChecked = true;
        authVerified = true;
        window.currentAdminRole = 'super_admin';
        
        const sidebarTeam = document.getElementById('sidebarTeamManagement');
        if (sidebarTeam) {
            sidebarTeam.style.display = 'flex';
        }
        
        const mockAdminUser = {
            email: 'sagar.t@aubergine.co',
            displayName: 'Admin User',
            photoURL: 'https://via.placeholder.com/150'
        };
        const adminEmailEl = document.getElementById('adminEmailDisplay');
        if (adminEmailEl) {
            adminEmailEl.innerHTML = `${mockAdminUser.email} <span class="badge" style="background:#9b59b6; font-size: 10px; margin-left: 5px; vertical-align: middle;">Super Admin</span>`;
        }
        loadDashboard();
        initializeListeners();
        hideLoadingScreen();
    }
}

// Try running immediately
if (typeof window.listenToAuthState === 'function') {
    initializeAdminAuth();
} else {
    // Wait for events
    window.addEventListener('firebaseReady', initializeAdminAuth);
    window.addEventListener('load', () => {
        setTimeout(initializeAdminAuth, 500);
    });
}

window.logoutAdmin = async function() {
    if (confirm('Are you sure you want to logout?')) {
        if (typeof window.signOutUser === 'function') {
            await window.signOutUser();
        } else {
            window.location.href = '/';
        }
    }
};

// ============ CHARTS ============
let statusChart, categoryChart, priorityChart;
let dashboardLibStatusChart, dashboardLibCategoryChart;
let selectedComplaints = new Set();

// ============ SIDEBAR NAVIGATION ============
function showAdminSection(section) {
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));

    const targetSection = document.getElementById(`${section}-section`);
    if (targetSection) targetSection.classList.add('active');

    const links = document.querySelectorAll('.sidebar-link');
    links.forEach(link => {
        if (link.getAttribute('onclick') && link.getAttribute('onclick').includes(`'${section}'`)) {
            link.classList.add('active');
        }
    });

    const titles = {
        'dashboard': 'Dashboard',
        'all-complaints': 'All Complaints',
        'pending': 'Pending Complaints',
        'in-progress': 'In Progress',
        'resolved': 'Resolved Complaints',
        'all-books': '📚 Total Books Request',
        'borrowed-books': '📖 Borrowed Books',
        'returned-books': '↩️ Returned Books',
        'overdue-books': '⚠️ Overdue Books',
        'lost-books': '🚨 Lost & Damaged Books',
        'manage-books': '📖 Manage Books',
        'team-management': '👥 Team Management',
        'reports': 'Reports & Analytics',
        'app-settings': '⚙️ App Settings'
    };
    document.getElementById('pageTitle').textContent = titles[section] || 'Dashboard';

    // Complaint sections
    if (section === 'all-complaints') renderAllComplaints();
    if (section === 'pending') renderStatusComplaints('Pending', 'pendingTable');
    if (section === 'in-progress') renderStatusComplaints('In Progress', 'progressTable');
    if (section === 'resolved') renderStatusComplaints('Resolved', 'resolvedTable');
    if (section === 'reports') renderReports();

    // Library sections
    if (section === 'all-books') renderAllLibrary();
    if (section === 'borrowed-books') renderLibraryByStatus('Borrowed', 'borrowedTable');
    if (section === 'returned-books') renderLibraryByStatus('Returned', 'returnedTable');
    if (section === 'overdue-books') renderLibraryByStatus('Overdue', 'overdueTable');
    if (section === 'lost-books') renderLostBooks();
    if (section === 'manage-books') renderBooksForRemoval();
    if (section === 'team-management') renderAdminsTable();
    if (section === 'app-settings') {
        renderSettingsLocations();
        renderSettingsCategories();
        renderEmployeePortalQr();
    }

    closeSidebar();
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    if (sidebar.classList.contains('active')) {
        closeSidebar();
    } else {
        openSidebar();
    }
}

function openSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (!sidebar) return;

    sidebar.classList.add('active');
    if (overlay) overlay.classList.add('active');
    document.body.classList.add('sidebar-open');
}

function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar) sidebar.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
    document.body.classList.remove('sidebar-open');
}

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeSidebar();
});

window.addEventListener('resize', () => {
    if (window.innerWidth > 768) closeSidebar();
});

// ============ LOAD DASHBOARD ============
function loadDashboard() {
    const complaints = typeof getComplaints === 'function' ? getComplaints() : [];

    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const inProgress = complaints.filter(c => c.status === 'In Progress').length;
    const resolved = complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;
    const critical = complaints.filter(c => c.priority === 'Critical').length;
    const closed = complaints.filter(c => c.status === 'Closed').length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statPending').textContent = pending;
    document.getElementById('statProgress').textContent = inProgress;
    document.getElementById('statResolved').textContent = resolved;
    document.getElementById('statCritical').textContent = critical;
    document.getElementById('statClosed').textContent = closed;

    document.getElementById('totalBadge').textContent = total;
    document.getElementById('pendingBadge').textContent = pending;
    document.getElementById('progressBadge').textContent = inProgress;
    document.getElementById('resolvedBadge').textContent = resolved;

    // Library stats
    if (typeof getLibraryRequests === 'function') {
        const library = getLibraryRequests();
        const libStats = calculateLibraryStats(library);

        const libTotalEl = document.getElementById('libStatTotal');
        const libBorrowedEl = document.getElementById('libStatBorrowed');
        const libReturnedEl = document.getElementById('libStatReturned');
        const libOverdueEl = document.getElementById('libStatOverdue');
        const libLostEl = document.getElementById('libStatLost');

        if (libTotalEl) libTotalEl.textContent = libStats.total;
        if (libBorrowedEl) libBorrowedEl.textContent = libStats.borrowed;
        if (libReturnedEl) libReturnedEl.textContent = libStats.returned;
        if (libOverdueEl) libOverdueEl.textContent = libStats.overdue;
        if (libLostEl) libLostEl.textContent = libStats.lost;

        const libTotalBadge = document.getElementById('libTotalBadge');
        const libBorrowedBadge = document.getElementById('libBorrowedBadge');
        const libReturnedBadge = document.getElementById('libReturnedBadge');
        const libOverdueBadge = document.getElementById('libOverdueBadge');
        const libLostBadge = document.getElementById('libLostBadge');
        if (libTotalBadge) libTotalBadge.textContent = libStats.total;
        if (libBorrowedBadge) libBorrowedBadge.textContent = libStats.borrowed;
        if (libReturnedBadge) libReturnedBadge.textContent = libStats.returned;
        if (libOverdueBadge) libOverdueBadge.textContent = libStats.overdue;
        if (libLostBadge) libLostBadge.textContent = libStats.lost;

        renderRecentLibrary(library.slice(0, 5));
        renderDashboardLibraryCharts(library);
    }

    renderCharts(complaints);
    renderRecentComplaints(complaints.slice(0, 5));
}

// ============ LIBRARY HELPER: Calculate display status ============
function calculateLibraryStats(library) {
    const now = new Date();
    let total = library.length, borrowed = 0, returned = 0, overdue = 0, lost = 0;

    library.forEach(r => {
        if (r.status === 'Lost' || r.status === 'Damaged') {
            lost++;
        } else if (r.status === 'Returned' || r.status === 'Replaced') {
            returned++;
        } else if (r.status === 'Borrowed') {
            if (r.returnDate && new Date(r.returnDate) < now) {
                overdue++;
            } else {
                borrowed++;
            }
        }
    });

    return { total, borrowed, returned, overdue, lost };
}

function getDisplayStatus(r) {
    if (r.status === 'Lost') return 'Lost';
    if (r.status === 'Damaged') return 'Damaged';
    if (r.status === 'Replaced') return 'Replaced';
    if (r.status === 'Returned') return 'Returned';
    
    if (r.status === 'Borrowed' && r.returnDate && new Date(r.returnDate) < new Date()) {
        return 'Overdue';
    }
    return r.status;
}

// ============ RENDER CHARTS ============
function renderCharts(complaints) {
    const statusData = {
        'Pending': complaints.filter(c => c.status === 'Pending').length,
        'In Progress': complaints.filter(c => c.status === 'In Progress').length,
        'Resolved': complaints.filter(c => c.status === 'Resolved').length,
        'Closed': complaints.filter(c => c.status === 'Closed').length,
        'Rejected': complaints.filter(c => c.status === 'Rejected').length
    };

    if (statusChart) statusChart.destroy();
    const statusCanvas = document.getElementById('statusChart');
    if (statusCanvas) {
        statusChart = new Chart(statusCanvas, {
            type: 'doughnut',
            data: {
                labels: Object.keys(statusData),
                datasets: [{
                    data: Object.values(statusData),
                    backgroundColor: ['#f6d365', '#4facfe', '#43e97b', '#a18cd1', '#fa709a'],
                    borderWidth: 3, borderColor: '#ffffff', hoverOffset: 8
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '65%',
                plugins: { legend: { position: 'bottom' } }
            }
        });
    }

    const categories = {};
    complaints.forEach(c => { categories[c.category] = (categories[c.category] || 0) + 1; });

    if (categoryChart) categoryChart.destroy();
    const categoryCanvas = document.getElementById('categoryChart');
    if (categoryCanvas) {
        categoryChart = new Chart(categoryCanvas, {
            type: 'bar',
            data: {
                labels: Object.keys(categories),
                datasets: [{
                    label: 'Complaints', data: Object.values(categories),
                    backgroundColor: 'rgba(102, 126, 234, 0.85)',
                    borderRadius: 8, barThickness: 28
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
            }
        });
    }

    const priorityData = {
        'Low': complaints.filter(c => c.priority === 'Low').length,
        'Medium': complaints.filter(c => c.priority === 'Medium').length,
        'High': complaints.filter(c => c.priority === 'High').length,
        'Critical': complaints.filter(c => c.priority === 'Critical').length
    };

    if (priorityChart) priorityChart.destroy();
    const priorityCanvas = document.getElementById('priorityChart');
    if (priorityCanvas) {
        priorityChart = new Chart(priorityCanvas, {
            type: 'bar',
            data: {
                labels: Object.keys(priorityData),
                datasets: [{
                    label: 'Complaints', data: Object.values(priorityData),
                    backgroundColor: ['#43e97b', '#4facfe', '#fda085', '#fa709a'],
                    borderRadius: 8, barThickness: 24
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: { x: { beginAtZero: true } }
            }
        });
    }
}

function renderDashboardLibraryCharts(library) {
    const statusData = {
        'Borrowed': library.filter(r => getDisplayStatus(r) === 'Borrowed').length,
        'Returned': library.filter(r => getDisplayStatus(r) === 'Returned' || getDisplayStatus(r) === 'Replaced').length,
        'Overdue': library.filter(r => getDisplayStatus(r) === 'Overdue').length,
        'Lost/Damaged': library.filter(r => getDisplayStatus(r) === 'Lost' || getDisplayStatus(r) === 'Damaged').length
    };

    if (dashboardLibStatusChart) dashboardLibStatusChart.destroy();
    const statusCanvas = document.getElementById('dashboardLibStatusChart');
    if (statusCanvas) {
        dashboardLibStatusChart = new Chart(statusCanvas, {
            type: 'doughnut',
            data: {
                labels: Object.keys(statusData),
                datasets: [{
                    data: Object.values(statusData),
                    backgroundColor: ['#4facfe', '#43e97b', '#fa709a', '#e74c3c'],
                    borderWidth: 3, borderColor: '#ffffff', hoverOffset: 8
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '65%',
                plugins: { legend: { position: 'bottom' } }
            }
        });
    }

    const categories = {};
    library.forEach(r => { categories[r.bookCategory] = (categories[r.bookCategory] || 0) + 1; });

    if (dashboardLibCategoryChart) dashboardLibCategoryChart.destroy();
    const categoryCanvas = document.getElementById('dashboardLibCategoryChart');
    if (categoryCanvas) {
        dashboardLibCategoryChart = new Chart(categoryCanvas, {
            type: 'bar',
            data: {
                labels: Object.keys(categories),
                datasets: [{
                    label: 'Book Requests', data: Object.values(categories),
                    backgroundColor: 'rgba(17, 153, 142, 0.85)',
                    borderRadius: 8, barThickness: 28
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
            }
        });
    }
}

// ============ RENDER COMPLAINTS TABLE ============
function renderTable(complaints, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (complaints.length === 0) {
        container.innerHTML = `<div class="no-data"><i class="fas fa-inbox"></i><h3>No Complaints Found</h3></div>`;
        return;
    }

    let html = `<div class="overflow-x"><table class="admin-table"><thead><tr>
        <th>Ticket ID</th><th>Subject</th><th>Employee</th><th>Email</th>
        <th>Category</th><th>Priority</th><th>Status</th><th>Date</th><th>Actions</th>
    </tr></thead><tbody>`;

    complaints.forEach(c => {
        const statusClass = c.status.replace(/\s+/g, '-');
        html += `<tr>
            <td><strong style="color:var(--primary);">${c.ticketId}</strong></td>
            <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${c.subject}</td>
            <td>${c.empName}</td>
            <td style="font-size:11px;">${c.empEmail}</td>
            <td>${c.category}</td>
            <td><span class="priority-badge ${c.priority}">${c.priority}</span></td>
            <td><span class="status-badge status-${statusClass}">${c.status}</span></td>
            <td><small>${timeAgo(c.createdAt)}</small></td>
            <td><button class="view-btn" onclick="viewComplaint('${c.ticketId}')"><i class="fas fa-eye"></i> View</button></td>
        </tr>`;
    });

    html += `</tbody></table></div>`;
    container.innerHTML = html;
}

function renderRecentComplaints(complaints) { renderTable(complaints, 'recentComplaints'); }
function renderAllComplaints() { renderTable(getFilteredComplaints(), 'allComplaintsTable'); }
function renderStatusComplaints(status, containerId) {
    renderTable(getComplaints().filter(c => c.status === status), containerId);
}

// ============ LIBRARY TABLE RENDERING ============
function renderLibraryTable(library, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (library.length === 0) {
        container.innerHTML = `<div class="no-data"><i class="fas fa-book"></i><h3>No Library Records Found</h3></div>`;
        return;
    }

    let html = `<div class="overflow-x"><table class="admin-table"><thead><tr>
        <th>Ticket ID</th><th>Book Name</th><th>Author</th><th>Employee</th>
        <th>Category</th><th>Borrowed</th><th>Return By</th><th>Status</th><th>Actions</th>
    </tr></thead><tbody>`;

    library.forEach(r => {
        const displayStatus = getDisplayStatus(r);
        const statusColors = {
            'Borrowed': '#4facfe',
            'Returned': '#43e97b',
            'Returned': '#524FF4',
            'Overdue': '#fa709a',
            'Lost': '#e74c3c',
            'Damaged': '#e67e22',
            'Replaced': '#9b59b6'
        };
        const color = statusColors[displayStatus] || '#7f8c8d';

        html += `<tr>
            <td><strong style="color:#524FF4;">${r.ticketId}</strong></td>
            <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;">${r.bookName}</td>
            <td style="font-size:12px;">${r.bookAuthor || 'N/A'}</td>
            <td>${r.empName}</td>
            <td>${r.bookCategory}</td>
            <td><small>${formatDateShort(r.createdAt)}</small></td>
            <td><small>${formatDateShort(r.returnDate)}</small></td>
            <td><span style="background:${color};color:white;padding:4px 12px;border-radius:6px;font-size:12px;font-weight:bold;">${displayStatus}</span></td>
            <td><button class="view-btn" onclick="viewLibraryRequest('${r.ticketId}')" style="background:#524FF4;"><i class="fas fa-eye"></i> View</button></td>
        </tr>`;
    });

    html += `</tbody></table></div>`;
    container.innerHTML = html;
}

function renderRecentLibrary(library) { renderLibraryTable(library, 'recentLibrary'); }
function renderAllLibrary() { renderLibraryTable(getFilteredLibrary(), 'allLibraryTable'); }
function renderLibraryByStatus(status, containerId) {
    const library = getLibraryRequests().filter(r => getDisplayStatus(r) === status);
    renderLibraryTable(library, containerId);
}

function renderLostBooks() {
    const library = getLibraryRequests().filter(r => 
        r.status === 'Lost' || r.status === 'Damaged' || r.status === 'Replaced'
    );
    renderLibraryTable(library, 'lostTable');
}

// ============ FILTERS ============
function getFilteredComplaints() {
    let complaints = getComplaints();
    const status = document.getElementById('filterStatus')?.value;
    const category = document.getElementById('filterCategory')?.value;
    const priority = document.getElementById('filterPriority')?.value;
    if (status) complaints = complaints.filter(c => c.status === status);
    if (category) complaints = complaints.filter(c => c.category === category);
    if (priority) complaints = complaints.filter(c => c.priority === priority);
    return complaints;
}

function filterComplaints() { renderAllComplaints(); }

function clearFilters() {
    const s = document.getElementById('filterStatus');
    const c = document.getElementById('filterCategory');
    const p = document.getElementById('filterPriority');
    if (s) s.value = '';
    if (c) c.value = '';
    if (p) p.value = '';
    renderAllComplaints();
}

function getFilteredLibrary() {
    let library = getLibraryRequests();
    const status = document.getElementById('filterLibStatus')?.value;
    const category = document.getElementById('filterLibCategory')?.value;
    if (status) library = library.filter(r => getDisplayStatus(r) === status);
    if (category) library = library.filter(r => r.bookCategory === category);
    return library;
}

function filterLibrary() { renderAllLibrary(); }

function clearLibraryFilters() {
    const s = document.getElementById('filterLibStatus');
    const c = document.getElementById('filterLibCategory');
    if (s) s.value = '';
    if (c) c.value = '';
    renderAllLibrary();
}

// ============ GLOBAL SEARCH ============
function globalSearchComplaints() {
    const query = document.getElementById('globalSearch').value.toLowerCase().trim();
    if (!query) { loadDashboard(); return; }

    const complaints = getComplaints().filter(c =>
        c.ticketId.toLowerCase().includes(query) ||
        c.subject.toLowerCase().includes(query) ||
        c.empName.toLowerCase().includes(query) ||
        c.empEmail.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query)
    );

    showAdminSection('all-complaints');
    renderTable(complaints, 'allComplaintsTable');
}

// ============ VIEW COMPLAINT DETAIL ============
function viewComplaint(ticketId) {
    const c = getComplaintById(ticketId);
    if (!c) return;

    const statusClass = c.status.replace(/\s+/g, '-');
    const modal = document.getElementById('complaintDetailModal');
    const content = document.getElementById('complaintDetailContent');

    content.innerHTML = `
        <div class="detail-header">
            <div>
                <h2 style="margin-bottom:5px;"><i class="fas fa-ticket-alt" style="color:var(--primary);"></i> ${c.ticketId}</h2>
                <h3>${c.subject}</h3>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <span class="status-badge status-${statusClass}" style="font-size:13px;padding:5px 15px;">${c.status}</span>
                <span class="priority-badge ${c.priority}" style="font-size:12px;padding:4px 12px;">${c.priority}</span>
            </div>
        </div>

        <div class="detail-grid">
            <div class="detail-item"><label>Employee Name</label><p>${c.empName}</p></div>
            <div class="detail-item"><label>Email</label><p>${c.empEmail}</p></div>
            <div class="detail-item"><label>Location</label><p>${c.empLocation}</p></div>
            <div class="detail-item"><label>Category</label><p>${c.category}</p></div>
            <div class="detail-item"><label>Priority</label><p>${c.priority}</p></div>
            <div class="detail-item"><label>Created On</label><p>${formatDate(c.createdAt)}</p></div>
            <div class="detail-item"><label>Last Updated</label><p>${formatDate(c.updatedAt)}</p></div>
            <div class="detail-item"><label>Assigned To</label><p>${c.assignedTo || 'Not assigned'}</p></div>
        </div>

        <div class="detail-description">
            <label>Description</label>
            <p>${c.description}</p>
        </div>

        ${c.adminNotes ? `<div style="padding:14px;background:#f0f7ff;border-radius:8px;margin-bottom:20px;border-left:4px solid var(--primary);">
            <strong><i class="fas fa-comment-dots"></i> Admin Notes:</strong>
            <p style="margin-top:6px;">${c.adminNotes}</p>
        </div>` : ''}

        ${Array.isArray(c.photos) && c.photos.length > 0 ? `<div style="margin-bottom:20px;">
            <label style="font-size:11px;text-transform:uppercase;color:var(--text-light);font-weight:700;display:block;margin-bottom:10px;">
                <i class="fas fa-images"></i> Photos (${c.photos.length})
            </label>
            <div class="photos-grid">
                ${c.photos.map((photo, i) => `<div class="photo-item" onclick="openImageModal('${photo}')">
                    <img src="${photo}" alt="Photo ${i+1}" loading="lazy">
                    <div class="photo-overlay"><i class="fas fa-search-plus"></i></div>
                </div>`).join('')}
            </div>
        </div>` : ''}

        <h4 style="margin-bottom:12px;color:var(--secondary);"><i class="fas fa-history"></i> Status History</h4>
        ${renderAdminTimeline(c.history || [])}

        ${window.currentAdminRole !== 'view' ? `
        <div class="admin-actions">
            <h4><i class="fas fa-cog"></i> Admin Actions</h4>
            <div class="form-group">
                <label>Update Status</label>
                <select id="updateStatus_${c.ticketId}">
                    <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''}>⏳ Pending</option>
                    <option value="In Progress" ${c.status === 'In Progress' ? 'selected' : ''}>🔄 In Progress</option>
                    <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>✅ Resolved</option>
                    <option value="Closed" ${c.status === 'Closed' ? 'selected' : ''}>🔒 Closed</option>
                    <option value="Rejected" ${c.status === 'Rejected' ? 'selected' : ''}>❌ Rejected</option>
                </select>
            </div>
            <div class="form-group">
                <label>Assign To</label>
                <input type="text" id="assignTo_${c.ticketId}" value="${c.assignedTo || ''}" placeholder="e.g., Maintenance Team">
            </div>
            <div class="form-group">
                <label>Admin Notes / Response</label>
                <textarea id="adminNotes_${c.ticketId}" rows="3" placeholder="Add notes...">${c.adminNotes || ''}</textarea>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:5px;">
                <button class="btn btn-primary" onclick="updateComplaintAction('${c.ticketId}')"><i class="fas fa-save"></i> Update</button>
                <button class="btn btn-danger" onclick="deleteComplaint('${c.ticketId}')"><i class="fas fa-trash"></i> Delete</button>
            </div>
        </div>
        ` : `
        <div class="admin-actions" style="opacity:0.8; background:#f8f9fa; border-left:4px solid #95a5a6; padding:15px; border-radius:8px;">
            <h4 style="color:#7f8c8d; margin-bottom:5px;"><i class="fas fa-info-circle"></i> View-Only Access</h4>
            <p style="margin:0; font-size:13px; color:#666;">You have view-only access. Modifying complaint details or status is restricted.</p>
        </div>
        `}`;

    modal.style.display = 'flex';
}

// ============ VIEW LIBRARY REQUEST DETAIL ============
function viewLibraryRequest(ticketId) {
    const r = getLibraryById(ticketId);
    if (!r) return;

    const displayStatus = getDisplayStatus(r);
    const statusColors = {
        'Borrowed': '#4facfe',
        'Returned': '#524FF4',
        'Overdue': '#fa709a',
        'Lost': '#e74c3c',
        'Damaged': '#e67e22',
        'Replaced': '#9b59b6'
    };
    const color = statusColors[displayStatus] || '#7f8c8d';

    const modal = document.getElementById('libraryDetailModal');
    const content = document.getElementById('libraryDetailContent');

    const isActive = r.status === 'Borrowed';
    const isReturned = r.status === 'Returned';
    const isLost = r.status === 'Lost';
    const isDamaged = r.status === 'Damaged';
    const isReplaced = r.status === 'Replaced';

    content.innerHTML = `
        <div class="detail-header">
            <div>
                <h2 style="margin-bottom:5px;"><i class="fas fa-book" style="color:#524FF4;"></i> ${r.ticketId}</h2>
                <h3>${r.bookName}</h3>
                ${r.bookAuthor ? `<p style="color:#7f8c8d;font-size:14px;margin-top:5px;"><i class="fas fa-user-edit"></i> by ${r.bookAuthor}</p>` : ''}
            </div>
            <div>
                <span style="background:${color};color:white;padding:8px 18px;border-radius:8px;font-size:13px;font-weight:bold;">${displayStatus}</span>
            </div>
        </div>

        ${isLost ? `
            <div style="background:linear-gradient(135deg,#e74c3c,#c0392b);color:white;padding:18px;border-radius:10px;margin-bottom:20px;">
                <h4 style="color:white;margin:0 0 8px 0;"><i class="fas fa-exclamation-triangle"></i> Book Status: LOST</h4>
                <p style="margin:0;font-size:13px;opacity:0.95;">This book is currently marked as lost. Take action below to update status.</p>
            </div>
        ` : ''}

        ${isDamaged ? `
            <div style="background:linear-gradient(135deg,#e67e22,#d35400);color:white;padding:18px;border-radius:10px;margin-bottom:20px;">
                <h4 style="color:white;margin:0 0 8px 0;"><i class="fas fa-exclamation-circle"></i> Book Status: DAMAGED</h4>
                <p style="margin:0;font-size:13px;opacity:0.95;">This book has been reported as damaged.</p>
            </div>
        ` : ''}

        ${isReplaced ? `
            <div style="background:linear-gradient(135deg,#9b59b6,#8e44ad);color:white;padding:18px;border-radius:10px;margin-bottom:20px;">
                <h4 style="color:white;margin:0 0 8px 0;"><i class="fas fa-check-circle"></i> Book Status: REPLACED</h4>
                <p style="margin:0;font-size:13px;opacity:0.95;">Employee has replaced this book. Case closed.</p>
            </div>
        ` : ''}

        <div class="detail-grid">
            <div class="detail-item"><label>Employee Name</label><p>${r.empName}</p></div>
            <div class="detail-item"><label>Email</label><p>${r.empEmail}</p></div>
            <div class="detail-item"><label>Book Category</label><p>${r.bookCategory}</p></div>
            <div class="detail-item"><label>Purpose</label><p>${r.bookPurpose}</p></div>
            <div class="detail-item"><label>Borrowed On</label><p>${formatDate(r.createdAt)}</p></div>
            <div class="detail-item"><label>Expected Return</label><p>${formatDateShort(r.returnDate)}</p></div>
            ${r.returnedDate ? `<div class="detail-item"><label>Actually Returned On</label><p>${formatDate(r.returnedDate)}</p></div>` : ''}
        </div>

        ${r.notes ? `<div style="padding:14px;background:#fff8e1;border-radius:8px;margin-bottom:20px;border-left:4px solid #ffa726;">
            <strong><i class="fas fa-sticky-note"></i> Employee Notes:</strong>
            <p style="margin-top:6px;">${r.notes}</p>
        </div>` : ''}

        ${r.adminNotes ? `<div style="padding:14px;background:#f0f7ff;border-radius:8px;margin-bottom:20px;border-left:4px solid #524FF4;">
            <strong><i class="fas fa-comment-dots"></i> Admin Notes:</strong>
            <p style="margin-top:6px;">${r.adminNotes}</p>
        </div>` : ''}

        <h4 style="margin-bottom:12px;color:var(--secondary);"><i class="fas fa-history"></i> Status History</h4>
        ${renderAdminTimeline(r.history || [])}

        ${window.currentAdminRole !== 'view' ? `
        <div class="admin-actions">
            <h4><i class="fas fa-cog"></i> Admin Actions</h4>
            
            ${isActive ? `
                <div style="background:#e8f5e9;padding:15px;border-radius:8px;margin-bottom:15px;">
                    <strong>📚 This book is currently borrowed.</strong>
                    <p style="margin-top:8px;font-size:13px;color:#555;">Choose appropriate action below.</p>
                </div>
            ` : ''}
            
            <div class="form-group">
                <label><i class="fas fa-exchange-alt"></i> Change Status</label>
                <select id="libStatusUpdate_${r.ticketId}" style="padding:10px;border-radius:6px;border:1px solid #ddd;width:100%;">
                    <option value="">-- Select Action --</option>
                    ${r.status !== 'Borrowed' ? `<option value="Borrowed">📖 Mark as Borrowed</option>` : ''}
                    ${r.status !== 'Returned' ? `<option value="Returned">✅ Mark as Returned</option>` : ''}
                    ${r.status !== 'Lost' ? `<option value="Lost">🚨 Mark as Lost</option>` : ''}
                    ${r.status !== 'Damaged' ? `<option value="Damaged">💔 Mark as Damaged</option>` : ''}
                    ${(isLost || isDamaged) ? `<option value="Replaced">🔄 Mark as Replaced</option>` : ''}
                </select>
            </div>

            <div class="form-group">
                <label><i class="fas fa-comment"></i> Admin Notes / Recovery Details</label>
                <textarea id="libAdminNotes_${r.ticketId}" rows="4" placeholder="Add recovery notes, penalty info, contact details etc..." style="padding:10px;border-radius:6px;border:1px solid #ddd;width:100%;">${r.adminNotes || ''}</textarea>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:5px;">
                <button class="btn btn-primary" onclick="updateLibraryStatus('${r.ticketId}')" style="background:linear-gradient(135deg,#524FF4,#667eea);">
                    <i class="fas fa-save"></i> Update Status & Notes
                </button>
                
                ${isActive ? `
                    <button class="btn btn-primary" onclick="markBookReturned('${r.ticketId}')" style="background:linear-gradient(135deg,#524FF4,#667eea);">
                        <i class="fas fa-undo"></i> Quick Return
                    </button>
                    <button class="btn btn-danger" onclick="markBookLost('${r.ticketId}')" style="background:linear-gradient(135deg,#e74c3c,#c0392b);">
                        <i class="fas fa-exclamation-triangle"></i> Mark as Lost
                    </button>
                    <button class="btn btn-danger" onclick="markBookDamaged('${r.ticketId}')" style="background:linear-gradient(135deg,#e67e22,#d35400);">
                        <i class="fas fa-heart-broken"></i> Mark as Damaged
                    </button>
                ` : ''}

                ${(isLost || isDamaged) ? `
                    <button class="btn btn-primary" onclick="markBookReplaced('${r.ticketId}')" style="background:linear-gradient(135deg,#9b59b6,#8e44ad);">
                        <i class="fas fa-check-circle"></i> Mark as Replaced
                    </button>
                ` : ''}

                <button class="btn btn-danger" onclick="deleteLibraryRequest('${r.ticketId}')">
                    <i class="fas fa-trash"></i> Delete Record
                </button>
            </div>
        </div>
        ` : `
        <div class="admin-actions" style="opacity:0.8; background:#f8f9fa; border-left:4px solid #95a5a6; padding:15px; border-radius:8px;">
            <h4 style="color:#7f8c8d; margin-bottom:5px;"><i class="fas fa-info-circle"></i> View-Only Access</h4>
            <p style="margin:0; font-size:13px; color:#666;">You have view-only access. Modifying statuses, issuing, or returning books is restricted.</p>
        </div>
        `}`;

    modal.style.display = 'flex';
}

function closeLibraryDetailModal() {
    document.getElementById('libraryDetailModal').style.display = 'none';
}

// ============ LIBRARY ACTIONS ============
async function updateLibraryStatus(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    const newStatus = document.getElementById(`libStatusUpdate_${ticketId}`)?.value;
    const notes = document.getElementById(`libAdminNotes_${ticketId}`)?.value.trim() || '';

    if (!newStatus) {
        alert('⚠️ Please select a status to update');
        return;
    }

    const request = getLibraryById(ticketId);
    if (!request) return;

    const now = new Date().toISOString();
    const history = request.history || [];

    history.push({
        status: newStatus,
        date: now,
        note: notes || `Status changed to ${newStatus} by admin`
    });

    const updates = {
        status: newStatus,
        adminNotes: notes,
        updatedAt: now,
        history: history
    };

    if (newStatus === 'Returned' || newStatus === 'Replaced') {
        updates.returnedDate = now;
    }

    // Update book availability in Firebase based on the new status
    const book = LIBRARY_BOOKS.find(b => b.name.toLowerCase().trim() === request.bookName.toLowerCase().trim());
    if (book && typeof updateBookAvailability === 'function') {
        const isAvailable = (newStatus === 'Returned' || newStatus === 'Replaced') ? 1 : 0;
        await updateBookAvailability(book.id, isAvailable);
    }

    await updateLibraryRequest(ticketId, updates);
    closeLibraryDetailModal();
    loadDashboard();
    alert(`✅ Book "${request.bookName}" status updated to "${newStatus}"!`);

    // ✅ Send employee notification
    sendEmployeeLibraryNotification(request, newStatus, notes);
}

async function markBookReturned(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    if (!confirm('Mark this book as Returned?')) return;

    const request = getLibraryById(ticketId);
    if (!request) return;

    const notes = document.getElementById(`libAdminNotes_${ticketId}`)?.value.trim() || '';
    const now = new Date().toISOString();
    const history = request.history || [];

    history.push({
        status: 'Returned',
        date: now,
        note: notes || 'Book returned by ' + request.empName
    });

    // Update book availability in Firebase to 1 (Available)
    const book = LIBRARY_BOOKS.find(b => b.name.toLowerCase().trim() === request.bookName.toLowerCase().trim());
    if (book && typeof updateBookAvailability === 'function') {
        await updateBookAvailability(book.id, 1);
    }

    await updateLibraryRequest(ticketId, {
        status: 'Returned',
        returnedDate: now,
        adminNotes: notes,
        updatedAt: now,
        history: history
    });

    closeLibraryDetailModal();
    loadDashboard();
    alert(`✅ Book "${request.bookName}" marked as Returned!`);

    // ✅ Send employee notification
    sendEmployeeLibraryNotification(request, 'Returned', notes);
}

async function markBookLost(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    const request = getLibraryById(ticketId);
    if (!request) return;

    const reason = prompt(
        `⚠️ Mark "${request.bookName}" as LOST?\n\nEmployee: ${request.empName}\n\nEnter reason / notes:`,
        ''
    );
    if (reason === null) return;

    const notes = document.getElementById(`libAdminNotes_${ticketId}`)?.value.trim() || reason;
    const now = new Date().toISOString();
    const history = request.history || [];

    history.push({
        status: 'Lost',
        date: now,
        note: reason || 'Book marked as lost by admin'
    });

    // Update book availability in Firebase to 0 (Unavailable)
    const book = LIBRARY_BOOKS.find(b => b.name.toLowerCase().trim() === request.bookName.toLowerCase().trim());
    if (book && typeof updateBookAvailability === 'function') {
        await updateBookAvailability(book.id, 0);
    }

    await updateLibraryRequest(ticketId, {
        status: 'Lost',
        adminNotes: notes,
        updatedAt: now,
        history: history
    });

    closeLibraryDetailModal();
    loadDashboard();
    alert(`🚨 Book "${request.bookName}" marked as LOST!\n\nEmployee will be notified in their dashboard.`);

    // ✅ Send employee notification
    sendEmployeeLibraryNotification(request, 'Lost', notes);
}

async function markBookDamaged(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    const request = getLibraryById(ticketId);
    if (!request) return;

    const reason = prompt(
        `💔 Mark "${request.bookName}" as DAMAGED?\n\nEmployee: ${request.empName}\n\nEnter damage details:`,
        ''
    );
    if (reason === null) return;

    const notes = document.getElementById(`libAdminNotes_${ticketId}`)?.value.trim() || reason;
    const now = new Date().toISOString();
    const history = request.history || [];

    history.push({
        status: 'Damaged',
        date: now,
        note: reason || 'Book marked as damaged by admin'
    });

    // Update book availability in Firebase to 0 (Unavailable)
    const book = LIBRARY_BOOKS.find(b => b.name.toLowerCase().trim() === request.bookName.toLowerCase().trim());
    if (book && typeof updateBookAvailability === 'function') {
        await updateBookAvailability(book.id, 0);
    }

    await updateLibraryRequest(ticketId, {
        status: 'Damaged',
        adminNotes: notes,
        updatedAt: now,
        history: history
    });

    closeLibraryDetailModal();
    loadDashboard();
    alert(`💔 Book "${request.bookName}" marked as DAMAGED!\n\nEmployee will be notified.`);

    // ✅ Send employee notification
    sendEmployeeLibraryNotification(request, 'Damaged', notes);
}

async function markBookReplaced(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    const request = getLibraryById(ticketId);
    if (!request) return;

    if (!confirm(`🔄 Mark "${request.bookName}" as REPLACED?\n\nThis means employee has replaced the lost/damaged book. Case will be closed.`)) {
        return;
    }

    const notes = document.getElementById(`libAdminNotes_${ticketId}`)?.value.trim() || 
                  'Book replaced by employee. Case closed.';
    const now = new Date().toISOString();
    const history = request.history || [];

    history.push({
        status: 'Replaced',
        date: now,
        note: notes
    });

    // Update book availability in Firebase to 1 (Available)
    const book = LIBRARY_BOOKS.find(b => b.name.toLowerCase().trim() === request.bookName.toLowerCase().trim());
    if (book && typeof updateBookAvailability === 'function') {
        await updateBookAvailability(book.id, 1);
    }

    await updateLibraryRequest(ticketId, {
        status: 'Replaced',
        returnedDate: now,
        adminNotes: notes,
        updatedAt: now,
        history: history
    });

    closeLibraryDetailModal();
    loadDashboard();
    alert(`✅ Book "${request.bookName}" marked as REPLACED!\n\nCase closed successfully.`);

    // ✅ Send employee notification
    sendEmployeeLibraryNotification(request, 'Replaced', notes);
}

async function deleteLibraryRequest(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    const request = getLibraryById(ticketId);
    if (!request) return;

    if (!confirm(`⚠️ Delete library request ${ticketId}? Cannot be undone.`)) return;

    // If deleted request was active ('Borrowed'), make book available again
    if (request.status === 'Borrowed') {
        const book = LIBRARY_BOOKS.find(b => b.name.toLowerCase().trim() === request.bookName.toLowerCase().trim());
        if (book && typeof updateBookAvailability === 'function') {
            await updateBookAvailability(book.id, 1);
        }
    }

    await deleteLibraryFromDB(ticketId);
    closeLibraryDetailModal();
    loadDashboard();
    alert(`🗑️ Library request deleted.`);
}

// ============ TIMELINE ============
function renderAdminTimeline(history) {
    if (!history || history.length === 0) return '<p style="color:var(--text-light);">No history available</p>';
    let html = '<div class="timeline">';
    history.forEach((item, i) => {
        const isLast = i === history.length - 1;
        html += `<div class="timeline-item ${isLast ? 'active' : ''}">
            <div class="timeline-status">${item.status}</div>
            <div class="timeline-date">${formatDate(item.date)}</div>
            ${item.note ? `<div class="timeline-note">${item.note}</div>` : ''}
        </div>`;
    });
    html += '</div>';
    return html;
}

function closeDetailModal() {
    document.getElementById('complaintDetailModal').style.display = 'none';
}

// ============ EMPLOYEE EMAIL NOTIFICATIONS ============
async function sendEmployeeComplaintNotification(complaint, newStatus, adminNotes) {
    if (!complaint || !complaint.empEmail) return;
    try {
        const scriptUrl = window.GOOGLE_SCRIPT_URL || 'https://script.google.com/macros/s/AKfycbzlR5uegiBlgMrCkGF0xVXzVAAHCQ0NlEHPT0figr006l4hdF9LecPzVaV8oVkYl-eG/exec';
        const payload = {
            type: 'complaint_update',
            recipient: complaint.empEmail.trim(),
            ticketId: complaint.ticketId,
            empName: complaint.empName || 'Employee',
            subject: complaint.subject,
            newStatus: newStatus,
            adminNotes: adminNotes || 'No notes provided',
            emailSubject: `🔄 Complaint Update - ${complaint.ticketId} (${newStatus})`
        };

        fetch(scriptUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).then(() => {
            console.log(`✅ Employee email notification sent for complaint ${complaint.ticketId} (${newStatus})`);
        }).catch(err => {
            console.error('⚠️ Failed to send employee email notification:', err);
        });
    } catch (error) {
        console.error('❌ Error in sendEmployeeComplaintNotification:', error);
    }
}

async function sendEmployeeLibraryNotification(request, newStatus, adminNotes) {
    if (!request || !request.empEmail) return;
    try {
        const scriptUrl = window.GOOGLE_SCRIPT_URL || 'https://script.google.com/macros/s/AKfycbzlR5uegiBlgMrCkGF0xVXzVAAHCQ0NlEHPT0figr006l4hdF9LecPzVaV8oVkYl-eG/exec';
        const payload = {
            type: 'library_update',
            recipient: request.empEmail.trim(),
            ticketId: request.ticketId,
            empName: request.empName || 'Employee',
            bookName: request.bookName,
            newStatus: newStatus,
            adminNotes: adminNotes || 'No notes provided',
            emailSubject: `📚 Library Request Update - ${request.ticketId} (${newStatus})`
        };

        fetch(scriptUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).then(() => {
            console.log(`✅ Employee email notification sent for library request ${request.ticketId} (${newStatus})`);
        }).catch(err => {
            console.error('⚠️ Failed to send employee email notification:', err);
        });
    } catch (error) {
        console.error('❌ Error in sendEmployeeLibraryNotification:', error);
    }
}

// ============ UPDATE COMPLAINT ============
async function updateComplaintAction(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    const newStatus = document.getElementById(`updateStatus_${ticketId}`).value;
    const assignTo = document.getElementById(`assignTo_${ticketId}`).value.trim();
    const notes = document.getElementById(`adminNotes_${ticketId}`).value.trim();

    const complaint = getComplaintById(ticketId);
    if (!complaint) return;

    // ✅ Capture old status BEFORE updateComplaint mutates the cached object
    const oldStatus = complaint.status;
    const statusChanged = newStatus !== oldStatus;

    const now = new Date().toISOString();
    const history = complaint.history || [];

    if (statusChanged) {
        history.push({ status: newStatus, date: now, note: notes || `Status updated to ${newStatus}` });
    }

    await updateComplaint(ticketId, {
        status: newStatus, assignedTo: assignTo, adminNotes: notes,
        updatedAt: now, history: history
    });

    closeDetailModal();
    loadDashboard();
    alert(`✅ Complaint ${ticketId} updated!`);

    // ✅ Send email notification to employee if status changed
    if (statusChanged) {
        sendEmployeeComplaintNotification(complaint, newStatus, notes);
    }
}

async function deleteComplaint(ticketId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    if (!confirm(`⚠️ Delete complaint ${ticketId}? Cannot be undone.`)) return;
    await deleteComplaintFromDB(ticketId);
    closeDetailModal();
    loadDashboard();
    alert(`🗑️ Complaint deleted.`);
}

// ============ EXPORT CSV ============
function exportCSV() {
    const complaints = getFilteredComplaints();
    if (complaints.length === 0) { alert('No data to export'); return; }

    const headers = ['Ticket ID', 'Subject', 'Employee', 'Email', 'Location', 'Category', 'Priority', 'Status', 'Created', 'Assigned To', 'Notes'];
    const rows = complaints.map(c => [c.ticketId, c.subject, c.empName, c.empEmail, c.empLocation, c.category, c.priority, c.status, formatDate(c.createdAt), c.assignedTo || '', c.adminNotes || '']);

    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
        csv += row.map(val => `"${String(val || '').replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Complaints_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
}

function exportLibraryCSV() {
    const library = getFilteredLibrary();
    if (library.length === 0) { alert('No data to export'); return; }

    const headers = ['Ticket ID', 'Book Name', 'Author', 'Category', 'Purpose', 'Employee', 'Email', 'Borrowed Date', 'Return Date', 'Status', 'Returned Date', 'Notes', 'Admin Notes'];
    const rows = library.map(r => [
        r.ticketId, r.bookName, r.bookAuthor || '', r.bookCategory, r.bookPurpose,
        r.empName, r.empEmail,
        formatDate(r.createdAt), formatDateShort(r.returnDate),
        getDisplayStatus(r), r.returnedDate ? formatDate(r.returnedDate) : '',
        r.notes || '', r.adminNotes || ''
    ]);

    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
        csv += row.map(val => `"${String(val || '').replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Library_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
}

// ============================================================
// ============ REPORTS - COMPLETE SYSTEM ============
// ============================================================
let reportCategoryChart, reportTrendChart, reportPriorityChart;
let libCategoryChart, libStatusChart;

function renderReports() {
    console.log('📊 Rendering Reports...');
    const timeEl = document.getElementById('reportGeneratedTime');
    if (timeEl) timeEl.textContent = new Date().toLocaleString('en-IN');
    applyReportFilters();
}

function applyReportFilters() {
    const complaints = getFilteredReportComplaints();
    const library = getFilteredReportLibrary();
    console.log(`📊 Filtered: ${complaints.length} complaints, ${library.length} library records`);
    const totalEl = document.getElementById('reportTotalRecords');
    if (totalEl) totalEl.textContent = complaints.length + library.length;
    updateFilterSummary();
    renderKPICards(complaints, library);
    renderReportCharts(complaints);
    renderResolutionTimeAnalysis(complaints);
    renderTopIssues(complaints);
    renderTopLocations(complaints);
    renderLibraryAnalytics(library);
}

function getFilteredReportComplaints() {
    let complaints = getComplaints() || [];
    const dateFrom = document.getElementById('reportDateFrom')?.value;
    const dateTo = document.getElementById('reportDateTo')?.value;
    const category = document.getElementById('reportCategory')?.value;
    const priority = document.getElementById('reportPriority')?.value;
    
    if (dateFrom) {
        const fromDate = new Date(dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        complaints = complaints.filter(c => new Date(c.createdAt) >= fromDate);
    }
    if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        complaints = complaints.filter(c => new Date(c.createdAt) <= toDate);
    }
    if (category) complaints = complaints.filter(c => c.category === category);
    if (priority) complaints = complaints.filter(c => c.priority === priority);
    return complaints;
}

function getFilteredReportLibrary() {
    let library = (typeof getLibraryRequests === 'function') ? getLibraryRequests() : [];
    const dateFrom = document.getElementById('reportDateFrom')?.value;
    const dateTo = document.getElementById('reportDateTo')?.value;
    
    if (dateFrom) {
        const fromDate = new Date(dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        library = library.filter(r => new Date(r.createdAt) >= fromDate);
    }
    if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        library = library.filter(r => new Date(r.createdAt) <= toDate);
    }
    return library;
}

function updateFilterSummary() {
    const summary = document.getElementById('filterSummary');
    if (!summary) return;
    const dateFrom = document.getElementById('reportDateFrom')?.value;
    const dateTo = document.getElementById('reportDateTo')?.value;
    const category = document.getElementById('reportCategory')?.value;
    const priority = document.getElementById('reportPriority')?.value;
    
    const filters = [];
    if (dateFrom) filters.push(`📅 From: <strong>${dateFrom}</strong>`);
    if (dateTo) filters.push(`📅 To: <strong>${dateTo}</strong>`);
    if (category) filters.push(`🏷️ Category: <strong>${category}</strong>`);
    if (priority) filters.push(`⚠️ Priority: <strong>${priority}</strong>`);
    
    if (filters.length > 0) {
        summary.style.display = 'block';
        summary.innerHTML = '<i class="fas fa-filter"></i> <strong>Active Filters:</strong> ' + filters.join(' | ');
    } else {
        summary.style.display = 'none';
    }
}

function clearReportFilters() {
    const fields = ['reportDateFrom', 'reportDateTo', 'reportCategory', 'reportPriority'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    applyReportFilters();
}

function refreshReports() {
    const btn = event?.target?.closest('button');
    if (btn) {
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        btn.disabled = true;
        setTimeout(() => {
            renderReports();
            btn.innerHTML = originalHTML;
            btn.disabled = false;
        }, 500);
    } else {
        renderReports();
    }
}

function renderKPICards(complaints, library) {
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;
    const active = complaints.filter(c => c.status === 'Pending' || c.status === 'In Progress').length;
    const critical = complaints.filter(c => c.priority === 'Critical').length;
    
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    setElementText('kpiResolutionRate', resolutionRate + '%');
    
    const trendEl = document.getElementById('kpiResolutionTrend');
    if (trendEl) {
        if (resolutionRate >= 75) trendEl.innerHTML = '⬆ Good';
        else if (resolutionRate >= 50) trendEl.innerHTML = '→ OK';
        else trendEl.innerHTML = '⬇ Low';
    }
    
    let totalHours = 0;
    let resolvedCount = 0;
    complaints.forEach(c => {
        if (c.status === 'Resolved' || c.status === 'Closed') {
            const hours = (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
            if (hours > 0) {
                totalHours += hours;
                resolvedCount++;
            }
        }
    });
    const avgHours = resolvedCount > 0 ? (totalHours / resolvedCount).toFixed(1) : 0;
    setElementText('kpiAvgTime', avgHours + 'h');
    
    setElementText('kpiActive', active);
    setElementText('kpiCritical', critical);
    
    const now = new Date();
    const libActive = library.filter(r => {
        if (r.status === 'Borrowed') {
            return !(r.returnDate && new Date(r.returnDate) < now);
        }
        return false;
    }).length;
    
    const libReturned = library.filter(r => r.status === 'Returned' || r.status === 'Replaced').length;
    const libTotal = library.length;
    const returnRate = libTotal > 0 ? Math.round((libReturned / libTotal) * 100) : 0;
    
    setElementText('kpiLibActive', libActive);
    setElementText('kpiReturnRate', returnRate + '%');
}

function setElementText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function renderReportCharts(complaints) {
    renderCategoryReportChart(complaints);
    renderTrendChart(complaints);
    renderPriorityReportChart(complaints);
}

function renderCategoryReportChart(complaints) {
    const canvas = document.getElementById('reportCategoryChart');
    if (!canvas) return;
    const categories = {};
    complaints.forEach(c => { categories[c.category] = (categories[c.category] || 0) + 1; });
    const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);
    
    if (reportCategoryChart) reportCategoryChart.destroy();
    reportCategoryChart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: sorted.map(([k]) => k),
            datasets: [{
                label: 'Complaints',
                data: sorted.map(([, v]) => v),
                backgroundColor: 'rgba(82, 79, 244, 0.8)',
                borderColor: '#524FF4',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
    });
}



function renderTrendChart(complaints) {
    const canvas = document.getElementById('reportTrendChart');
    if (!canvas) return;
    const monthLabels = [];
    const createdData = [];
    const resolvedData = [];
    
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthKey = date.toLocaleString('en-IN', { month: 'short', year: '2-digit' });
        monthLabels.push(monthKey);
        const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
        const created = complaints.filter(c => {
            const cDate = new Date(c.createdAt);
            return cDate >= monthStart && cDate <= monthEnd;
        }).length;
        const resolved = complaints.filter(c => {
            if (c.status !== 'Resolved' && c.status !== 'Closed') return false;
            const uDate = new Date(c.updatedAt);
            return uDate >= monthStart && uDate <= monthEnd;
        }).length;
        createdData.push(created);
        resolvedData.push(resolved);
    }
    
    if (reportTrendChart) reportTrendChart.destroy();
    reportTrendChart = new Chart(canvas, {
        type: 'line',
        data: {
            labels: monthLabels,
            datasets: [
                { label: 'Created', data: createdData, borderColor: '#524FF4', backgroundColor: 'rgba(82, 79, 244, 0.15)', borderWidth: 3, tension: 0.4, fill: true },
                { label: 'Resolved', data: resolvedData, borderColor: '#524FF4', backgroundColor: 'rgba(82, 79, 244, 0.15)', borderWidth: 3, tension: 0.4, fill: true }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'top' } },
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
    });
}

function renderPriorityReportChart(complaints) {
    const canvas = document.getElementById('reportPriorityChart');
    if (!canvas) return;
    const priorities = {
        'Critical': complaints.filter(c => c.priority === 'Critical').length,
        'High': complaints.filter(c => c.priority === 'High').length,
        'Medium': complaints.filter(c => c.priority === 'Medium').length,
        'Low': complaints.filter(c => c.priority === 'Low').length
    };
    
    if (reportPriorityChart) reportPriorityChart.destroy();
    reportPriorityChart = new Chart(canvas, {
        type: 'polarArea',
        data: {
            labels: Object.keys(priorities),
            datasets: [{
                data: Object.values(priorities),
                backgroundColor: ['rgba(231, 76, 60, 0.8)', 'rgba(250, 112, 154, 0.8)', 'rgba(79, 172, 254, 0.8)', 'rgba(52, 79, 244, 0.8)'],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'right' } }
        }
    });
}

function renderResolutionTimeAnalysis(complaints) {
    const container = document.getElementById('categoryTimeAnalysis');
    if (!container) return;
    const categoryStats = {};
    complaints.forEach(c => {
        if (!categoryStats[c.category]) categoryStats[c.category] = { total: 0, resolved: 0, totalHours: 0 };
        categoryStats[c.category].total++;
        if (c.status === 'Resolved' || c.status === 'Closed') {
            const hours = (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
            if (hours > 0) {
                categoryStats[c.category].resolved++;
                categoryStats[c.category].totalHours += hours;
            }
        }
    });
    const sorted = Object.entries(categoryStats).sort((a, b) => b[1].total - a[1].total);
    
    if (sorted.length === 0) {
        container.innerHTML = '<p style="color:#7f8c8d;text-align:center;padding:30px;">No data available</p>';
        return;
    }
    
    let html = '<div style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;">';
    html += `<thead><tr style="background:#f8f9fa;">
        <th style="padding:12px;text-align:left;border-bottom:2px solid #e0e6ed;">Category</th>
        <th style="padding:12px;text-align:center;border-bottom:2px solid #e0e6ed;">Total</th>
        <th style="padding:12px;text-align:center;border-bottom:2px solid #e0e6ed;">Resolved</th>
        <th style="padding:12px;text-align:center;border-bottom:2px solid #e0e6ed;">Avg Time</th>
        <th style="padding:12px;text-align:left;border-bottom:2px solid #e0e6ed;">Performance</th>
    </tr></thead><tbody>`;
    
    sorted.forEach(([category, stats]) => {
        const avgHours = stats.resolved > 0 ? (stats.totalHours / stats.resolved).toFixed(1) : 0;
        const resolveRate = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;
        const barColor = resolveRate >= 75 ? '#524FF4' : resolveRate >= 50 ? '#fbc02d' : '#e74c3c';
        const performanceText = resolveRate >= 75 ? 'Excellent' : resolveRate >= 50 ? 'Good' : 'Needs Attention';
        html += `<tr style="border-bottom:1px solid #f0f0f0;">
            <td style="padding:12px;font-weight:600;">${category}</td>
            <td style="padding:12px;text-align:center;">${stats.total}</td>
            <td style="padding:12px;text-align:center;color:#524FF4;font-weight:600;">${stats.resolved}</td>
            <td style="padding:12px;text-align:center;"><span style="background:#f0f7ff;padding:4px 10px;border-radius:6px;color:#524FF4;font-weight:600;">${avgHours}h</span></td>
            <td style="padding:12px;">
                <div style="display:flex;align-items:center;gap:10px;">
                    <div style="flex:1;background:#f0f0f0;height:8px;border-radius:4px;overflow:hidden;">
                        <div style="background:${barColor};height:100%;width:${resolveRate}%;transition:width 0.3s;"></div>
                    </div>
                    <span style="font-size:12px;color:${barColor};font-weight:600;min-width:120px;">${resolveRate}% - ${performanceText}</span>
                </div>
            </td>
        </tr>`;
    });
    html += '</tbody></table></div>';
    container.innerHTML = html;
}



function renderTopIssues(complaints) {
    const container = document.getElementById('topIssues');
    if (!container) return;
    const subjects = {};
    complaints.forEach(c => {
        const key = c.subject.toLowerCase().trim();
        subjects[key] = (subjects[key] || 0) + 1;
    });
    const sorted = Object.entries(subjects).sort((a, b) => b[1] - a[1]).slice(0, 5);
    
    if (sorted.length === 0) {
        container.innerHTML = '<p style="color:#7f8c8d;text-align:center;padding:20px;">No issues data</p>';
        return;
    }
    
    let html = '<div style="display:flex;flex-direction:column;gap:10px;">';
    sorted.forEach(([subject, count], i) => {
        const rank = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'][i];
        const maxCount = sorted[0][1];
        const percentage = (count / maxCount) * 100;
        html += `<div style="padding:12px;background:#f8f9fa;border-radius:8px;border-left:4px solid #524FF4;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="text-transform:capitalize;">${rank} ${subject}</strong>
                <span style="background:#524FF4;color:white;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${count} issues</span>
            </div>
            <div style="background:#e0e6ed;height:6px;border-radius:3px;overflow:hidden;">
                <div style="background:linear-gradient(90deg,#524FF4,#667eea);height:100%;width:${percentage}%;"></div>
            </div>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
}

function renderTopLocations(complaints) {
    const container = document.getElementById('topLocations');
    if (!container) return;
    const locations = {};
    complaints.forEach(c => {
        const key = c.empLocation.toLowerCase().trim();
        locations[key] = (locations[key] || 0) + 1;
    });
    const sorted = Object.entries(locations).sort((a, b) => b[1] - a[1]).slice(0, 5);
    
    if (sorted.length === 0) {
        container.innerHTML = '<p style="color:#7f8c8d;text-align:center;padding:20px;">No location data</p>';
        return;
    }
    
    let html = '<div style="display:flex;flex-direction:column;gap:10px;">';
    sorted.forEach(([location, count], i) => {
        const rank = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'][i];
        const maxCount = sorted[0][1];
        const percentage = (count / maxCount) * 100;
        html += `<div style="padding:12px;background:#f8f9fa;border-radius:8px;border-left:4px solid #fa709a;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="text-transform:capitalize;">${rank} ${location}</strong>
                <span style="background:#fa709a;color:white;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">${count} complaints</span>
            </div>
            <div style="background:#e0e6ed;height:6px;border-radius:3px;overflow:hidden;">
                <div style="background:linear-gradient(90deg,#fa709a,#fee140);height:100%;width:${percentage}%;"></div>
            </div>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
}

function renderLibraryAnalytics(library) {
    const now = new Date();
    const total = library.length;
    const active = library.filter(r => {
        if (r.status === 'Borrowed') return !(r.returnDate && new Date(r.returnDate) < now);
        return false;
    }).length;
    const overdue = library.filter(r => r.status === 'Borrowed' && r.returnDate && new Date(r.returnDate) < now).length;
    const lost = library.filter(r => r.status === 'Lost' || r.status === 'Damaged').length;
    
    setElementText('libReportTotal', total);
    setElementText('libReportActive', active);
    setElementText('libReportOverdue', overdue);
    setElementText('libReportLost', lost);
    
    renderLibCategoryChart(library);
    renderLibStatusChart(library);
    renderPopularBooks(library);
    renderTopReaders(library);

}

function renderLibCategoryChart(library) {
    const canvas = document.getElementById('libCategoryChart');
    if (!canvas) return;
    const categories = {};
    library.forEach(r => { categories[r.bookCategory] = (categories[r.bookCategory] || 0) + 1; });
    
    if (libCategoryChart) libCategoryChart.destroy();
    libCategoryChart = new Chart(canvas, {
        type: 'pie',
        data: {
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: ['#524FF4', '#524FF4', '#4facfe', '#fa709a', '#a18cd1', '#fbc2eb', '#fee140'],
                borderWidth: 3,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'right', labels: { font: { size: 11 } } } }
        }
    });
}

function renderLibStatusChart(library) {
    const canvas = document.getElementById('libStatusChart');
    if (!canvas) return;
    const now = new Date();
    const statusData = { 'Borrowed': 0, 'Returned': 0, 'Overdue': 0, 'Lost': 0, 'Damaged': 0, 'Replaced': 0 };
    
    library.forEach(r => {
        if (r.status === 'Borrowed') {
            if (r.returnDate && new Date(r.returnDate) < now) statusData['Overdue']++;
            else statusData['Borrowed']++;
        } else {
            statusData[r.status] = (statusData[r.status] || 0) + 1;
        }
    });
    
    if (libStatusChart) libStatusChart.destroy();
    libStatusChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: Object.keys(statusData),
            datasets: [{
                data: Object.values(statusData),
                backgroundColor: ['#4facfe', '#524FF4', '#fa709a', '#e74c3c', '#e67e22', '#9b59b6'],
                borderWidth: 3,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '60%',
            plugins: { legend: { position: 'bottom' } }
        }
    });
}

function renderPopularBooks(library) {
    const container = document.getElementById('popularBooks');
    if (!container) return;
    const books = {};
    library.forEach(r => {
        const key = r.bookName.toLowerCase().trim();
        if (!books[key]) books[key] = { name: r.bookName, count: 0, author: r.bookAuthor || 'Unknown' };
        books[key].count++;
    });
    const sorted = Object.values(books).sort((a, b) => b.count - a.count).slice(0, 5);
    
    if (sorted.length === 0) {
        container.innerHTML = '<p style="color:#7f8c8d;text-align:center;padding:20px;">No books data</p>';
        return;
    }
    
    let html = '<div style="display:flex;flex-direction:column;gap:10px;">';
    sorted.forEach((book, i) => {
        const rank = ['🏆', '🥈', '🥉', '⭐', '⭐'][i];
        html += `<div style="padding:12px;background:#f8f9fa;border-radius:8px;border-left:4px solid #524FF4;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <div style="flex:1;">
                    <strong>${rank} ${book.name}</strong>
                    <div style="font-size:12px;color:#7f8c8d;margin-top:3px;"><i class="fas fa-user-edit"></i> ${book.author}</div>
                </div>
                <span style="background:#524FF4;color:white;padding:5px 12px;border-radius:12px;font-size:12px;font-weight:600;">${book.count}x borrowed</span>
            </div>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
}

function renderTopReaders(library) {
    const container = document.getElementById('topReaders');
    if (!container) return;
    const readers = {};
    library.forEach(r => {
        const key = r.empEmail;
        if (!readers[key]) readers[key] = { name: r.empName, email: r.empEmail, count: 0 };
        readers[key].count++;
    });
    const sorted = Object.values(readers).sort((a, b) => b.count - a.count).slice(0, 5);
    
    if (sorted.length === 0) {
        container.innerHTML = '<p style="color:#7f8c8d;text-align:center;padding:20px;">No readers data</p>';
        return;
    }
    
    let html = '<div style="display:flex;flex-direction:column;gap:10px;">';
    sorted.forEach((reader, i) => {
        const rank = ['🏆', '🥈', '🥉', '⭐', '⭐'][i];
        html += `<div style="padding:12px;background:#f8f9fa;border-radius:8px;border-left:4px solid #524FF4;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <div style="flex:1;">
                    <strong>${rank} ${reader.name}</strong>
                    <div style="font-size:12px;color:#7f8c8d;margin-top:3px;"><i class="fas fa-envelope"></i> ${reader.email}</div>
                </div>
                <span style="background:#524FF4;color:white;padding:5px 12px;border-radius:12px;font-size:12px;font-weight:600;">${reader.count} books</span>
            </div>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
}






// ============================================================
// ============ PDF EXPORT ============
// ============================================================
async function exportReportPDF() {
    const btn = event?.target?.closest('button');
    const originalHTML = btn ? btn.innerHTML : '';
    
    if (btn) {
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating PDF...';
        btn.disabled = true;
    }

    try {
        if (typeof window.jspdf === 'undefined') {
            alert('❌ PDF library not loaded. Please refresh the page.');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        const complaints = getFilteredReportComplaints();
        const library = getFilteredReportLibrary();

        doc.setFillColor(82, 79, 244);
        doc.rect(0, 0, pageWidth, 50, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.setFont('helvetica', 'bold');
        doc.text('AUBERGINE AMENITIES', pageWidth / 2, 22, { align: 'center' });
        doc.setFontSize(14);
        doc.setFont('helvetica', 'normal');
        doc.text('Analytics & Reports', pageWidth / 2, 32, { align: 'center' });
        doc.setFontSize(10);
        doc.text('Generated: ' + new Date().toLocaleString('en-IN'), pageWidth / 2, 42, { align: 'center' });

        let yPos = 65;
        doc.setTextColor(50, 50, 50);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('Applied Filters:', 14, yPos);
        yPos += 7;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        
        const dateFrom = document.getElementById('reportDateFrom')?.value || 'All time';
        const dateTo = document.getElementById('reportDateTo')?.value || 'All time';
        const category = document.getElementById('reportCategory')?.value || 'All';
        const priority = document.getElementById('reportPriority')?.value || 'All';
        
        doc.text(`• Date Range: ${dateFrom} to ${dateTo}`, 14, yPos);
        yPos += 5;
        doc.text(`• Category: ${category}  |  Priority: ${priority}`, 14, yPos);
        yPos += 10;

        doc.setFillColor(240, 247, 255);
        doc.rect(10, yPos, pageWidth - 20, 50, 'F');
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(82, 79, 244);
        doc.text('Key Performance Indicators', 14, yPos + 8);
        
        const total = complaints.length;
        const resolved = complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;
        const pending = complaints.filter(c => c.status === 'Pending').length;
        const inProgress = complaints.filter(c => c.status === 'In Progress').length;
        const critical = complaints.filter(c => c.priority === 'Critical').length;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        
        let avgHours = 0;
        let resCount = 0;
        complaints.forEach(c => {
            if (c.status === 'Resolved' || c.status === 'Closed') {
                const h = (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
                if (h > 0) { avgHours += h; resCount++; }
            }
        });
        const avg = resCount > 0 ? (avgHours / resCount).toFixed(1) : 0;
        
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(50, 50, 50);
        const kpiY = yPos + 18;
        doc.text(`Total Complaints: ${total}`, 14, kpiY);
        doc.text(`Resolved: ${resolved} (${resRate}%)`, 80, kpiY);
        doc.text(`Pending: ${pending}`, 145, kpiY);
        doc.text(`In Progress: ${inProgress}`, 14, kpiY + 7);
        doc.text(`Critical: ${critical}`, 80, kpiY + 7);
        doc.text(`Avg Resolution: ${avg}h`, 145, kpiY + 7);
        doc.text(`Library Books: ${library.length}`, 14, kpiY + 14);
        doc.text(`Lost/Damaged: ${library.filter(r => r.status === 'Lost' || r.status === 'Damaged').length}`, 80, kpiY + 14);
        
        yPos += 60;

        if (complaints.length > 0) {
            doc.setFontSize(13);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(82, 79, 244);
            doc.text('Category-wise Analysis', 14, yPos);
            yPos += 5;

            const categoryStats = {};
            complaints.forEach(c => {
                if (!categoryStats[c.category]) categoryStats[c.category] = { total: 0, resolved: 0, totalHours: 0 };
                categoryStats[c.category].total++;
                if (c.status === 'Resolved' || c.status === 'Closed') {
                    categoryStats[c.category].resolved++;
                    const h = (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
                    if (h > 0) categoryStats[c.category].totalHours += h;
                }
            });

            const catRows = Object.entries(categoryStats).sort((a, b) => b[1].total - a[1].total).map(([cat, s]) => {
                const avgT = s.resolved > 0 ? (s.totalHours / s.resolved).toFixed(1) + 'h' : 'N/A';
                const rate = s.total > 0 ? Math.round((s.resolved / s.total) * 100) + '%' : '0%';
                return [cat, s.total, s.resolved, avgT, rate];
            });

            doc.autoTable({
                startY: yPos,
                head: [['Category', 'Total', 'Resolved', 'Avg Time', 'Rate']],
                body: catRows,
                theme: 'striped',
                headStyles: { fillColor: [82, 79, 244], textColor: 255, fontSize: 9 },
                bodyStyles: { fontSize: 9 },
                margin: { left: 14, right: 14 }
            });
            yPos = doc.lastAutoTable.finalY + 10;
        }



        if (complaints.length > 0) {
            doc.addPage();
            yPos = 20;
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(82, 79, 244);
            doc.text('Detailed Complaints List', 14, yPos);
            yPos += 8;

            const complaintRows = complaints.slice(0, 50).map(c => [
                c.ticketId,
                c.subject.substring(0, 25) + (c.subject.length > 25 ? '...' : ''),
                c.empName.substring(0, 15),
                c.category.substring(0, 12),
                c.priority,
                c.status,
                new Date(c.createdAt).toLocaleDateString('en-IN')
            ]);

            doc.autoTable({
                startY: yPos,
                head: [['Ticket', 'Subject', 'Employee', 'Category', 'Priority', 'Status', 'Date']],
                body: complaintRows,
                theme: 'grid',
                headStyles: { fillColor: [82, 79, 244], textColor: 255, fontSize: 8 },
                bodyStyles: { fontSize: 7 },
                margin: { left: 10, right: 10 },
                columnStyles: { 0: { cellWidth: 25 }, 1: { cellWidth: 35 }, 2: { cellWidth: 25 } }
            });
            
            if (complaints.length > 50) {
                doc.setFontSize(9);
                doc.setTextColor(150, 150, 150);
                doc.text(`Showing first 50 of ${complaints.length} complaints`, 14, doc.lastAutoTable.finalY + 5);
            }
        }

        if (library.length > 0) {
            doc.addPage();
            yPos = 20;
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(17, 153, 142);
            doc.text('Library Analytics', 14, yPos);
            yPos += 10;

            const now = new Date();
            const libActive = library.filter(r => r.status === 'Borrowed' && (!r.returnDate || new Date(r.returnDate) >= now)).length;
            const libOverdue = library.filter(r => r.status === 'Borrowed' && r.returnDate && new Date(r.returnDate) < now).length;
            const libReturned = library.filter(r => r.status === 'Returned' || r.status === 'Replaced').length;
            const libLost = library.filter(r => r.status === 'Lost' || r.status === 'Damaged').length;

            doc.setFillColor(232, 245, 233);
            doc.rect(10, yPos, pageWidth - 20, 25, 'F');
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(50, 50, 50);
            doc.text(`Total Books: ${library.length}`, 14, yPos + 8);
            doc.text(`Active: ${libActive}`, 70, yPos + 8);
            doc.text(`Overdue: ${libOverdue}`, 110, yPos + 8);
            doc.text(`Returned: ${libReturned}`, 14, yPos + 16);
            doc.text(`Lost/Damaged: ${libLost}`, 70, yPos + 16);
            
            yPos += 35;



            doc.addPage();
            yPos = 20;
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(17, 153, 142);
            doc.text('Library Books List', 14, yPos);
            yPos += 8;

            const libRows = library.slice(0, 50).map(r => [
                r.ticketId,
                r.bookName.substring(0, 25) + (r.bookName.length > 25 ? '...' : ''),
                r.empName.substring(0, 15),
                r.bookCategory,
                getDisplayStatus(r),
                new Date(r.createdAt).toLocaleDateString('en-IN'),
                new Date(r.returnDate).toLocaleDateString('en-IN')
            ]);

            doc.autoTable({
                startY: yPos,
                head: [['Ticket', 'Book Name', 'Employee', 'Category', 'Status', 'Borrowed', 'Return By']],
                body: libRows,
                theme: 'grid',
                headStyles: { fillColor: [17, 153, 142], textColor: 255, fontSize: 8 },
                bodyStyles: { fontSize: 7 },
                margin: { left: 10, right: 10 }
            });

            if (library.length > 50) {
                doc.setFontSize(9);
                doc.setTextColor(150, 150, 150);
                doc.text(`Showing first 50 of ${library.length} library records`, 14, doc.lastAutoTable.finalY + 5);
            }
        }

        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text(`Aubergine Amenities Report - Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 8, { align: 'center' });
            doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
        }

        const filename = `Aubergine_Report_${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(filename);
        console.log('✅ PDF exported:', filename);
        
    } catch (error) {
        console.error('❌ PDF export error:', error);
        alert('❌ Failed to generate PDF: ' + error.message);
    } finally {
        if (btn) {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
        }
    }
}

// ============================================================
// ============ EXCEL EXPORT ============
// ============================================================
function exportReportExcel() {
    const btn = event?.target?.closest('button');
    const originalHTML = btn ? btn.innerHTML : '';
    
    if (btn) {
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating Excel...';
        btn.disabled = true;
    }

    try {
        if (typeof XLSX === 'undefined') {
            alert('❌ Excel library not loaded. Please refresh the page.');
            return;
        }

        const complaints = getFilteredReportComplaints();
        const library = getFilteredReportLibrary();
        const wb = XLSX.utils.book_new();
        
        const total = complaints.length;
        const resolved = complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;
        const pending = complaints.filter(c => c.status === 'Pending').length;
        const inProgress = complaints.filter(c => c.status === 'In Progress').length;
        const critical = complaints.filter(c => c.priority === 'Critical').length;
        
        let avgHours = 0;
        let resCount = 0;
        complaints.forEach(c => {
            if (c.status === 'Resolved' || c.status === 'Closed') {
                const h = (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
                if (h > 0) { avgHours += h; resCount++; }
            }
        });
        const avg = resCount > 0 ? (avgHours / resCount).toFixed(1) : 0;
        const resRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
        
        const now = new Date();
        const libActive = library.filter(r => r.status === 'Borrowed' && (!r.returnDate || new Date(r.returnDate) >= now)).length;
        const libOverdue = library.filter(r => r.status === 'Borrowed' && r.returnDate && new Date(r.returnDate) < now).length;
        const libReturned = library.filter(r => r.status === 'Returned' || r.status === 'Replaced').length;
        const libLost = library.filter(r => r.status === 'Lost' || r.status === 'Damaged').length;
        
        const summaryData = [
            ['AUBERGINE AMENITIES - ANALYTICS REPORT'],
            ['Generated:', new Date().toLocaleString('en-IN')],
            [],
            ['APPLIED FILTERS'],
            ['Date From:', document.getElementById('reportDateFrom')?.value || 'All time'],
            ['Date To:', document.getElementById('reportDateTo')?.value || 'All time'],
            ['Category:', document.getElementById('reportCategory')?.value || 'All'],
            ['Priority:', document.getElementById('reportPriority')?.value || 'All'],
            [],
            ['COMPLAINTS KPI'],
            ['Total Complaints:', total],
            ['Resolved:', resolved],
            ['Pending:', pending],
            ['In Progress:', inProgress],
            ['Critical Issues:', critical],
            ['Resolution Rate:', resRate + '%'],
            ['Average Resolution Time:', avg + ' hours'],
            [],
            ['LIBRARY KPI'],
            ['Total Books Issued:', library.length],
            ['Currently Borrowed:', libActive],
            ['Overdue Books:', libOverdue],
            ['Returned Books:', libReturned],
            ['Lost/Damaged:', libLost]
        ];
        
        const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
        summarySheet['!cols'] = [{ wch: 25 }, { wch: 30 }];
        XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

        if (complaints.length > 0) {
            const complaintData = complaints.map(c => ({
                'Ticket ID': c.ticketId,
                'Subject': c.subject,
                'Description': c.description,
                'Employee Name': c.empName,
                'Email': c.empEmail,
                'Location': c.empLocation,
                'Category': c.category,
                'Priority': c.priority,
                'Status': c.status,
                'Created Date': formatDate(c.createdAt),
                'Last Updated': formatDate(c.updatedAt),
                'Assigned To': c.assignedTo || '',
                'Admin Notes': c.adminNotes || '',
                'Resolution Time (hours)': c.status === 'Resolved' || c.status === 'Closed' 
                    ? ((new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60)).toFixed(1) 
                    : 'Pending'
            }));
            const complaintSheet = XLSX.utils.json_to_sheet(complaintData);
            complaintSheet['!cols'] = [
                { wch: 18 }, { wch: 30 }, { wch: 40 }, { wch: 18 }, { wch: 25 },
                { wch: 12 }, { wch: 20 }, { wch: 18 }, { wch: 10 }, { wch: 12 },
                { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 25 }, { wch: 15 }
            ];
            XLSX.utils.book_append_sheet(wb, complaintSheet, 'All Complaints');
        }

        if (complaints.length > 0) {
            const categoryStats = {};
            complaints.forEach(c => {
                if (!categoryStats[c.category]) categoryStats[c.category] = { total: 0, resolved: 0, pending: 0, inProgress: 0, totalHours: 0 };
                categoryStats[c.category].total++;
                if (c.status === 'Pending') categoryStats[c.category].pending++;
                if (c.status === 'In Progress') categoryStats[c.category].inProgress++;
                if (c.status === 'Resolved' || c.status === 'Closed') {
                    categoryStats[c.category].resolved++;
                    const h = (new Date(c.updatedAt) - new Date(c.createdAt)) / (1000 * 60 * 60);
                    if (h > 0) categoryStats[c.category].totalHours += h;
                }
            });
            const categoryAnalysis = Object.entries(categoryStats).sort((a, b) => b[1].total - a[1].total).map(([cat, s]) => ({
                'Category': cat,
                'Total': s.total,
                'Pending': s.pending,
                'In Progress': s.inProgress,
                'Resolved': s.resolved,
                'Resolution Rate %': s.total > 0 ? Math.round((s.resolved / s.total) * 100) : 0,
                'Avg Resolution Time (hours)': s.resolved > 0 ? (s.totalHours / s.resolved).toFixed(1) : 'N/A'
            }));
            const catSheet = XLSX.utils.json_to_sheet(categoryAnalysis);
            catSheet['!cols'] = [{ wch: 25 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 18 }, { wch: 22 }];
            XLSX.utils.book_append_sheet(wb, catSheet, 'Category Analysis');
        }



        if (library.length > 0) {
            const libData = library.map(r => ({
                'Ticket ID': r.ticketId,
                'Book Name': r.bookName,
                'Author': r.bookAuthor || 'N/A',
                'Category': r.bookCategory,
                'Purpose': r.bookPurpose,
                'Employee Name': r.empName,
                'Email': r.empEmail,
                'Borrowed Date': formatDate(r.createdAt),
                'Expected Return': formatDateShort(r.returnDate),
                'Status': getDisplayStatus(r),
                'Returned Date': r.returnedDate ? formatDate(r.returnedDate) : '',
                'Employee Notes': r.notes || '',
                'Admin Notes': r.adminNotes || ''
            }));
            const libSheet = XLSX.utils.json_to_sheet(libData);
            libSheet['!cols'] = [
                { wch: 18 }, { wch: 30 }, { wch: 20 }, { wch: 12 }, { wch: 15 },
                { wch: 18 }, { wch: 25 }, { wch: 12 }, { wch: 18 }, { wch: 15 },
                { wch: 12 }, { wch: 18 }, { wch: 25 }, { wch: 25 }
            ];
            XLSX.utils.book_append_sheet(wb, libSheet, 'Library Records');
        }



        const filename = `Aubergine_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, filename);
        console.log('✅ Excel exported:', filename);
        
    } catch (error) {
        console.error('❌ Excel export error:', error);
        alert('❌ Failed to generate Excel: ' + error.message);
    } finally {
        if (btn) {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
        }
    }
}

// ============ IMAGE MODAL ============
window.openImageModal = function(imageSrc) {
    const existing = document.getElementById('imageZoomModal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'imageZoomModal';
    modal.innerHTML = `
        <div class="image-zoom-overlay" onclick="closeImageModal()">
            <button class="image-zoom-close" onclick="closeImageModal()"><i class="fas fa-times"></i></button>
            <img src="${imageSrc}" onclick="event.stopPropagation()">
        </div>`;
    document.body.appendChild(modal);
    document.addEventListener('keydown', escCloseHandler);
};

window.closeImageModal = function() {
    const modal = document.getElementById('imageZoomModal');
    if (modal) modal.remove();
    document.removeEventListener('keydown', escCloseHandler);
};

function escCloseHandler(e) {
    if (e.key === 'Escape') closeImageModal();
}

// ============================================================
// ============ EXPOSE GLOBALLY (ALL AT BOTTOM) ============
// ============================================================
window.showAdminSection = showAdminSection;
window.toggleSidebar = toggleSidebar;
window.closeSidebar = closeSidebar;
window.viewComplaint = viewComplaint;
window.closeDetailModal = closeDetailModal;
window.updateComplaintAction = updateComplaintAction;
window.deleteComplaint = deleteComplaint;
window.exportCSV = exportCSV;
window.filterComplaints = filterComplaints;
window.clearFilters = clearFilters;
window.globalSearchComplaints = globalSearchComplaints;

// Library
window.viewLibraryRequest = viewLibraryRequest;
window.closeLibraryDetailModal = closeLibraryDetailModal;
window.markBookReturned = markBookReturned;
window.markBookLost = markBookLost;
window.markBookDamaged = markBookDamaged;
window.markBookReplaced = markBookReplaced;
window.updateLibraryStatus = updateLibraryStatus;
window.deleteLibraryRequest = deleteLibraryRequest;
window.exportLibraryCSV = exportLibraryCSV;
window.filterLibrary = filterLibrary;
window.clearLibraryFilters = clearLibraryFilters;
window.renderLostBooks = renderLostBooks;

// Reports
window.renderReports = renderReports;
window.applyReportFilters = applyReportFilters;
window.clearReportFilters = clearReportFilters;
window.refreshReports = refreshReports;
window.exportReportPDF = exportReportPDF;
window.exportReportExcel = exportReportExcel;

// ============================================================
// ============ MANAGE LIBRARY BOOKS ============
// ============================================================

// Add new book to library
window.addNewBook = function(event) {
    event.preventDefault();
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return false;
    }

    const bookName = document.getElementById('newBookName').value.trim();
    const bookAuthor = document.getElementById('newBookAuthor').value.trim();
    const bookCategory = document.getElementById('newBookCategory').value;
    const bookDescription = document.getElementById('newBookDescription').value.trim();
    const bookCopies = parseInt(document.getElementById('newBookCopies').value);
    const bookAvailable = parseInt(document.getElementById('newBookAvailable').value);

    if (!bookName || !bookAuthor || !bookCategory || !bookDescription) {
        alert('⚠️ Please fill all required fields!');
        return false;
    }

    if (bookAvailable > bookCopies) {
        alert('⚠️ Available copies cannot exceed total copies!');
        return false;
    }

    // Get next book ID from LIBRARY_BOOKS array
    const nextId = Math.max(...LIBRARY_BOOKS.map(b => b.id), 0) + 1;

    const newBook = {
        id: nextId,
        name: bookName,
        author: bookAuthor,
        category: bookCategory,
        description: bookDescription,
        copies: bookCopies,
        available: bookAvailable
    };

    const submitBtn = document.querySelector('#addBookForm button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.innerHTML : 'Add Book to Library';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Adding...';
    }

    const showMessage = (msg, isSuccess) => {
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${isSuccess ? 'linear-gradient(135deg, #524FF4, #667eea)' : 'linear-gradient(135deg, #e74c3c, #c0392b)'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            z-index: 10000;
            font-weight: 600;
            box-shadow: 0 4px 15px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease-out;
        `;
        toast.innerHTML = `<i class="fas ${isSuccess ? 'fa-check-circle' : 'fa-exclamation-triangle'}"></i> ${msg}`;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    };

    // Add to Firebase Firestore
    if (typeof window.addLibraryBook === 'function') {
        window.addLibraryBook(newBook).then(() => {
            console.log('✅ Book added to Firebase successfully:', newBook);
            showMessage('Book added to library successfully!', true);
            document.getElementById('addBookForm').reset();
            document.getElementById('newBookCopies').value = '1';
            document.getElementById('newBookAvailable').value = '1';
        }).catch(err => {
            console.error('❌ Error adding book to Firebase:', err);
            showMessage('Failed to save to database: ' + err.message, false);
        }).finally(() => {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
            }
        });
    } else {
        // Fallback to local
        LIBRARY_BOOKS.push(newBook);
        renderBooksForRemoval();
        showMessage('Book added locally (Firebase unavailable)!', true);
        document.getElementById('addBookForm').reset();
        document.getElementById('newBookCopies').value = '1';
        document.getElementById('newBookAvailable').value = '1';
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
        }
    }

    return false;
};

// Render all books for removal
window.renderBooksForRemoval = function() {
    const container = document.getElementById('booksRemovalTable');
    if (!container) return;

    if (LIBRARY_BOOKS.length === 0) {
        container.innerHTML = `
            <div class="no-data">
                <i class="fas fa-inbox"></i>
                <h3>No Books Available</h3>
            </div>`;
        return;
    }

    let html = `
        <div class="overflow-x">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Book Name</th>
                        <th>Author</th>
                        <th>Category</th>
                        <th>Total Copies</th>
                        <th>Available</th>
                        <th>Description</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>`;

    LIBRARY_BOOKS.forEach(book => {
        html += `
            <tr data-book-id="${book.id}">
                <td><strong>${book.name}</strong></td>
                <td>${book.author}</td>
                <td><span style="padding:4px 8px;background:#f0f0f5;border-radius:4px;font-size:12px;">${book.category}</span></td>
                <td>${book.copies}</td>
                <td>${book.available}</td>
                <td style="font-size:12px;color:#666;">${(book.description || '').substring(0, 40)}...</td>
                <td>
                    ${window.currentAdminRole !== 'view' ? `
                    <button class="admin-table-btn edit-btn" onclick="openEditBookModal('${book.id}')" 
                        style="background:#3498db;color:white;padding:6px 12px;border:none;border-radius:5px;cursor:pointer;font-size:11px;font-weight:600;margin-right:5px;">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="admin-table-btn delete-btn" onclick="removeBook('${book.id}')" 
                        style="background:#e74c3c;color:white;padding:6px 12px;border:none;border-radius:5px;cursor:pointer;font-size:11px;font-weight:600;">
                        <i class="fas fa-trash-alt"></i> Remove
                    </button>
                    ` : `<span style="color:#7f8c8d;font-size:12px;"><i class="fas fa-lock"></i> View-only</span>`}
                </td>
            </tr>`;
    });

    html += `
                </tbody>
            </table>
        </div>`;

    container.innerHTML = html;
};

// Filter books for removal
window.filterBooksForRemoval = function() {
    const searchTerm = document.getElementById('searchRemoveBooks')?.value.toLowerCase() || '';
    const categoryFilter = document.getElementById('filterRemoveCategory')?.value || '';

    const rows = document.querySelectorAll('#booksRemovalTable table tbody tr');
    let visibleCount = 0;

    rows.forEach(row => {
        const bookName = row.cells[0]?.textContent.toLowerCase() || '';
        const bookAuthor = row.cells[1]?.textContent.toLowerCase() || '';
        const bookCategory = row.cells[2]?.textContent.toLowerCase() || '';

        const matchesSearch = bookName.includes(searchTerm) || bookAuthor.includes(searchTerm);
        const matchesCategory = !categoryFilter || bookCategory.includes(categoryFilter);

        if (matchesSearch && matchesCategory) {
            row.style.display = '';
            visibleCount++;
        } else {
            row.style.display = 'none';
        }
    });

    // Show no results message if needed
    if (visibleCount === 0 && rows.length > 0) {
        const tbody = document.querySelector('#booksRemovalTable table tbody');
        if (tbody) {
            const existingNoData = tbody.querySelector('.no-data-row');
            if (!existingNoData) {
                const noDataRow = document.createElement('tr');
                noDataRow.className = 'no-data-row';
                noDataRow.innerHTML = `
                    <td colspan="7" style="text-align:center;padding:20px;color:#999;">
                        <i class="fas fa-search"></i> No books match your search
                    </td>`;
                tbody.appendChild(noDataRow);
            }
        }
    }
};

// Remove book from library
window.removeBook = function(bookId) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    const book = LIBRARY_BOOKS.find(b => String(b.id) === String(bookId));
    
    if (!book) {
        alert('❌ Book not found!');
        return;
    }

    const showMessage = (msg, isSuccess) => {
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${isSuccess ? 'linear-gradient(135deg, #524FF4, #667eea)' : 'linear-gradient(135deg, #e74c3c, #c0392b)'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            z-index: 10000;
            font-weight: 600;
            box-shadow: 0 4px 15px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease-out;
        `;
        toast.innerHTML = `<i class="fas ${isSuccess ? 'fa-check-circle' : 'fa-exclamation-triangle'}"></i> ${msg}`;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    };

    if (confirm(`Are you sure you want to remove "${book.name}" from the library?\n\nThis action cannot be undone.`)) {
        if (typeof window.deleteLibraryBook === 'function') {
            window.deleteLibraryBook(bookId).then(() => {
                console.log('✅ Book deleted from Firebase successfully:', bookId);
                showMessage('Book removed successfully!', true);
            }).catch(err => {
                console.error('❌ Error deleting book from Firebase:', err);
                showMessage('Failed to remove from database: ' + err.message, false);
            });
        } else {
            // Fallback to local
            const index = LIBRARY_BOOKS.findIndex(b => String(b.id) === String(bookId));
            if (index > -1) {
                LIBRARY_BOOKS.splice(index, 1);
                showMessage('Book removed locally (Firebase unavailable)!', true);
                renderBooksForRemoval();
            }
        }
    }
};

// Edit book modal actions
window.openEditBookModal = function(bookId) {
    const book = LIBRARY_BOOKS.find(b => String(b.id) === String(bookId));
    if (!book) {
        alert('❌ Book not found!');
        return;
    }
    document.getElementById('editBookId').value = book.id;
    document.getElementById('editBookName').value = book.name || '';
    document.getElementById('editBookAuthor').value = book.author || '';
    document.getElementById('editBookCategory').value = book.category || 'Other';
    document.getElementById('editBookCopies').value = book.copies || 1;
    document.getElementById('editBookAvailable').value = book.available || 1;
    document.getElementById('editBookDescription').value = book.description || '';
    
    document.getElementById('editBookModal').style.display = 'flex';
};

window.closeEditBookModal = function() {
    document.getElementById('editBookModal').style.display = 'none';
};

window.saveEditedBook = function(e) {
    e.preventDefault();
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return false;
    }
    const bookId = document.getElementById('editBookId').value;
    const name = document.getElementById('editBookName').value.trim();
    const author = document.getElementById('editBookAuthor').value.trim();
    const category = document.getElementById('editBookCategory').value;
    const copies = parseInt(document.getElementById('editBookCopies').value) || 1;
    const available = parseInt(document.getElementById('editBookAvailable').value) || 1;
    const description = document.getElementById('editBookDescription').value.trim();

    const showMessage = (msg, isSuccess) => {
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${isSuccess ? 'linear-gradient(135deg, #524FF4, #667eea)' : 'linear-gradient(135deg, #e74c3c, #c0392b)'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            z-index: 10000;
            font-weight: 600;
            box-shadow: 0 4px 15px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease-out;
        `;
        toast.innerHTML = `<i class="fas ${isSuccess ? 'fa-check-circle' : 'fa-exclamation-triangle'}"></i> ${msg}`;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    };

    const updatedFields = {
        name,
        author,
        category,
        copies,
        available,
        description
    };

    if (typeof window.updateLibraryBook === 'function') {
        window.updateLibraryBook(bookId, updatedFields).then(() => {
            console.log('✅ Book updated successfully in Firebase:', bookId);
            showMessage('Book updated successfully!', true);
            window.closeEditBookModal();
        }).catch(err => {
            console.error('❌ Error updating book in Firebase:', err);
            showMessage('Failed to update book: ' + err.message, false);
        });
    } else {
        // Fallback to local
        const book = LIBRARY_BOOKS.find(b => String(b.id) === String(bookId));
        if (book) {
            Object.assign(book, updatedFields);
            showMessage('Book updated locally (Firebase unavailable)!', true);
            window.closeEditBookModal();
            renderBooksForRemoval();
        }
    }
    return false;
};

// ============ TEAM MANAGEMENT FUNCTIONS ============
window.ADMIN_ROLES_LIST = [];

window.renderAdminsTable = function() {
    const container = document.getElementById('adminsListTable');
    if (!container) return;

    if (!window.ADMIN_ROLES_LIST || window.ADMIN_ROLES_LIST.length === 0) {
        container.innerHTML = `
            <div class="no-data">
                <i class="fas fa-users"></i>
                <h3>No team members configured yet</h3>
            </div>`;
        return;
    }

    let html = `
        <div class="overflow-x">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Email Address</th>
                        <th>Access Role</th>
                        <th>Email Alerts</th>
                        <th>Added / Updated By</th>
                        <th>Last Updated</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>`;

    const currentUserEmail = getAuth().currentUser ? getAuth().currentUser.email.toLowerCase().trim() : '';

    window.ADMIN_ROLES_LIST.forEach(admin => {
        const email = admin.email.toLowerCase().trim();
        const isSelf = email === currentUserEmail;

        let roleBadgeColor = '#95a5a6';
        let roleName = 'Viewer';
        if (admin.role === 'super_admin') {
            roleBadgeColor = '#9b59b6';
            roleName = 'Super Admin';
        } else if (admin.role === 'edit') {
            roleBadgeColor = '#3498db';
            roleName = 'Editor';
        }

        const alertsEnabled = !!admin.receiveEmails;
        const alertsBadgeColor = alertsEnabled ? '#2e7d32' : '#c62828';
        const alertsText = alertsEnabled ? 'Enabled' : 'Disabled';

        html += `
            <tr data-admin-email="${email}">
                <td><strong>${admin.email}</strong> ${isSelf ? '<span class="badge" style="background:#524FF4;font-size:9px;margin-left:5px;">You</span>' : ''}</td>
                <td><span style="padding:4px 10px;background:${roleBadgeColor};color:white;border-radius:20px;font-size:11px;font-weight:600;">${roleName}</span></td>
                <td><span style="padding:4px 10px;background:${alertsBadgeColor};color:white;border-radius:20px;font-size:11px;font-weight:600;"><i class="fas ${alertsEnabled ? 'fa-bell' : 'fa-bell-slash'}"></i> ${alertsText}</span></td>
                <td>${admin.addedBy || 'system'}</td>
                <td>${formatDate(admin.updatedAt)}</td>
                <td>
                    <button class="admin-table-btn edit-btn" onclick="editTeamAdmin('${admin.email}', '${admin.role}')" 
                        style="background:#3498db;color:white;padding:6px 12px;border:none;border-radius:5px;cursor:pointer;font-size:11px;font-weight:600;margin-right:5px;">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="admin-table-btn delete-btn" onclick="deleteTeamAdmin('${admin.email}')" 
                        style="background:#e74c3c;color:white;padding:6px 12px;border:none;border-radius:5px;cursor:pointer;font-size:11px;font-weight:600;"
                        ${isSelf ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
                        <i class="fas fa-trash-alt"></i> Remove
                    </button>
                </td>
            </tr>`;
    });

    html += `
                </tbody>
            </table>
        </div>`;

    container.innerHTML = html;
};

window.saveTeamAdmin = async function(e) {
    e.preventDefault();
    if (window.currentAdminRole !== 'super_admin') {
        alert('❌ Access Denied: Only Super Admins can manage team privileges.');
        return false;
    }

    const email = document.getElementById('teamAdminEmail').value.trim();
    const role = document.getElementById('teamAdminRole').value;
    const receiveEmails = document.getElementById('teamAdminReceiveEmails').checked;
    const currentAdminEmail = getAuth().currentUser ? getAuth().currentUser.email : 'system';

    if (!email || !role) {
        alert('⚠️ Please fill out all fields!');
        return false;
    }

    const submitBtn = document.querySelector('#teamAdminForm button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

    try {
        if (typeof window.addOrUpdateAdminRole === 'function') {
            await window.addOrUpdateAdminRole(email, role, currentAdminEmail, receiveEmails);
            alert(`✅ Successfully set access rights for ${email}!`);
            resetTeamForm();
        } else {
            alert('❌ Database function unavailable.');
        }
    } catch (err) {
        console.error('❌ Error saving team admin role:', err);
        alert('❌ Failed to save admin rights: ' + err.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }

    return false;
};

window.editTeamAdmin = function(email, role) {
    document.getElementById('teamAdminEmail').value = email;
    document.getElementById('teamAdminEmail').disabled = true; // Email cannot be edited, only role
    document.getElementById('teamAdminRole').value = role;

    const adminObj = window.ADMIN_ROLES_LIST.find(a => a.email.toLowerCase().trim() === email.toLowerCase().trim());
    document.getElementById('teamAdminReceiveEmails').checked = adminObj ? !!adminObj.receiveEmails : false;

    document.getElementById('teamFormTitle').innerHTML = '<i class="fas fa-user-edit" style="color:#6a11cb;"></i> Edit Team Member Role';
    document.getElementById('cancelTeamEditBtn').style.display = 'inline-block';
};

window.deleteTeamAdmin = async function(email) {
    if (window.currentAdminRole !== 'super_admin') {
        alert('❌ Access Denied: Only Super Admins can manage team privileges.');
        return;
    }

    const currentUserEmail = getAuth().currentUser ? getAuth().currentUser.email.toLowerCase().trim() : '';
    if (email.toLowerCase().trim() === currentUserEmail) {
        alert('❌ Lockout Protection: You cannot delete your own admin role!');
        return;
    }

    if (!confirm(`Are you sure you want to revoke admin privileges for "${email}"?\n\nThis user will lose all dashboard access.`)) {
        return;
    }

    try {
        if (typeof window.deleteAdminRole === 'function') {
            await window.deleteAdminRole(email);
            alert(`🗑️ Access rights revoked for ${email}.`);
        } else {
            alert('❌ Database function unavailable.');
        }
    } catch (err) {
        console.error('❌ Error deleting team admin:', err);
        alert('❌ Failed to revoke rights: ' + err.message);
    }
};

window.resetTeamForm = function() {
    document.getElementById('teamAdminForm').reset();
    document.getElementById('teamAdminEmail').disabled = false;
    document.getElementById('teamAdminReceiveEmails').checked = false;
    document.getElementById('teamFormTitle').innerHTML = '<i class="fas fa-user-plus" style="color:#6a11cb;"></i> Add New Team Member';
    document.getElementById('cancelTeamEditBtn').style.display = 'none';
};

// Initial load of books removal table
window.addEventListener('load', () => {
    // Show manage-books section on first load if needed
    const manageSection = document.getElementById('manage-books-section');
    if (manageSection) {
        // Add title to sidebar
        const titles = {
            'manage-books': '📖 Manage Books'
        };
    }
    
    // Initialize listeners
    if (typeof listenToLocations === 'function') {
        listenToLocations((locs) => {
            renderSettingsLocations();
        });
    }
    if (typeof listenToCategories === 'function') {
        listenToCategories((cats) => {
            renderSettingsCategories();
            populateCategoryDropdowns();
        });
    }
});

// Close modals on outside click
window.onclick = function(e) {
    if (e.target === document.getElementById('complaintDetailModal')) closeDetailModal();
    if (e.target === document.getElementById('libraryDetailModal')) closeLibraryDetailModal();
    if (e.target === document.getElementById('editBookModal')) window.closeEditBookModal();
};

// ============================================================
// ============ APP SETTINGS MANAGEMENT ============
// ============================================================

window.handleAddLocation = async function(e) {
    e.preventDefault();
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return false;
    }
    const nameInput = document.getElementById('newLocationName');
    const name = nameInput.value.trim();
    if (!name) return false;

    const btn = document.querySelector('#addLocationForm button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    btn.disabled = true;

    try {
        await addLocation(name);
        nameInput.value = '';
    } catch (err) {
        console.error('Failed to add location', err);
        alert('Failed to add location');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
    return false;
};

window.handleAddCategory = async function(e) {
    e.preventDefault();
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return false;
    }
    const nameInput = document.getElementById('newCategoryName');
    const name = nameInput.value.trim();
    if (!name) return false;

    const btn = document.querySelector('#addCategoryForm button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    btn.disabled = true;

    try {
        await addCategory(name);
        nameInput.value = '';
    } catch (err) {
        console.error('Failed to add category', err);
        alert('Failed to add category');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
    return false;
};

window.deleteSettingsItem = async function(type, id, name) {
    if (window.currentAdminRole === 'view') {
        alert('❌ Access Denied: View-only admins cannot perform this action.');
        return;
    }
    if (!confirm(`⚠️ Are you sure you want to delete the ${type} "${name}"?`)) return;

    try {
        if (type === 'location') {
            await deleteLocation(id);
        } else {
            await deleteCategory(id);
        }
    } catch (err) {
        console.error(`Failed to delete ${type}`, err);
        alert(`Failed to delete ${type}`);
    }
};

window.renderSettingsLocations = function() {
    const container = document.getElementById('settingsLocationsTable');
    if (!container) return;
    const locations = (typeof getLocations === 'function') ? getLocations() : [];
    
    if (locations.length === 0) {
        container.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">No locations configured.</p>';
        return;
    }

    let html = '<table class="admin-table"><thead><tr><th>Location / Area</th><th style="width:100px;">Action</th></tr></thead><tbody>';
    locations.forEach(loc => {
        html += `
            <tr>
                <td style="font-weight:600;color:#2c3e50;">${loc.name}</td>
                <td>
                    <button class="admin-table-btn delete-btn" onclick="deleteSettingsItem('location', '${loc.id}', '${loc.name.replace(/'/g, "\\'")}')" style="background:#e74c3c;color:white;padding:4px 10px;border-radius:6px;border:none;font-size:12px;">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    html += '</tbody></table>';
    container.innerHTML = html;
};

window.renderSettingsCategories = function() {
    const container = document.getElementById('settingsCategoriesTable');
    if (!container) return;
    const categories = (typeof getCategories === 'function') ? getCategories() : [];
    
    if (categories.length === 0) {
        container.innerHTML = '<p style="color:#999;text-align:center;padding:20px;">No categories configured.</p>';
        return;
    }

    let html = '<table class="admin-table"><thead><tr><th>Complaint Category</th><th style="width:100px;">Action</th></tr></thead><tbody>';
    categories.forEach(cat => {
        html += `
            <tr>
                <td style="font-weight:600;color:#2c3e50;">${cat.name}</td>
                <td>
                    <button class="admin-table-btn delete-btn" onclick="deleteSettingsItem('category', '${cat.id}', '${cat.name.replace(/'/g, "\\'")}')" style="background:#e74c3c;color:white;padding:4px 10px;border-radius:6px;border:none;font-size:12px;">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    html += '</tbody></table>';
    container.innerHTML = html;
};

window.populateCategoryDropdowns = function() {
    const categories = (typeof getCategories === 'function') ? getCategories() : [];
    const filterCat = document.getElementById('filterCategory');
    const reportCat = document.getElementById('reportCategory');

    const renderOpts = (selectEl) => {
        if (!selectEl) return;
        const currentVal = selectEl.value;
        selectEl.innerHTML = '<option value="">All Categories</option>';
        categories.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.name;
            opt.textContent = c.name;
            selectEl.appendChild(opt);
        });
        selectEl.value = currentVal;
    };

    renderOpts(filterCat);
    renderOpts(reportCat);
};

// ============ EMPLOYEE PORTAL QR CODE GENERATOR ============
window.renderEmployeePortalQr = function() {
    const complaintQrContainer = document.getElementById("complaintPortalQr");
    const complaintLinkInput = document.getElementById("complaintPortalLinkVal");
    const libraryQrContainer = document.getElementById("libraryPortalQr");
    const libraryLinkInput = document.getElementById("libraryPortalLinkVal");
    
    if (!complaintQrContainer && !libraryQrContainer) return;

    // Check if QRCode library is loaded
    if (typeof QRCode === 'undefined') {
        const errorHtml = `<p style="color:#e74c3c;font-size:12px;padding:20px;"><i class="fas fa-exclamation-triangle"></i> QR code library failed to load. Please check your internet connection.</p>`;
        if (complaintQrContainer) complaintQrContainer.innerHTML = errorHtml;
        if (libraryQrContainer) libraryQrContainer.innerHTML = errorHtml;
        return;
    }

    const complaintUrl = window.location.origin + '/employee.html?tab=complaint';
    const libraryUrl = window.location.origin + '/employee.html?tab=library';

    if (complaintLinkInput) complaintLinkInput.value = complaintUrl;
    if (libraryLinkInput) libraryLinkInput.value = libraryUrl;

    if (complaintQrContainer) {
        complaintQrContainer.innerHTML = "";
        try {
            new QRCode(complaintQrContainer, {
                text: complaintUrl,
                width: 160,
                height: 160,
                colorDark: "#2c3e50",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
        } catch (err) {
            console.error("Failed to generate Complaint QR:", err);
            complaintQrContainer.innerHTML = `<p style="color:#e74c3c;font-size:11px;">Error generating QR</p>`;
        }
    }

    if (libraryQrContainer) {
        libraryQrContainer.innerHTML = "";
        try {
            new QRCode(libraryQrContainer, {
                text: libraryUrl,
                width: 160,
                height: 160,
                colorDark: "#2c3e50",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
        } catch (err) {
            console.error("Failed to generate Library QR:", err);
            libraryQrContainer.innerHTML = `<p style="color:#e74c3c;font-size:11px;">Error generating QR</p>`;
        }
    }
};

// Reusable flyer generation helper with full A4 poster layout
function generateFlyer(options) {
    const { qrContainerId, headerText, sectionEmoji, sectionTitle, descriptionText, scanInstruction, brandingText, defaultFileName } = options;

    const qrContainer = document.getElementById(qrContainerId);
    if (!qrContainer) {
        alert("⚠️ QR Code container not found.");
        return;
    }

    const img = qrContainer.querySelector('img');
    const qrCanvas = qrContainer.querySelector('canvas');
    let qrDataUrl = "";
    if (img && img.src && img.src.startsWith('data:image')) {
        qrDataUrl = img.src;
    } else if (qrCanvas) {
        qrDataUrl = qrCanvas.toDataURL("image/png");
    }

    if (!qrDataUrl) {
        alert("⚠️ QR Code is generating. Please wait a moment.");
        return;
    }

    // Create A4 canvas (1240 x 1754 pixels at 150 DPI for printing)
    const flyerCanvas = document.createElement('canvas');
    flyerCanvas.width = 1240;
    flyerCanvas.height = 1754;
    const ctx = flyerCanvas.getContext('2d');

    // 1. Draw Background (Clean, white background)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, flyerCanvas.width, flyerCanvas.height);

    // 2. Draw Elegant Framing Borders
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 20;
    ctx.strokeRect(40, 40, flyerCanvas.width - 80, flyerCanvas.height - 80);

    ctx.strokeStyle = '#524FF4'; // Purple brand color thin border
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 60, flyerCanvas.width - 120, flyerCanvas.height - 120);

    // Text Wrap Helper (returns final Y position)
    const wrapText = (text, x, y, maxWidth, lineHeight) => {
        const words = text.split(' ');
        let line = '';
        const lines = [];
        for (let n = 0; n < words.length; n++) {
            let testLine = line + words[n] + ' ';
            let metrics = ctx.measureText(testLine);
            let testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                lines.push(line);
                line = words[n] + ' ';
            } else {
                line = testLine;
            }
        }
        lines.push(line);
        for (let i = 0; i < lines.length; i++) {
            ctx.fillText(lines[i].trim(), x, y);
            y += lineHeight;
        }
        return y;
    };

    // Load Logo and QR code images
    const logoImg = new Image();
    logoImg.crossOrigin = "anonymous";
    logoImg.src = 'images/aubergine-logo.png';

    const qrImg = new Image();
    qrImg.crossOrigin = "anonymous";
    qrImg.src = qrDataUrl;

    let loadedCount = 0;
    const checkAndDraw = () => {
        loadedCount++;
        if (loadedCount === 2) {
            const centerX = flyerCanvas.width / 2;
            let currentY = 130;

            // ===== LOGO (Top Center) =====
            const logoMaxWidth = 280;
            const logoScale = Math.min(1, logoMaxWidth / logoImg.naturalWidth);
            const logoW = logoImg.naturalWidth * logoScale;
            const logoH = logoImg.naturalHeight * logoScale;
            ctx.drawImage(logoImg, centerX - (logoW / 2), currentY, logoW, logoH);

            currentY += logoH + 80;

            // ===== Decorative Divider Line =====
            const dividerWidth = 120;
            ctx.strokeStyle = '#524FF4';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(centerX - dividerWidth / 2, currentY);
            ctx.lineTo(centerX + dividerWidth / 2, currentY);
            ctx.stroke();

            currentY += 60;

            // ===== HEADER: "Need Something? Scan Here!" =====
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillStyle = '#1e1b4b'; // Deep Indigo
            ctx.font = 'bold 60px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
            ctx.fillText(headerText, centerX, currentY);

            currentY += 100;

            // ===== SECTION TITLE with Emoji =====
            ctx.fillStyle = '#2c3e50';
            ctx.font = 'bold 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
            ctx.fillText(sectionEmoji + '  ' + sectionTitle, centerX, currentY);

            currentY += 70;

            // ===== DESCRIPTION TEXT =====
            ctx.fillStyle = '#64748b'; // Slate gray
            ctx.font = '30px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
            currentY = wrapText(descriptionText, centerX, currentY, 900, 46);

            currentY += 60;

            // ===== QR CODE in Card Container =====
            const cardSize = 500;
            const cardX = centerX - (cardSize / 2);
            const cardY = currentY;

            // Subtle shadow
            ctx.fillStyle = 'rgba(82, 79, 244, 0.06)';
            if (ctx.roundRect) {
                ctx.beginPath();
                ctx.roundRect(cardX + 6, cardY + 8, cardSize, cardSize, 28);
                ctx.fill();
            } else {
                ctx.fillRect(cardX + 6, cardY + 8, cardSize, cardSize);
            }

            // Card Background
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 3;
            if (ctx.roundRect) {
                ctx.beginPath();
                ctx.roundRect(cardX, cardY, cardSize, cardSize, 28);
                ctx.fill();
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.rect(cardX, cardY, cardSize, cardSize);
                ctx.fill();
                ctx.stroke();
            }

            // Draw QR Code Image inside the card
            const qrSize = 420;
            const qrX = centerX - (qrSize / 2);
            const qrY = cardY + (cardSize - qrSize) / 2;
            ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

            currentY += cardSize + 60;

            // ===== SCAN INSTRUCTION =====
            ctx.fillStyle = '#475569';
            ctx.font = '500 28px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
            ctx.fillText(scanInstruction, centerX, currentY);

            currentY += 50;

            // "Point your camera at the code to access the portal."
            ctx.fillStyle = '#94a3b8';
            ctx.font = 'italic 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
            ctx.fillText('Point your camera at the code to access the portal.', centerX, currentY);

            // ===== BRANDING FOOTER =====
            const footerY = flyerCanvas.height - 130;

            // Footer divider line
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(120, footerY - 20);
            ctx.lineTo(flyerCanvas.width - 120, footerY - 20);
            ctx.stroke();

            ctx.fillStyle = '#524FF4'; // Brand purple
            ctx.font = 'bold 26px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
            ctx.fillText(brandingText, centerX, footerY + 10);

            // ===== TRIGGER DOWNLOAD =====
            try {
                const flyerDataUrl = flyerCanvas.toDataURL("image/png");

                // Debug layout render in page
                if (window.location.search.includes('debug_flyer=true')) {
                    const debugEl = document.getElementById('debugFlyerCanvas') || document.createElement('canvas');
                    debugEl.id = 'debugFlyerCanvas';
                    debugEl.width = flyerCanvas.width;
                    debugEl.height = flyerCanvas.height;
                    debugEl.style.position = 'fixed';
                    debugEl.style.top = '10px';
                    debugEl.style.left = '10px';
                    debugEl.style.width = '400px';
                    debugEl.style.height = '565px';
                    debugEl.style.zIndex = '999999';
                    debugEl.style.boxShadow = '0 10px 30px rgba(0,0,0,0.3)';
                    debugEl.style.border = '3px solid #524FF4';
                    debugEl.style.borderRadius = '8px';
                    const debugCtx = debugEl.getContext('2d');
                    debugCtx.drawImage(flyerCanvas, 0, 0);
                    if (!document.getElementById('debugFlyerCanvas')) {
                        document.body.appendChild(debugEl);
                    }
                }

                const link = document.createElement('a');
                link.href = flyerDataUrl;
                link.download = defaultFileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            } catch (err) {
                console.error("Failed to generate flyer download:", err);
                alert("⚠️ Failed to generate flyer download. Please verify local image serving.");
            }
        }
    };

    logoImg.onload = checkAndDraw;
    logoImg.onerror = () => {
        console.error("Failed to load logo image, rendering with placeholder logo text.");
        ctx.fillStyle = '#524FF4';
        ctx.font = 'bold 36px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('AUBERGINE', flyerCanvas.width / 2, 130);

        logoImg.naturalWidth = 280;
        logoImg.naturalHeight = 50;

        loadedCount++;
        checkAndDraw();
    };

    qrImg.onload = checkAndDraw;
    qrImg.onerror = () => {
        console.error("Failed to load QR code image");
        alert("⚠️ Failed to load QR Code image.");
    };
}

// ===== POSTER 1: Facility & Workspace Complaints =====
window.downloadComplaintPortalQr = function() {
    generateFlyer({
        qrContainerId: "complaintPortalQr",
        headerText: "Need Something? Scan Here!",
        sectionEmoji: "\u{1F6E0}\u{FE0F}",
        sectionTitle: "Facility & Workspace Complaints",
        descriptionText: "Facing an issue with the AC, plumbing, lighting, or your desk setup?",
        scanInstruction: "Scan to raise a ticket with the admin team.",
        brandingText: "Aubergine Solutions Admin Team",
        defaultFileName: "aubergine_complaint_portal_poster.png"
    });
};

// ===== POSTER 2: Office Library =====
window.downloadLibraryPortalQr = function() {
    generateFlyer({
        qrContainerId: "libraryPortalQr",
        headerText: "Need Something? Scan Here!",
        sectionEmoji: "\u{1F4DA}",
        sectionTitle: "Office Library",
        descriptionText: "Want to read something new?",
        scanInstruction: "Scan to borrow or return books.",
        brandingText: "Aubergine Solutions Admin Team",
        defaultFileName: "aubergine_library_portal_poster.png"
    });
};

window.copyComplaintPortalLink = function() {
    const linkInput = document.getElementById("complaintPortalLinkVal");
    if (linkInput) {
        linkInput.select();
        navigator.clipboard.writeText(linkInput.value).then(() => {
            alert("📋 Complaint Portal link copied to clipboard!");
        }).catch(err => {
            try {
                document.execCommand("copy");
                alert("📋 Complaint Portal link copied to clipboard!");
            } catch (err2) {
                alert("❌ Failed to copy automatically. Please copy the text manually.");
            }
        });
    }
};

window.copyLibraryPortalLink = function() {
    const linkInput = document.getElementById("libraryPortalLinkVal");
    if (linkInput) {
        linkInput.select();
        navigator.clipboard.writeText(linkInput.value).then(() => {
            alert("📋 Library Portal link copied to clipboard!");
        }).catch(err => {
            try {
                document.execCommand("copy");
                alert("📋 Library Portal link copied to clipboard!");
            } catch (err2) {
                alert("❌ Failed to copy automatically. Please copy the text manually.");
            }
        });
    }
};

console.log("✅ admin.js loaded - Complaints + Library Management + Reports + QR Code Utility");
