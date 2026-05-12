const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./library.sqlite');

db.serialize(() => {
    db.run("ALTER TABLE books ADD COLUMN image TEXT;", (err) => {
        if (err) {
            console.error(err.message);
        } else {
            console.log("Column added successfully!");
        }
    });
});
