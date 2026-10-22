// ============================================
// Library Members Management
// ============================================

function clearMemberForm() {
    ['member-name', 'member-email', 'member-phone', 'member-course', 'member-address']
        .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
}

async function saveMember() {
    const name = document.getElementById('member-name').value.trim();
    if (!name) { showToast('Member name is required!', 'error'); return; }

    const editId = document.getElementById('member-edit-id').value;
    let newMember = {};
    if (editId) {
        const idx = members.findIndex(m => m.id === editId);
        if (idx > -1) {
            newMember = {
                ...members[idx], name,
                email: document.getElementById('member-email').value.trim(),
                phone: document.getElementById('member-phone').value.trim(),
                course: document.getElementById('member-course').value.trim(),
                type: document.getElementById('member-type').value,
                address: document.getElementById('member-address').value.trim()
            };
        }
    } else {
        newMember = {
            id: document.getElementById('member-id-field').value || 'M' + String(members.length + 1).padStart(3, '0'),
            name,
            email: document.getElementById('member-email').value.trim(),
            phone: document.getElementById('member-phone').value.trim(),
            course: document.getElementById('member-course').value.trim(),
            type: document.getElementById('member-type').value,
            address: document.getElementById('member-address').value.trim()
        };
    }
    
    await API.request('/api/members', 'POST', newMember);
    showToast(editId ? 'Member updated successfully!' : 'Member added successfully!', 'success');
    closeModal('member-modal');
    await loadAllData();
    renderMembers();
    refreshDashboard();
}

function editMember(id) {
    const m = members.find(x => x.id === id); if (!m) return;
    document.getElementById('member-edit-id').value = id;
    document.getElementById('member-modal-title').textContent = 'Edit Member Details';
    document.getElementById('member-id-field').value = m.id;
    document.getElementById('member-name').value = m.name;
    document.getElementById('member-email').value = m.email || '';
    document.getElementById('member-phone').value = m.phone || '';
    document.getElementById('member-course').value = m.course || '';
    document.getElementById('member-type').value = m.type || 'Student';
    document.getElementById('member-address').value = m.address || '';
    openModal('member-modal');
}

async function deleteMember(id) {
    if (!confirm('Are you sure you want to delete this member?')) return;
    try {
        await API.request('/api/members/' + id, 'DELETE');
        showToast('Member deleted successfully', 'success');
        await loadAllData();
        renderMembers();
        refreshDashboard();
    } catch (err) {
        showToast(err.message || 'Failed to delete member', 'error');
    }
}

function renderMembers(list) {
    const arr = list || members;
    const cont = document.getElementById('member-cards');
    if (!cont) return;
    if (!arr.length) {
        cont.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:48px 20px;color:var(--text-muted);font-style:italic;">No members found matching criteria.</div>';
        return;
    }
    cont.innerHTML = arr.map(m => {
        const initials = m.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'M';
        const activeBooks = issued.filter(i => i.memberId === m.id).length;
        const typeBadge = m.type === 'Faculty' ? 'bg' : (m.type === 'Staff' ? 'by' : 'bb');
        
        return `
      <div class="member-card">
        <div class="member-card-header">
            <div class="member-avatar">${initials}</div>
            <div>
                <div class="member-name">${m.name}</div>
                <div class="member-sub">
                    <span style="font-family:monospace;font-size:11px;color:var(--text-secondary);">${m.id}</span>
                    <span class="badge ${typeBadge}">${m.type}</span>
                </div>
            </div>
        </div>
        <div class="member-sub">📱 ${m.phone || 'No phone recorded'}</div>
        <div class="member-sub">✉️ ${m.email || 'No email recorded'}</div>
        <div class="member-sub">🎓 ${m.course || 'General Membership'}</div>
        <div class="member-sub" style="margin-top:8px;">
            <span class="badge ${activeBooks > 0 ? 'by' : 'bg'}">📚 ${activeBooks} active loan${activeBooks === 1 ? '' : 's'}</span>
        </div>
        <div class="member-btns">
          <button class="btn btn-sm btn-edit" onclick="editMember('${m.id}')">✏️ Edit</button>
          <button class="btn btn-sm btn-del" onclick="deleteMember('${m.id}')">🗑️ Del</button>
        </div>
      </div>`;
    }).join('');
}

function filterMembers() {
    const q = document.getElementById('member-search').value.toLowerCase().trim();
    renderMembers(members.filter(m =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q) ||
        (m.phone || '').includes(q) ||
        (m.id || '').toLowerCase().includes(q)
    ));
}
