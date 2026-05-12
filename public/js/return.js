
function populateReturnDropdowns() {
  const ms = document.getElementById('return-member');
  if (!ms) return;
  const ids = [...new Set(issued.map(i => i.memberId))];
  ms.innerHTML = '<option value="">-- Select Member --</option>' +
    members.filter(m => ids.includes(m.id))
           .map(m => `<option value="${m.id}">${m.name} (${m.id})</option>`).join('');
  const bs = document.getElementById('return-book');
  if (bs) bs.innerHTML = '<option value="">-- Select Book --</option>';
  const rd = document.getElementById('return-date');
  if (rd) rd.value = today();
  const fa = document.getElementById('fine-amount');
  if (fa) fa.value = '';
}

function populateReturnBooks() {
  const mId = document.getElementById('return-member').value;
  const bs  = document.getElementById('return-book');
  if (!bs) return;
  bs.innerHTML = '<option value="">-- Select Book --</option>' +
    issued.filter(i => i.memberId === mId)
          .map(i => `<option value="${i.id}">${i.bookTitle} (Due: ${i.dueDate})</option>`).join('');
  calculateFine();
}

function calculateFine() {
  const txId  = document.getElementById('return-book').value;
  const rDate = document.getElementById('return-date').value;
  const fa    = document.getElementById('fine-amount');
  if (!fa) return;
  if (!txId || !rDate) { fa.value = ''; return; }
  const tx   = issued.find(i => i.id === txId);
  if (!tx)  { fa.value = ''; return; }
  const days = daysBetween(tx.dueDate, rDate);
  const fine = days > 0 ? days * 2 : 0;
  fa.value = fine > 0 ? `₹${fine}  (${days} day${days>1?'s':''} overdue)` : '₹0 — No fine';
}

document.addEventListener('change', e => {
  if (e.target.id === 'return-book' || e.target.id === 'return-date') calculateFine();
});

async function returnBook() {
  const txId  = document.getElementById('return-book').value;
  const rDate = document.getElementById('return-date').value;
  if (!txId || !rDate) { showToast('Please select book and return date!', 'error'); return; }

  const txIdx = issued.findIndex(i => i.id == txId);
  if (txIdx === -1) { showToast('Transaction not found!', 'error'); return; }

  const tx   = issued[txIdx];
  const days = daysBetween(tx.dueDate, rDate);
  const fine = days > 0 ? days * 2 : 0;

  const res = await API.request('/api/returns', 'POST', {
      issuedId: tx.id,
      memberId: tx.memberId,
      memberName: tx.memberName,
      bookId: tx.bookId,
      bookTitle: tx.bookTitle,
      issueDate: tx.issueDate,
      returnDate: rDate,
      daysOverdue: days > 0 ? days : 0,
      fineAmount: fine
  });

  if (res) {
      showToast(fine > 0 ? `Book returned. Fine: ₹${fine}` : 'Book returned. No fine.', fine > 0 ? 'error' : 'success');
      await loadAllData();
      populateReturnDropdowns();
      renderReturnTable();
  }
}

function renderReturnTable() {
  const tb = document.getElementById('return-tbody');
  if (!tb) return;
  if (!returned.length) { tb.innerHTML = '<tr class="empty-row"><td colspan="6">No returns yet.</td></tr>'; return; }
  tb.innerHTML = [...returned].reverse().map((r, i) => `
    <tr>
      <td>${i+1}</td>
      <td>${r.memberName}</td>
      <td>${r.bookTitle}</td>
      <td>${r.issueDate}</td>
      <td>${r.returnDate}</td>
      <td>${r.finePaid > 0 ? `<span class="badge br">₹${r.finePaid}</span>` : '<span class="badge bg">₹0</span>'}</td>
    </tr>`).join('');
}

function renderFinesTable() {
  const tb = document.getElementById('fines-tbody');
  if (!tb) return;
  if (!finesLog.length) { tb.innerHTML = '<tr class="empty-row"><td colspan="6">No fines recorded yet.</td></tr>'; return; }
  tb.innerHTML = finesLog.map((f, i) => `
    <tr>
      <td>${i+1}</td>
      <td>${f.memberName}</td>
      <td>${f.bookTitle}</td>
      <td>${f.daysOverdue} day${f.daysOverdue>1?'s':''}</td>
      <td><strong>₹${f.fineAmount}</strong></td>
      <td><span class="badge bg">✅ Paid</span></td>
    </tr>`).join('');
}