
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const API_BASE = isLocal ? '' : 'https://library-backend-XXXX.onrender.com';

const API = {
    get headers() {
        return {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + localStorage.getItem('lms_token')
        };
    },
    async request(path, method = 'GET', body = null) {
        const url = API_BASE + path;
        const options = { method, headers: this.headers };
        if (body) options.body = JSON.stringify(body);
        try {
            const res = await fetch(url, options);
            if (res.status === 401 || res.status === 403) {
                localStorage.removeItem('lms_token');
                window.location.href = 'login.html';
                return null;
            }
            return await res.json();
        } catch (e) {
            console.error("API Error:", e);
            showToast("Server connection error!", "error");
            return null;
        }
    }
};

let books = [];
let members = [];
let issued = [];
let returned = [];
let finesLog = [];let reservations = [];

async function loadAllData() {
    books = await API.request('/api/books') || [];
    members = await API.request('/api/members') || [];
    issued = await API.request('/api/issued') || [];
    returned = await API.request('/api/returns') || [];
    finesLog = await API.request('/api/fines') || [];
    reservations = await API.request('/api/reservations') || [];
}