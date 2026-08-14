const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const multer = require('multer');

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, path.join(__dirname, 'public/uploads/books')),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '_'))
});
const upload = multer({ storage });

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = 'super_secret_library_key'; 

app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    } else {
        res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Requested-With,Accept');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }
    next();
});
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const db = new sqlite3.Database('./library.sqlite', (err) => {
    if (err) console.error('Database opening error: ', err);
    else {
        console.log('Connected to SQLite database.');
        // Create tables
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                email TEXT UNIQUE,
                phone TEXT,
                password TEXT,
                role TEXT DEFAULT 'student'
            )`);
            db.run(`ALTER TABLE users ADD COLUMN phone TEXT`, () => {});
            db.run(`CREATE TABLE IF NOT EXISTS books (
                id TEXT PRIMARY KEY,
                title TEXT,
                author TEXT,
                isbn TEXT,
                genre TEXT,
                publisher TEXT,
                year INTEGER,
                copies INTEGER,
                available INTEGER,
                rack TEXT,
                desc TEXT
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS members (
                id TEXT PRIMARY KEY,
                name TEXT,
                email TEXT,
                phone TEXT,
                course TEXT,
                type TEXT,
                address TEXT
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS issued (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                memberId TEXT,
                memberName TEXT,
                bookId TEXT,
                bookTitle TEXT,
                issueDate TEXT,
                dueDate TEXT,
                status TEXT
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS returns (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                memberId TEXT,
                memberName TEXT,
                bookId TEXT,
                bookTitle TEXT,
                issueDate TEXT,
                returnDate TEXT,
                finePaid REAL
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS fines (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                memberId TEXT,
                memberName TEXT,
                bookId TEXT,
                bookTitle TEXT,
                daysOverdue INTEGER,
                fineAmount REAL
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS reservations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId INTEGER,
                userEmail TEXT,
                bookId TEXT,
                bookTitle TEXT,
                date TEXT,
                status TEXT DEFAULT 'Pending'
            )`);

            // Tables created. No dummy data will be added.
        });
    }
});

// Middleware for auth
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.sendStatus(401);
    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

function authorizeAdmin(req, res, next) {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    next();
}

// ---- AUTHENTICATION APIs ----
app.post('/api/register', async (req, res) => {
    const { name, email, phone, password, role } = req.body;
    const userRole = role === 'admin' ? 'admin' : 'student'; // Validate role
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run(`INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)`, 
            [name, email, phone || '', hashedPassword, userRole], function(err) {
            if (err) {
                if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already exists' });
                return res.status(500).json({ error: err.message });
            }
            
            // Automatically add student to Library Members table
            if (userRole === 'student') {
                const memberId = 'M' + String(this.lastID).padStart(3, '0');
                db.run(`INSERT INTO members (id, name, email, phone, type) VALUES (?, ?, ?, ?, 'Student')`, [memberId, name, email, phone || ''], (err2) => {
                    if (err2) console.error("Failed to auto-create member record:", err2);
                });
            }
            
            res.json({ message: 'User registered successfully!' });
        });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/login', (req, res) => {
    const { email, identifier, password } = req.body;
    const loginId = (identifier || email || '').trim();
    
    if (!loginId || !password) {
        return res.status(400).json({ error: 'Email/Phone and password are required' });
    }

    db.get(`SELECT * FROM users WHERE email = ? OR phone = ?`, [loginId, loginId], async (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(400).json({ error: 'User not found with this Email or Phone Number' });
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(400).json({ error: 'Invalid password' });
        
        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, SECRET_KEY, { expiresIn: '2h' });
        res.json({ token, name: user.name, role: user.role });
    });
});

// ---- BOOKS APIs ----
app.get('/api/books', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM books`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/upload', authenticateToken, authorizeAdmin, upload.single('image'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ imageUrl: '/uploads/books/' + req.file.filename });
});

app.post('/api/books', authenticateToken, authorizeAdmin, (req, res) => {
    const b = req.body;
    db.run(`INSERT OR REPLACE INTO books (id, title, author, isbn, genre, publisher, year, copies, available, rack, desc, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
    [b.id, b.title, b.author, b.isbn, b.genre, b.publisher, b.year, b.copies, b.available, b.rack, b.desc, b.image], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Book saved successfully' });
    });
});
app.delete('/api/books/:id', authenticateToken, authorizeAdmin, (req, res) => {
    db.run(`DELETE FROM books WHERE id = ?`, req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Book deleted' });
    });
});

// ---- MEMBERS APIs ----
app.get('/api/members', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM members`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/members', authenticateToken, authorizeAdmin, (req, res) => {
    const m = req.body;
    db.run(`INSERT OR REPLACE INTO members (id, name, email, phone, course, type, address) VALUES (?, ?, ?, ?, ?, ?, ?)`, 
    [m.id, m.name, m.email, m.phone, m.course, m.type, m.address], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Member saved successfully' });
    });
});

app.delete('/api/members/:id', authenticateToken, authorizeAdmin, (req, res) => {
    db.run(`DELETE FROM members WHERE id = ?`, req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Member deleted successfully' });
    });
});

// ---- ISSUE APIs ----
app.get('/api/issued', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM issued WHERE status = 'Issued'`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/issued', authenticateToken, authorizeAdmin, (req, res) => {
    const { memberId, memberName, bookId, bookTitle, issueDate, dueDate } = req.body;
    db.serialize(() => {
        db.run(`INSERT INTO issued (memberId, memberName, bookId, bookTitle, issueDate, dueDate, status) VALUES (?, ?, ?, ?, ?, ?, 'Issued')`, 
        [memberId, memberName, bookId, bookTitle, issueDate, dueDate]);
        db.run(`UPDATE books SET available = available - 1 WHERE id = ?`, [bookId], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: 'Book issued successfully' });
        });
    });
});

// ---- RETURN APIs ----
app.get('/api/returns', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM returns`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/returns', authenticateToken, authorizeAdmin, (req, res) => {
    const { issuedId, memberId, memberName, bookId, bookTitle, issueDate, returnDate, daysOverdue, fineAmount } = req.body;
    db.serialize(() => {
        // Mark as returned
        db.run(`UPDATE issued SET status = 'Returned' WHERE id = ?`, [issuedId]);
        // Update book availability
        db.run(`UPDATE books SET available = available + 1 WHERE id = ?`, [bookId]);
        // Log return
        db.run(`INSERT INTO returns (memberId, memberName, bookId, bookTitle, issueDate, returnDate, finePaid) VALUES (?, ?, ?, ?, ?, ?, ?)`, 
        [memberId, memberName, bookId, bookTitle, issueDate, returnDate, fineAmount]);
        // Log fine if applicable
        if (fineAmount > 0) {
            db.run(`INSERT INTO fines (memberId, memberName, bookId, bookTitle, daysOverdue, fineAmount) VALUES (?, ?, ?, ?, ?, ?)`, 
            [memberId, memberName, bookId, bookTitle, daysOverdue, fineAmount]);
        }
        res.json({ message: 'Book returned successfully' });
    });
});

// ---- FINES APIs ----
app.get('/api/fines', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM fines`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// ---- RESERVATIONS APIs ----
app.get('/api/reservations', authenticateToken, (req, res) => {
    const query = req.user.role === 'admin' 
        ? `SELECT * FROM reservations` 
        : `SELECT * FROM reservations WHERE userId = ?`;
    const params = req.user.role === 'admin' ? [] : [req.user.id];
    
    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});
app.post('/api/reservations', authenticateToken, (req, res) => {
    const { bookId, bookTitle } = req.body;
    const date = new Date().toISOString().split('T')[0];
    
    // Check if user already reserved this book and it's still pending
    db.get(`SELECT id FROM reservations WHERE userId = ? AND bookId = ? AND status = 'Pending'`, [req.user.id, bookId], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row) return res.status(400).json({ error: 'You have already reserved this book.' });
        
        db.run(`INSERT INTO reservations (userId, userEmail, bookId, bookTitle, date) VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, req.user.email, bookId, bookTitle, date], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: 'Book reserved successfully' });
        });
    });
});

app.put('/api/reservations/:id', authenticateToken, authorizeAdmin, (req, res) => {
    const { status } = req.body;
    db.run(`UPDATE reservations SET status = ? WHERE id = ?`, [status, req.params.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Reservation status updated' });
    });
});

// ---- PROFILE APIs ----
app.get('/api/profile', authenticateToken, (req, res) => {
    db.get(`SELECT * FROM members WHERE email = ?`, [req.user.email], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Profile not found' });
        res.json(row);
    });
});

app.put('/api/profile', authenticateToken, (req, res) => {
    const { name, phone, course, address } = req.body;
    db.serialize(() => {
        db.run(`UPDATE members SET name = ?, phone = ?, course = ?, address = ? WHERE email = ?`, 
            [name, phone, course, address, req.user.email]);
        db.run(`UPDATE users SET name = ? WHERE email = ?`, [name, req.user.email]);
        res.json({ message: 'Profile updated successfully' });
    });
});

app.post('/api/profile/password', authenticateToken, async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    try {
        db.get(`SELECT password FROM users WHERE id = ?`, [req.user.id], async (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(400).json({ error: 'User not found' });
            
            const validPassword = await bcrypt.compare(oldPassword, row.password);
            if (!validPassword) return res.status(400).json({ error: 'Incorrect old password' });
            
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            db.run(`UPDATE users SET password = ? WHERE id = ?`, [hashedPassword, req.user.id], function(err) {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ message: 'Password updated successfully' });
            });
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
