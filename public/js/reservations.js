
async function reserveBook(bookId, bookTitle) {
    if (!confirm(`Are you sure you want to reserve "${bookTitle}"?`)) return;
    
    try {
        const res = await API.request('/api/reservations', 'POST', { bookId, bookTitle });
        if (res && res.message) {
            showToast(res.message, 'success');
            await loadAllData();
            if (document.getElementById('page-reservations').classList.contains('active')) {
                renderReservations();
            }
        } else if (res && res.error) {
            showToast(res.error, 'error');
        } else {
            showToast('Failed to reserve book', 'error');
        }
    } catch (e) {
        showToast('Error connecting to server', 'error');
    }
}

function renderReservations() {
    const cont = document.getElementById('reservations-tbody');
    if (!cont) return;
    
    if (!reservations || !reservations.length) {
        cont.innerHTML = '<tr class="empty-row"><td colspan="6">No reservations found.</td></tr>';
        return;
    }
    
    cont.innerHTML = reservations.map((r, i) => {
        let actionBtns = '';
        if (r.status === 'Pending') {
            actionBtns = `
                <button class="btn btn-sm btn-navy" onclick="updateReservationStatus('${r.id}', 'Fulfilled')">✅ Fulfill</button>
                <button class="btn btn-sm btn-del" onclick="updateReservationStatus('${r.id}', 'Canceled')">❌ Cancel</button>
            `;
        } else {
            actionBtns = `<span style="font-size:12px;color:#888;">No actions</span>`;
        }

        return `
        <tr>
            <td>${i + 1}</td>
            <td>${r.userEmail || r.userId}</td>
            <td>${r.bookTitle}</td>
            <td>${r.date}</td>
            <td><span class="badge ${r.status === 'Pending' ? 'bb' : (r.status === 'Fulfilled' ? 'bg' : 'br')}">${r.status}</span></td>
            <td class="admin-only"><div class="action-btns">${actionBtns}</div></td>
        </tr>
        `;
    }).join('');
}

async function updateReservationStatus(id, status) {
    if (!confirm(`Are you sure you want to mark this reservation as ${status}?`)) return;
    try {
        const res = await API.request('/api/reservations/' + id, 'PUT', { status });
        if (res && res.message) {
            showToast(res.message, 'success');
            await loadAllData();
            renderReservations();
        } else {
            showToast('Failed to update status', 'error');
        }
    } catch (e) {
        showToast('Error connecting to server', 'error');
    }
}
