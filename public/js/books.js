// ============================================
// Book Catalog Management — Views, Search & CRUD
// ============================================

let currentBookView = localStorage.getItem('lms_book_view') || 'grid';
let activeGenreFilter = '';

function switchBookView(mode) {
    currentBookView = mode;
    localStorage.setItem('lms_book_view', mode);
    
    const btnGrid = document.getElementById('btn-view-grid');
    const btnTable = document.getElementById('btn-view-table');
    if (btnGrid && btnTable) {
        if (mode === 'grid') {
            btnGrid.className = 'btn btn-sm btn-edit';
            btnTable.className = 'btn btn-sm btn-cancel';
        } else {
            btnGrid.className = 'btn btn-sm btn-cancel';
            btnTable.className = 'btn btn-sm btn-edit';
        }
    }
    renderBooks();
}

function setGenreFilter(genre) {
    activeGenreFilter = genre;
    document.querySelectorAll('#genre-pills .filter-pill').forEach(pill => {
        if ((genre === '' && pill.textContent.trim() === 'All Genres') || pill.textContent.trim() === genre) {
            pill.classList.add('active');
        } else {
            pill.classList.remove('active');
        }
    });
    const filterSelect = document.getElementById('book-filter-genre');
    if (filterSelect) filterSelect.value = genre;
    filterBooks();
}

function clearBookForm() {
    ['book-title', 'book-author', 'book-isbn', 'book-publisher', 'book-rack', 'book-desc', 'book-image']
        .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    document.getElementById('book-genre').value = '';
    document.getElementById('book-year').value = '';
    document.getElementById('book-copies').value = '';
}

async function saveBook() {
    const title = document.getElementById('book-title').value.trim();
    const author = document.getElementById('book-author').value.trim();
    const genre = document.getElementById('book-genre').value;
    const copies = parseInt(document.getElementById('book-copies').value) || 0;

    if (!title) { showToast('Book title is required!', 'error'); return; }
    if (!author) { showToast('Author name is required!', 'error'); return; }
    if (!genre) { showToast('Please select a genre!', 'error'); return; }
    if (!copies) { showToast('Number of copies required!', 'error'); return; }

    const editId = document.getElementById('book-edit-id').value;
    let imageUrl = '';
    
    const imageFile = document.getElementById('book-image').files[0];
    if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        try {
            const token = localStorage.getItem('lms_token');
            const res = await fetch('/api/upload', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + token },
                body: formData
            });
            const data = await res.json();
            if (data.imageUrl) imageUrl = data.imageUrl;
        } catch (e) {
            console.error('Image upload failed', e);
        }
    }

    let newBook = {};
    if (editId) {
        const idx = books.findIndex(b => b.id === editId);
        if (idx > -1) {
            const diff = copies - books[idx].copies;
            newBook = {
                ...books[idx], title, author, genre, copies,
                available: Math.max(0, books[idx].available + diff),
                isbn: document.getElementById('book-isbn').value.trim(),
                publisher: document.getElementById('book-publisher').value.trim(),
                year: document.getElementById('book-year').value,
                rack: document.getElementById('book-rack').value.trim(),
                desc: document.getElementById('book-desc').value.trim()
            };
            if (imageUrl) newBook.image = imageUrl;
        }
    } else {
        newBook = {
            id: 'B' + String(books.length + 1).padStart(3, '0'),
            title, author, genre, copies, available: copies,
            isbn: document.getElementById('book-isbn').value.trim(),
            publisher: document.getElementById('book-publisher').value.trim(),
            year: document.getElementById('book-year').value,
            rack: document.getElementById('book-rack').value.trim(),
            desc: document.getElementById('book-desc').value.trim(),
            image: imageUrl
        };
    }
    
    await API.request('/api/books', 'POST', newBook);
    showToast(editId ? 'Book updated successfully!' : 'Book added successfully!', 'success');
    closeModal('book-modal');
    await loadAllData();
    renderBooks();
    refreshDashboard();
}

function editBook(id) {
    const b = books.find(x => x.id === id); if (!b) return;
    document.getElementById('book-edit-id').value = id;
    document.getElementById('book-modal-title').textContent = 'Edit Book Details';
    document.getElementById('book-title').value = b.title;
    document.getElementById('book-author').value = b.author;
    document.getElementById('book-isbn').value = b.isbn || '';
    document.getElementById('book-genre').value = b.genre;
    document.getElementById('book-publisher').value = b.publisher || '';
    document.getElementById('book-year').value = b.year || '';
    document.getElementById('book-copies').value = b.copies;
    document.getElementById('book-rack').value = b.rack || '';
    document.getElementById('book-desc').value = b.desc || '';
    openModal('book-modal');
}

async function deleteBook(id) {
    if (!confirm('Are you sure you want to delete this book?')) return;
    await API.request(`/api/books/${id}`, 'DELETE');
    showToast('Book deleted successfully.', 'error');
    await loadAllData();
    renderBooks();
    refreshDashboard();
}

function getGenreBadgeClass(genre) {
    switch (genre) {
        case 'Technology': return 'b-cyan';
        case 'Fiction': return 'bb';
        case 'Science': return 'bg';
        case 'History': return 'by';
        default: return 'bb';
    }
}

function renderBooks(list) {
    const arr = list || books;
    const container = document.getElementById('books-container');
    const userRole = localStorage.getItem('lms_role') || 'student';
    if (!container) return;

    if (currentBookView === 'grid') {
        let html = `<div class="books-grid">`;
        if (!arr.length) {
            html += `<div style="text-align:center;width:100%;padding:48px 20px;grid-column:1/-1;color:var(--text-muted);font-style:italic;">No books found matching criteria.</div>`;
        } else {
            html += arr.map(b => {
                const badgeClass = getGenreBadgeClass(b.genre);
                const isAvail = b.available > 0;
                const statusBadge = isAvail
                    ? `<span class="badge bg">🟢 ${b.available} Available</span>`
                    : `<span class="badge br">🔴 Out of Stock</span>`;
                
                const coverContent = b.image 
                    ? `<img src="${b.image}" alt="${b.title}" loading="lazy"/>` 
                    : `<span class="book-card-icon">📖</span>`;
                
                let actions = '';
                if (userRole === 'admin') {
                    actions = `
                    <div class="action-btns" style="justify-content:space-between;">
                        <button class="btn btn-sm btn-edit" onclick="editBook('${b.id}')">✏️ Edit</button>
                        <button class="btn btn-sm btn-del" onclick="deleteBook('${b.id}')">🗑️ Del</button>
                    </div>`;
                } else {
                    if (!isAvail) {
                        actions = `<button class="btn btn-sm btn-gold" style="width:100%;" onclick="reserveBook('${b.id}', '${b.title.replace(/'/g, "\\'")}')">📌 Reserve This Book</button>`;
                    } else {
                        actions = `<div style="text-align:center;font-size:12px;color:var(--emerald);font-weight:600;padding:6px;background:rgba(16,185,129,0.1);border-radius:var(--radius-xs);">✅ Available for Borrowing</div>`;
                    }
                }

                return `
                <div class="book-card">
                    <div class="book-card-cover">
                        ${coverContent}
                    </div>
                    <div class="book-card-info">
                        <div class="book-card-meta">
                            <span class="badge ${badgeClass}">${b.genre}</span>
                            ${statusBadge}
                        </div>
                        <div class="book-card-title" title="${b.title}">${b.title}</div>
                        <div class="book-card-author">by ${b.author}</div>
                        <div style="display:flex;align-items:center;gap:6px;margin-bottom:12px;flex-wrap:wrap;">
                            ${b.isbn ? `<span class="rack-tag">ISBN: ${b.isbn}</span>` : ''}
                            ${b.rack ? `<span class="rack-tag">📍 Rack ${b.rack}</span>` : ''}
                        </div>
                        <div class="book-card-actions">
                            ${actions}
                        </div>
                    </div>
                </div>`;
            }).join('');
        }
        html += `</div>`;
        container.innerHTML = html;
    } else {
        // Table View
        let html = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Book Details</th><th>ISBN</th><th>Genre</th>
                <th>Copies</th><th>Available</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody id="books-tbody">`;
            
        if (!arr.length) { 
            html += '<tr class="empty-row"><td colspan="8">No books found matching criteria.</td></tr>'; 
        } else {
            html += arr.map((b, i) => {
                let thumb = b.image 
                    ? `<img src="${b.image}" style="width:38px;height:52px;object-fit:cover;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,0.4);"/>`
                    : `<div style="width:38px;height:52px;background:rgba(255,255,255,0.06);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:1.4rem;">📖</div>`;

                let actionHtml = '';
                if (userRole === 'admin') {
                    actionHtml = `
                    <div class="action-btns">
                        <button class="btn btn-sm btn-edit" onclick="editBook('${b.id}')">✏️ Edit</button>
                        <button class="btn btn-sm btn-del" onclick="deleteBook('${b.id}')">🗑️ Del</button>
                    </div>`;
                } else {
                    if (b.available === 0) {
                        actionHtml = `<button class="btn btn-sm btn-gold" onclick="reserveBook('${b.id}', '${b.title.replace(/'/g, "\\'")}')">📌 Reserve</button>`;
                    } else {
                        actionHtml = `<span style="font-size:12px;color:var(--emerald);font-weight:600;">Available</span>`;
                    }
                }

                return `
                <tr>
                    <td>${i + 1}</td>
                    <td>
                        <div style="display:flex;align-items:center;gap:12px;">
                            ${thumb}
                            <div>
                                <div class="book-title">${b.title}</div>
                                <div class="book-author">by ${b.author}</div>
                            </div>
                        </div>
                    </td>
                    <td><span style="font-family:monospace;font-size:12px;color:var(--text-secondary);">${b.isbn || '—'}</span></td>
                    <td><span class="badge ${getGenreBadgeClass(b.genre)}">${b.genre}</span></td>
                    <td><strong>${b.copies}</strong></td>
                    <td><strong style="color:${b.available > 0 ? 'var(--emerald)' : 'var(--rose)'}">${b.available}</strong></td>
                    <td><span class="badge ${b.available > 0 ? 'bg' : 'br'}">${b.available > 0 ? 'In Stock' : 'Out of Stock'}</span></td>
                    <td>${actionHtml}</td>
                </tr>`;
            }).join('');
        }
        html += `</tbody></table></div>`;
        container.innerHTML = html;
    }
}

function filterBooks() {
    const q = document.getElementById('book-search').value.toLowerCase().trim();
    const g = activeGenreFilter || document.getElementById('book-filter-genre').value;
    
    renderBooks(books.filter(b =>
        (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || (b.isbn || '').toLowerCase().includes(q)) &&
        (!g || b.genre === g)
    ));
}
