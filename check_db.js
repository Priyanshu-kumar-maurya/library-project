const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./library.sqlite');

db.serialize(() => {
    db.all("SELECT * FROM users", (err, users) => {
        console.log("USERS:", users.length, users);
        db.all("SELECT * FROM members", (err, members) => {
            console.log("MEMBERS:", members.length, members);
        });
    });
});
