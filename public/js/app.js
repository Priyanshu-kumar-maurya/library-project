// ============================================
// Core Application Controller & State
// ============================================

const PAGE_TITLES = {
    dashboard: 'Dashboard Overview',
    books: 'Book Catalog',
    members: 'Library Members',
    issue: 'Issue Book',
    return: 'Return Book',
    fines: 'Fine Management',
    reports: 'Reports & Analytics',
    reservations: 'Reservations',
    profile: 'My Profile',
    about: 'System Specifications'
};

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.toggle('mobile-open');
    if (overlay) overlay.classList.toggle('active');
}

function showPage(id, el) {
    if (window.innerWidth <= 768) {
        document.querySelector('.sidebar')?.classList.remove('mobile-open');
        document.getElementById('sidebar-overlay')?.classList.remove('active');
    }
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    
    const targetPage = document.getElementById('page-' + id);
    if (targetPage) targetPage.classList.add('active');
    
    if (el) {
        el.classList.add('active');
    } else {
        // highlight matching nav item by onclick
        document.querySelectorAll('.nav-item').forEach(item => {
            if (item.getAttribute('onclick')?.includes(`'${id}'`)) {
                item.classList.add('active');
            }
        });
    }

    const titleEl = document.getElementById('page-title');
    if (titleEl) titleEl.textContent = PAGE_TITLES[id] || id;

    if (id === 'dashboard') refreshDashboard();
    if (id === 'books') renderBooks();
    if (id === 'members') renderMembers();
    if (id === 'issue') { populateIssueDropdowns(); renderIssuedTable(); setDefaultDates(); }
    if (id === 'return') { populateReturnDropdowns(); renderReturnTable(); }
    if (id === 'fines') renderFinesTable();
    if (id === 'reports') renderReports();
    if (id === 'reservations') renderReservations();
    if (id === 'profile') loadProfileDetails();
    if (id === 'about') renderAbout();

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openModal(id) {
    const modalEl = document.getElementById(id);
    if (!modalEl) return;
    modalEl.classList.add('open');
    if (id === 'member-modal') {
        document.getElementById('member-id-field').value = 'M' + String(members.length + 1).padStart(3, '0');
        document.getElementById('member-edit-id').value = '';
        document.getElementById('member-modal-title').textContent = 'Add New Member';
        clearMemberForm();
    }
    if (id === 'book-modal') {
        document.getElementById('book-edit-id').value = '';
        document.getElementById('book-modal-title').textContent = 'Add New Book';
        clearBookForm();
    }
}

function closeModal(id) {
    const modalEl = document.getElementById(id);
    if (modalEl) modalEl.classList.remove('open');
}

document.querySelectorAll('.modal-overlay').forEach(o => {
    o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); });
});

function showToast(msg, type = '') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.className = 'toast ' + type;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3500);
}

function today() { return new Date().toISOString().split('T')[0]; }
function addDays(d, n) { const dt = new Date(d); dt.setDate(dt.getDate() + n); return dt.toISOString().split('T')[0]; }
function daysBetween(a, b) { return Math.floor((new Date(b) - new Date(a)) / (864e5)); }

function setDefaultDates() {
    const td = today();
    const id = document.getElementById('issue-date');
    const dd = document.getElementById('due-date');
    if (id) id.value = td;
    if (dd) dd.value = addDays(td, 14);
}

function updateDate() {
    const el = document.getElementById('current-date');
    if (el) {
        const d = new Date();
        el.textContent = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    }
}

function renderAbout() {
    const rows = [
        ['System Name', 'LibraryOS — Modern Library Management System'],
        ['Backend Engine', 'Node.js, Express.js, SQLite Database'],
        ['Frontend Architecture', 'Vanilla ES6+ JavaScript, Semantic HTML5, Modern CSS3 Glassmorphism'],
        ['Authentication & Security', 'JSON Web Tokens (JWT), Bcrypt Hashing, Role-Based Access Control (RBAC)'],
        ['Analytics & Charts', 'Chart.js v4 Responsive Dark Engine'],
        ['Cloud Deployment', 'Render (Web Service API) + Vercel (Frontend Serverless)'],
        ['Academic Affiliation', 'Veer Bahadur Singh Purvanchal University (VBSPU)'],
        ['Academic Program', 'Bachelor of Computer Applications (BCA Final Year Project)'],
        ['Automated Fines', 'Automated overdue penalty calculation (₹2.00 / calendar day)'],
        ['Standard Loan Tenure', '14 Calendar Days Default'],
    ];
    const el = document.getElementById('about-rows');
    if (el) el.innerHTML = rows.map(([l, v]) => `
    <div class="report-row">
      <span class="lbl">${l}</span>
      <span class="val">${v}</span>
    </div>`).join('');
}

// Global Search Keyboard Shortcut (Ctrl+K or /)
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey && e.key === 'k') || (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA')) {
        e.preventDefault();
        showPage('books');
        setTimeout(() => {
            const searchInput = document.getElementById('book-search');
            if (searchInput) {
                searchInput.focus();
                searchInput.select();
            }
        }, 100);
    }
});

async function initializeApp() {
    const userName = localStorage.getItem('lms_user') || 'User';
    const userRole = localStorage.getItem('lms_role') || 'student';
    
    const userDisplay = document.getElementById('user-display');
    if (userDisplay) {
        userDisplay.innerHTML = `${userRole === 'admin' ? '👑 Admin' : '🎓 Student'} · <strong style="color:#fff;">${userName}</strong>`;
    }

    if (userRole !== 'admin') {
        const restrictedIds = [
            'nav-members', 'nav-label-circ', 'nav-issue', 'nav-return',
            'nav-fines', 'nav-reports', 'add-book-btn', 'dash-charts',
            'dash-quick-actions'
        ];
        restrictedIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
    }

    updateDate();
    
    await loadAllData();
    
    if (typeof switchBookView === 'function') {
        switchBookView(currentBookView);
    }
    
    refreshDashboard();
}

initializeApp();
