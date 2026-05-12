const fs = require('fs');
const path = require('path');

const files = [
    'server.js',
    'public/index.html',
    'public/login.html',
    'public/register.html',
    'public/css/style.css',
    'public/js/app.js',
    'public/js/books.js',
    'public/js/members.js',
    'public/js/issue.js',
    'public/js/return.js',
    'public/js/fines.js',
    'public/js/reports.js',
    'public/js/profile.js',
    'public/js/reservations.js',
    'public/js/db.js'
];

let output = 'LIBRARY MANAGEMENT SYSTEM — SOURCE CODE APPENDIX\n';
output += 'Student: Priyanshu Kumar Maurya | Roll No: 24736108322\n';
output += 'University: Veer Bahadur Singh Purvanchal University, Jaunpur\n';
output += 'Session: 2024-2026 | BCA 6th Semester\n\n';

files.forEach(f => {
    if (fs.existsSync(f)) {
        output += '\n========================================================================\n';
        output += 'FILE: ' + f + '\n';
        output += '========================================================================\n\n';
        output += fs.readFileSync(f, 'utf8');
        output += '\n';
    }
});

fs.writeFileSync('Source_Code_Appendix.txt', output, 'utf8');
console.log('Source code appendix generated successfully!');
