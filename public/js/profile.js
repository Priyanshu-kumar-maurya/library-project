
async function loadProfileDetails() {
    try {
        const profile = await API.request('/api/profile');
        if (profile) {
            document.getElementById('profile-name').value = profile.name || '';
            document.getElementById('profile-phone').value = profile.phone || '';
            document.getElementById('profile-course').value = profile.course || '';
            document.getElementById('profile-address').value = profile.address || '';
        }
    } catch (e) {
        console.error('Failed to load profile details', e);
    }
}

async function updateProfileDetails() {
    const name = document.getElementById('profile-name').value;
    const phone = document.getElementById('profile-phone').value;
    const course = document.getElementById('profile-course').value;
    const address = document.getElementById('profile-address').value;
    
    if (!name) { showToast('Name is required', 'error'); return; }
    
    try {
        const res = await API.request('/api/profile', 'PUT', { name, phone, course, address });
        if (res && res.message) {
            showToast(res.message, 'success');
        } else {
            showToast('Failed to update details', 'error');
        }
    } catch (e) {
        showToast('Error connecting to server', 'error');
    }
}

async function updatePassword() {
    const oldPass = document.getElementById('profile-old-pass').value;
    const newPass = document.getElementById('profile-new-pass').value;
    
    if (!oldPass) {
        showToast('Please enter your old password', 'error');
        return;
    }
    if (!newPass) {
        showToast('Please enter a new password', 'error');
        return;
    }
    
    try {
        const res = await API.request('/api/profile/password', 'POST', { oldPassword: oldPass, newPassword: newPass });
        if (res && res.message) {
            showToast(res.message, 'success');
            document.getElementById('profile-old-pass').value = '';
            document.getElementById('profile-new-pass').value = '';
        } else if (res && res.error) {
            showToast(res.error, 'error');
        } else {
            showToast('Failed to update password', 'error');
        }
    } catch (e) {
        showToast('Error connecting to server', 'error');
    }
}
