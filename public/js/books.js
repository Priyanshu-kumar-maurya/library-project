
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
}

function editBook(id) {
    const b = books.find(x => x.id === id); if (!b) return;
    document.getElementById('book-edit-id').value = id;
    document.getElementById('book-modal-title').textContent = 'Edit Book';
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
    if (!confirm('Delete this book?')) return;
    await API.request(`/api/books/${id}`, 'DELETE');
    showToast('Book deleted.', 'error');
    await loadAllData();
    renderBooks();
}

function renderBooks(list) {
    const arr = list || books;
    const container = document.getElementById('books-container');
    const userRole = localStorage.getItem('lms_role') || 'student';
    if (!container) return;
    
    if (userRole === 'admin') {
        let html = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Book Title / Author</th><th>ISBN</th><th>Genre</th>
                <th>Copies</th><th>Available</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody id="books-tbody">`;
            
        if (!arr.length) { 
            html += '<tr class="empty-row"><td colspan="8">No books found.</td></tr>'; 
        } else {
            html += arr.map((b, i) => {
                let thumb = b.image 
                    ? `<img src="${b.image}" style="width:40px;height:55px;object-fit:cover;border-radius:4px;box-shadow:0 2px 4px rgba(0,0,0,0.1);"/>`
                    : `<div style="width:40px;height:55px;background:#e2e8f0;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:20px;">📖</div>`;

                return `
                <tr>
                    <td>${i + 1}</td>
                    <td>
                        <div style="display:flex;align-items:center;gap:12px;">
                            ${thumb}
                            <div>
                                <div style="font-weight:bold;color:var(--navy);">${b.title}</div>
                                <div style="font-size:11px;color:#666;">by ${b.author}</div>
                            </div>
                        </div>
                    </td>
                    <td>${b.isbn || 'N/A'}</td>
                    <td><span class="badge ${b.genre === 'Fiction' ? 'by' : 'bb'}">${b.genre}</span></td>
                    <td>${b.copies}</td>
                    <td>${b.available}</td>
                    <td><span class="badge ${b.available > 0 ? 'bg' : 'br'}">${b.available > 0 ? 'Available' : 'Out of Stock'}</span></td>
                    <td class="admin-only">
                        <div class="action-btns">
                            <button class="btn btn-sm btn-edit" onclick="editBook('${b.id}')">✏️ Edit</button>
                            <button class="btn btn-sm btn-del"  onclick="deleteBook('${b.id}')">🗑️ Del</button>
                        </div>
                    </td>
                </tr>`;
            }).join('');
        }
        html += `</tbody></table></div>`;
        container.innerHTML = html;
    } else {
        let html = `<div class="books-grid">`;
        if (!arr.length) {
            html += `<div style="text-align:center;width:100%;padding:32px;grid-column:1/-1;">No books found.</div>`;
        } else {
            html += arr.map(b => {
                let actions = '';
                if (b.available === 0) {
                    actions = `<button class="btn btn-sm btn-gold" style="width:100%;justify-content:center;padding:10px;" onclick="reserveBook('${b.id}', '${b.title.replace(/'/g, "\\'")}')">📌 Reserve</button>`;
                } else {
                    actions = `<div style="text-align:center;font-size:12px;color:#27ae60;font-weight:bold;padding:10px;background:#e8f5e9;border-radius:4px;">✅ Available to issue</div>`;
                }
                
                const coverContent = b.image 
                    ? `<img src="${b.image}" alt="cover" style="width:100%;height:100%;object-fit:cover;"/>` 
                    : `<span class="book-card-icon">📖</span>`;
                
                return `
                <div class="book-card">
                    <div class="book-card-cover">
                        ${coverContent}
                    </div>
                    <div class="book-card-info">
                        <div class="book-card-title">${b.title}</div>
                        <div class="book-card-author">by ${b.author}</div>
                        <div class="book-card-meta">
                            <span class="badge bb">${b.genre}</span>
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
    }
}

function filterBooks() {
    const q = document.getElementById('book-search').value.toLowerCase();
    const g = document.getElementById('book-filter-genre').value;
    renderBooks(books.filter(b =>
        (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || (b.isbn || '').includes(q)) &&
        (!g || b.genre === g)
    ));
}