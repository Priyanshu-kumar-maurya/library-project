// ============================================
// Dashboard Analytics & Academic Reports
// ============================================

function refreshDashboard() {
    const avail = books.reduce((s, b) => s + b.available, 0);
    const overdue = issued.filter(i => i.dueDate < today()).length;

    const statBooks = document.getElementById('stat-books');
    const statAvail = document.getElementById('stat-avail');
    const statMembers = document.getElementById('stat-members');
    const statIssued = document.getElementById('stat-issued');
    const statOverdue = document.getElementById('stat-overdue');

    if (statBooks) statBooks.textContent = books.length;
    if (statAvail) statAvail.textContent = `${avail} in Stock`;
    if (statMembers) statMembers.textContent = members.length;
    if (statIssued) statIssued.textContent = issued.length;
    if (statOverdue) statOverdue.textContent = overdue;

    const rb = document.getElementById('dash-books');
    if (rb) {
        rb.innerHTML = books.length
            ? [...books].slice(-5).reverse().map(b => `
            <div class="mini-row">
              <div>
                <div class="t">${b.title}</div>
                <div class="s">${b.author} · <span style="color:var(--accent);">${b.genre}</span></div>
              </div>
              <span class="badge ${b.available > 0 ? 'bg' : 'br'}">${b.available > 0 ? `🟢 ${b.available} Left` : '🔴 Out'}</span>
            </div>`).join('')
            : '<div class="mini-row"><div><div class="t" style="color:var(--text-muted);">No books cataloged yet</div></div></div>';
    }

    const rt = document.getElementById('dash-tx');
    const allTx = [
        ...issued.map(i => ({ ...i, type: 'issue' })),
        ...returned.map(r => ({ ...r, type: 'return' }))
    ];
    if (rt) {
        rt.innerHTML = allTx.length
            ? allTx.slice(-5).reverse().map(t => `
            <div class="mini-row">
              <div>
                <div class="t">${t.bookTitle}</div>
                <div class="s">${t.memberName}</div>
              </div>
              <span class="badge ${t.type === 'issue' ? 'by' : 'bb'}">${t.type === 'issue' ? '📤 Loaned' : '↩️ Returned'}</span>
            </div>`).join('')
            : '<div class="mini-row"><div><div class="t" style="color:var(--text-muted);">No recent transactions</div></div></div>';
    }
        
    renderCharts();
}

let booksChartInstance = null;
let issueChartInstance = null;

function renderCharts() {
    if (localStorage.getItem('lms_role') !== 'admin') return;
    
    // Configure global Chart.js dark theme
    if (window.Chart) {
        Chart.defaults.color = '#94a3b8';
        Chart.defaults.font.family = "'Inter', sans-serif";
    }

    const ctxB = document.getElementById('booksChart');
    if (ctxB) {
        const genres = {};
        books.forEach(b => { genres[b.genre] = (genres[b.genre] || 0) + 1; });
        const labels = Object.keys(genres).length ? Object.keys(genres) : ['No Data'];
        const values = Object.keys(genres).length ? Object.values(genres) : [1];

        if (booksChartInstance) booksChartInstance.destroy();
        booksChartInstance = new Chart(ctxB, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: [
                        '#6366f1', '#06b6d4', '#10b981', '#f59e0b',
                        '#ec4899', '#8b5cf6', '#3b82f6', '#14b8a6'
                    ],
                    borderWidth: 2,
                    borderColor: '#0b1324'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: { boxWidth: 12, font: { size: 11, weight: '600' } }
                    }
                }
            }
        });
    }

    const ctxI = document.getElementById('issueChart');
    if (ctxI) {
        if (issueChartInstance) issueChartInstance.destroy();
        
        // Month names for labels
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
        const currentMonthIdx = new Date().getMonth();
        const displayMonths = months.slice(Math.max(0, currentMonthIdx - 5), currentMonthIdx + 1);

        issueChartInstance = new Chart(ctxI, {
            type: 'bar',
            data: {
                labels: displayMonths.length ? displayMonths : ['Month 1', 'Month 2', 'Month 3', 'Current'],
                datasets: [{
                    label: 'Books Loaned',
                    data: [4, 8, 12, 19, 15, issued.length],
                    backgroundColor: 'rgba(99, 102, 241, 0.85)',
                    borderRadius: 6,
                    hoverBackgroundColor: '#818cf8'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 11 } }
                    },
                    y: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { font: { size: 11 } },
                        beginAtZero: true
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }
}

function renderReports() {
    const totalCopies = books.reduce((s, b) => s + b.copies, 0);
    const totalAvail = books.reduce((s, b) => s + b.available, 0);
    const totalFines = finesLog.reduce((s, f) => s + f.fineAmount, 0);
    const avgFine = finesLog.length ? '₹' + (totalFines / finesLog.length).toFixed(0) : '₹0';

    const mkRows = data => data.map(([l, v]) =>
        `<div class="report-row"><span class="lbl">${l}</span><span class="val">${v}</span></div>`
    ).join('');

    const rb = document.getElementById('report-books');
    if (rb) rb.innerHTML = mkRows([
        ['Total Unique Titles', books.length],
        ['Total Book Copies', totalCopies],
        ['Available in Library', totalAvail],
        ['Currently on Loan', totalCopies - totalAvail],
        ['Technology & Science', books.filter(b => b.genre === 'Technology' || b.genre === 'Science').length],
        ['Fiction & Literature', books.filter(b => b.genre === 'Fiction' || b.genre === 'Literature').length],
    ]);

    const rm = document.getElementById('report-members');
    if (rm) rm.innerHTML = mkRows([
        ['Total Registered Members', members.length],
        ['Student Memberships', members.filter(m => m.type === 'Student').length],
        ['Faculty Accounts', members.filter(m => m.type === 'Faculty').length],
        ['Staff Accounts', members.filter(m => m.type === 'Staff').length],
        ['Active Borrowers', new Set(issued.map(i => i.memberId)).size],
    ]);

    const rc = document.getElementById('report-circulation');
    if (rc) rc.innerHTML = mkRows([
        ['Total Lifetime Transactions', issued.length + returned.length],
        ['Active Circulations', issued.length],
        ['Returned Items', returned.length],
        ['Overdue Items', issued.filter(i => i.dueDate < today()).length],
        ['On-Time Return Rate', returned.length ? `${Math.round((returned.filter(r => r.finePaid === 0).length / returned.length) * 100)}%` : '100%'],
    ]);

    const rf = document.getElementById('report-finance');
    if (rf) rf.innerHTML = mkRows([
        ['Total Fines Collected', '₹' + totalFines],
        ['Penalty Cases Recorded', finesLog.length],
        ['Average Fine per Case', avgFine],
        ['Daily Penalty Rate', '₹2.00 / day'],
        ['Standard Loan Tenure', '14 Calendar Days'],
    ]);
}
