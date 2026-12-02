const byId = (id) => document.getElementById(id);
const profileMessage = byId('profile-message');
const companyLogo = byId('company-logo');
const avatarFile = byId('file-path');
const avatarMenu = byId('avatar-menu');

function showProfileMessage(text, type = '') {
    profileMessage.textContent = text;
    profileMessage.hidden = !text;
    profileMessage.className = 'profile-message' + (type ? ' is-' + type : '');
}

function displayValue(value, fallback = 'Not provided') {
    return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function checkEmployerAccess(response) {
    if (response.status === 401) {
        window.location.href = 'login.html';
        throw new Error('Your session has expired.');
    }
}

async function loadCompanyProfile() {
    showProfileMessage('Loading your company profile...');
    try {
        const response = await fetch('/api/profile');
        checkEmployerAccess(response);
        if (!response.ok) throw new Error('Could not load your company profile.');
        const profile = await response.json();
        if (profile.role !== 'employer') {
            window.location.href = 'Profile.html';
            return;
        }

        const company = displayValue(profile.company_name, 'Company name not provided');
        const contact = displayValue(profile.contact_name, 'Contact person not provided');
        const location = displayValue(profile.location);
        byId('profile-company').textContent = company;
        byId('profile-contact').textContent = contact;
        byId('profile-location').textContent = location;
        byId('detail-company').textContent = company;
        byId('detail-contact').textContent = contact;
        byId('detail-location').textContent = location;
        byId('profile-email').textContent = displayValue(profile.email, 'Email not provided');
        byId('profile-phone').textContent = displayValue(profile.phone);
        byId('profile-about').textContent = displayValue(profile.about, 'No company description has been added yet.');
        companyLogo.src = profile.profile_picture || 'images/default.png';
        companyLogo.onerror = () => {
            companyLogo.onerror = null;
            companyLogo.src = 'images/default.png';
        };
        showProfileMessage('');
    } catch (error) {
        console.error('Company profile loading error:', error);
        showProfileMessage('Could not load your company profile. Please refresh to try again.', 'error');
    }
}

byId('camera-btn').addEventListener('click', (event) => {
    event.stopPropagation();
    avatarMenu.hidden = !avatarMenu.hidden;
    byId('camera-btn').setAttribute('aria-expanded', String(!avatarMenu.hidden));
});

document.addEventListener('click', (event) => {
    if (!avatarMenu.contains(event.target) && !event.target.closest('#camera-btn')) {
        avatarMenu.hidden = true;
        byId('camera-btn').setAttribute('aria-expanded', 'false');
    }
});

byId('upload-photo-btn').addEventListener('click', () => {
    avatarMenu.hidden = true;
    byId('camera-btn').setAttribute('aria-expanded', 'false');
    avatarFile.click();
});

byId('delete-avatar-btn').addEventListener('click', async () => {
    avatarMenu.hidden = true;
    byId('camera-btn').setAttribute('aria-expanded', 'false');
    if (!window.confirm('Remove the company logo?')) return;

    try {
        const response = await fetch('/api/profile/avatar', { method: 'DELETE' });
        checkEmployerAccess(response);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not remove the company logo.');
        companyLogo.src = data.profile_picture || 'images/default.png';
        showProfileMessage('Company logo removed.', 'success');
    } catch (error) {
        console.error('Company logo removal error:', error);
        showProfileMessage(error.message || 'Could not remove the company logo. Please try again.', 'error');
    }
});

avatarFile.addEventListener('change', async () => {
    const file = avatarFile.files?.[0];
    if (!file) return;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!['png', 'jpg', 'jpeg', 'webp'].includes(extension)) {
        showProfileMessage('Choose a PNG, JPG or WebP image.', 'error');
        avatarFile.value = '';
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        showProfileMessage('The image must be 5 MB or smaller.', 'error');
        avatarFile.value = '';
        return;
    }

    const previousImage = companyLogo.src;
    const previewUrl = URL.createObjectURL(file);
    companyLogo.src = previewUrl;
    showProfileMessage('Uploading your company logo...');
    const formData = new FormData();
    formData.append('avatar', file);

    try {
        const response = await fetch('/api/profile/avatar', { method: 'POST', body: formData });
        checkEmployerAccess(response);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not upload the company logo.');
        companyLogo.src = data.profile_picture;
        showProfileMessage('Company logo updated successfully.', 'success');
    } catch (error) {
        console.error('Company logo upload error:', error);
        companyLogo.src = previousImage;
        showProfileMessage(error.message || 'Could not upload the company logo. Please try again.', 'error');
    } finally {
        URL.revokeObjectURL(previewUrl);
        avatarFile.value = '';
    }
});

loadCompanyProfile();
