
function populateIssueDropdowns() {
    const ms = document.getElementById('issue-member');
    const bs = document.getElementById('issue-book');
    if (!ms || !bs) return;
    ms.innerHTML = '<option value="">-- Select Member --</option>' +
        members.map(m => `<option value="${m.id}">${m.name} (${m.id})</option>`).join('');
    bs.innerHTML = '<option value="">-- Select Book --</option>' +
        books.filter(b => b.available > 0)
            .map(b => `<option value="${b.id}">${b.title} [${b.available} available]</option>`).join('');
}

async function issueBook() {
    const mId = document.getElementById('issue-member').value;
    const bId = document.getElementById('issue-book').value;
    const iDate = document.getElementById('issue-date').value;
    const dDate = document.getElementById('due-date').value;

    if (!mId || !bId || !iDate || !dDate) { showToast('Please fill all fields!', 'error'); return; }

    if (issued.find(i => i.memberId === mId && i.bookId === bId)) {
        showToast('This member already has this book!', 'error'); return;
    }

    const member = members.find(m => m.id === mId);
    const book = books.find(b => b.id === bId);

    const res = await API.request('/api/issued', 'POST', {
        memberId: mId, memberName: member.name,
        bookId: bId, bookTitle: book.title, issueDate: iDate, dueDate: dDate
    });

    if (res) {
        showToast(`"${book.title}" issued to ${member.name}!`, 'success');
        await loadAllData();
        populateIssueDropdowns();
        renderIssuedTable();
    }
}

function renderIssuedTable() {
    const tb = document.getElementById('issued-tbody');
    if (!tb) return;
    if (!issued.length) { tb.innerHTML = '<tr class="empty-row"><td colspan="6">No books currently issued.</td></tr>'; return; }
    const td = today();
    tb.innerHTML = issued.map((t, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${t.memberName}</td>
      <td>${t.bookTitle}</td>
      <td>${t.issueDate}</td>
      <td>${t.dueDate}</td>
      <td>${t.dueDate < td ? '<span class="badge br">⚠️ Overdue</span>' : '<span class="badge bg">✅ On Time</span>'}</td>
    </tr>`).join('');
}