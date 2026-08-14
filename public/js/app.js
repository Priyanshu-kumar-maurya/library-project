
const PAGE_TITLES = {
    dashboard: 'Dashboard',
    books: 'Book Catalog',
    members: 'Library Members',
    issue: 'Issue Book',
    return: 'Return Book',
    fines: 'Fine Management',
    reports: 'Reports & Analytics',
    reservations: 'Reservations',
    profile: 'My Profile',
    about: 'About'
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
    document.getElementById('page-' + id).classList.add('active');
    if (el) el.classList.add('active');
    document.getElementById('page-title').textContent = PAGE_TITLES[id] || id;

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
}

function openModal(id) {
    document.getElementById(id).classList.add('open');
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
    document.getElementById(id).classList.remove('open');
}
document.querySelectorAll('.modal-overlay').forEach(o => {
    o.addEventListener('click', e => { if (e.target === o) o.classList.remove('open'); });
});

function showToast(msg, type = '') {
    const t = document.getElementById('toast');
    t.className = 'toast ' + type;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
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
    if (el) el.textContent = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function renderAbout() {
    const rows = [
        ['Project Title', 'Library Management System'],
        ['Technology Used', 'HTML5, CSS3, JavaScript'],
        ['Project Type', 'BCA / BSc Final Year'],
        ['Font Used', 'Times New Roman (16px Headings, 12px Body)'],
        ['Line Spacing', '1.5 (as per guidelines)'],
        ['Margins', 'Left 1.5", Right 1", Top 1", Bottom 1"'],
        ['Theme', 'Navy Blue + Black Print'],
        ['Storage', 'Browser LocalStorage'],
        ['Fine Rate', '₹2 per day (overdue)'],
        ['Loan Period', '14 Days Default'],
    ];
    const el = document.getElementById('about-rows');
    if (el) el.innerHTML = rows.map(([l, v]) => `
    <div class="report-row">
      <span class="lbl">${l}</span>
      <span class="val">${v}</span>
    </div>`).join('');
}

async function initializeApp() {
    const userName = localStorage.getItem('lms_user') || 'User';
    const userRole = localStorage.getItem('lms_role') || 'student';
    
    const userDisplay = document.getElementById('user-display');
    if (userDisplay) {
        userDisplay.textContent = `👤 ${userName} (${userRole === 'admin' ? 'Admin' : 'Student'})`;
    }

    if (userRole !== 'admin') {
        const restrictedIds = ['nav-members', 'nav-label-circ', 'nav-issue', 'nav-return', 'nav-fines', 'nav-reports', 'add-book-btn', 'dash-charts'];
        restrictedIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });
    }

    updateDate();
    
    await loadAllData();
    
    refreshDashboard();
}

initializeApp();