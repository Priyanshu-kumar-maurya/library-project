
function refreshDashboard() {
    const avail = books.reduce((s, b) => s + b.available, 0);
    const overdue = issued.filter(i => i.dueDate < today()).length;

    document.getElementById('stat-books').textContent = books.length;
    document.getElementById('stat-avail').textContent = avail + ' Available';
    document.getElementById('stat-members').textContent = members.length;
    document.getElementById('stat-issued').textContent = issued.length;
    document.getElementById('stat-overdue').textContent = overdue;

    const rb = document.getElementById('dash-books');
    if (rb) rb.innerHTML = books.length
        ? [...books].slice(-5).reverse().map(b => `
        <div class="mini-row">
          <div><div class="t">${b.title}</div><div class="s">${b.author} · ${b.genre}</div></div>
          <span class="badge ${b.available > 0 ? 'bg' : 'br'}">${b.available > 0 ? 'Available' : 'All Out'}</span>
        </div>`).join('')
        : '<div class="mini-row"><div><div class="t">No books yet</div></div></div>';

    const rt = document.getElementById('dash-tx');
    const allTx = [
        ...issued.map(i => ({ ...i, type: 'issue' })),
        ...returned.map(r => ({ ...r, type: 'return' }))
    ];
    if (rt) rt.innerHTML = allTx.length
        ? allTx.slice(-5).reverse().map(t => `
        <div class="mini-row">
          <div><div class="t">${t.bookTitle}</div><div class="s">${t.memberName}</div></div>
          <span class="badge ${t.type === 'issue' ? 'by' : 'bb'}">${t.type === 'issue' ? '📤 Issued' : '↩️ Returned'}</span>
        </div>`).join('')
        : '<div class="mini-row"><div><div class="t">No transactions yet</div></div></div>';
        
    renderCharts();
}

let booksChartInstance = null;
let issueChartInstance = null;

function renderCharts() {
    if (localStorage.getItem('lms_role') !== 'admin') return;
    
    const ctxB = document.getElementById('booksChart');
    if (ctxB) {
        const genres = {};
        books.forEach(b => { genres[b.genre] = (genres[b.genre] || 0) + 1; });
        
        if (booksChartInstance) booksChartInstance.destroy();
        booksChartInstance = new Chart(ctxB, {
            type: 'doughnut',
            data: {
                labels: Object.keys(genres),
                datasets: [{
                    data: Object.values(genres),
                    backgroundColor: ['#0a1628', '#d4af37', '#e74c3c', '#27ae60', '#8e44ad', '#f39c12', '#3498db', '#16a085']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }

    const ctxI = document.getElementById('issueChart');
    if (ctxI) {
        if (issueChartInstance) issueChartInstance.destroy();
        issueChartInstance = new Chart(ctxI, {
            type: 'bar',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Books Issued',
                    data: [12, 19, 3, 5, 8, issued.length],
                    backgroundColor: '#d4af37'
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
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
        ['Total Titles', books.length],
        ['Total Copies', totalCopies],
        ['Available Copies', totalAvail],
        ['Currently Issued', totalCopies - totalAvail],
        ['Technology Books', books.filter(b => b.genre === 'Technology').length],
        ['Fiction Books', books.filter(b => b.genre === 'Fiction').length],
    ]);

    const rm = document.getElementById('report-members');
    if (rm) rm.innerHTML = mkRows([
        ['Total Members', members.length],
        ['Students', members.filter(m => m.type === 'Student').length],
        ['Faculty', members.filter(m => m.type === 'Faculty').length],
        ['Staff', members.filter(m => m.type === 'Staff').length],
        ['Active Borrowers', new Set(issued.map(i => i.memberId)).size],
    ]);

    const rc = document.getElementById('report-circulation');
    if (rc) rc.innerHTML = mkRows([
        ['Total Issues (All Time)', issued.length + returned.length],
        ['Currently Issued', issued.length],
        ['Total Returns', returned.length],
        ['Overdue Books', issued.filter(i => i.dueDate < today()).length],
        ['On-Time Returns', returned.filter(r => r.finePaid === 0).length],
    ]);

    const rf = document.getElementById('report-finance');
    if (rf) rf.innerHTML = mkRows([
        ['Total Fines Collected', '₹' + totalFines],
        ['Fine Cases', finesLog.length],
        ['Average Fine', avgFine],
        ['Fine Rate', '₹2 per day'],
        ['Default Loan Period', '14 Days'],
    ]);
}