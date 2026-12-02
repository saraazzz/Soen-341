const byId = (id) => document.getElementById(id);
const editForm = document.querySelector('.company-edit-form');
const editMessage = byId('edit-message');
const imagePreview = byId('company-logo-preview');
const imageInput = byId('file-path');
const saveButton = editForm.querySelector('button[type="submit"]');
let profileLoaded = false;
let saving = false;

function showEditMessage(text, type = '') {
    editMessage.textContent = text;
    editMessage.hidden = !text;
    editMessage.className = 'profile-message' + (type ? ' is-' + type : '');
}

function checkEmployerAccess(response) {
    if (response.status === 401) {
        window.location.href = 'login.html';
        throw new Error('Your session has expired.');
    }
}

async function loadEmployerProfile() {
    showEditMessage('Loading your company profile...');
    byId('change-image').disabled = true;
    saveButton.disabled = true;
    try {
        const response = await fetch('/api/profile');
        checkEmployerAccess(response);
        if (!response.ok) throw new Error('Could not load your company profile.');
        const profile = await response.json();
        if (profile.role !== 'employer') {
            window.location.href = 'Profile.html';
            return;
        }

        byId('companyName').value = profile.company_name || '';
        byId('contactName').value = profile.contact_name || '';
        byId('email').value = profile.email || '';
        byId('number').value = profile.phone || '';
        byId('location').value = profile.location || '';
        byId('about').value = profile.about || '';
        imagePreview.src = profile.profile_picture || 'images/default.png';
        imagePreview.onerror = () => {
            imagePreview.onerror = null;
            imagePreview.src = 'images/default.png';
        };
        profileLoaded = true;
        byId('change-image').disabled = false;
        saveButton.disabled = false;
        showEditMessage('');
    } catch (error) {
        console.error('Error loading employer profile:', error);
        showEditMessage('Could not load your company profile. Please refresh to try again.', 'error');
    }
}

function clearFieldError(id) {
    const field = byId(id);
    field.removeAttribute('aria-invalid');
    byId(id + '-error').textContent = '';
}

function validateForm() {
    let valid = true;
    const requiredFields = [
        ['companyName', 'Enter your company name.'],
        ['contactName', "Enter the contact person's name."],
        ['email', 'Enter a valid email address.']
    ];

    requiredFields.forEach(([id, message]) => {
        const field = byId(id);
        const isEmpty = !field.value.trim();
        const isInvalidEmail = id === 'email' && !isEmpty && !field.checkValidity();
        const hasError = isEmpty || isInvalidEmail;
        if (hasError) {
            valid = false;
            field.setAttribute('aria-invalid', 'true');
            byId(id + '-error').textContent = message;
        } else {
            clearFieldError(id);
        }
    });

    return valid;
}

['companyName', 'contactName', 'email'].forEach(id => {
    byId(id).addEventListener('input', () => clearFieldError(id));
});

byId('change-image').addEventListener('click', () => imageInput.click());

imageInput.addEventListener('change', async () => {
    const file = imageInput.files?.[0];
    if (!file) return;
    const extension = file.name.split('.').pop().toLowerCase();
    if (!['png', 'jpg', 'jpeg', 'webp'].includes(extension)) {
        showEditMessage('Choose a PNG, JPG or WebP image.', 'error');
        imageInput.value = '';
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        showEditMessage('The image must be 5 MB or smaller.', 'error');
        imageInput.value = '';
        return;
    }

    const previousImage = imagePreview.src;
    const previewUrl = URL.createObjectURL(file);
    imagePreview.src = previewUrl;
    byId('change-image').disabled = true;
    showEditMessage('Uploading your company logo...');
    const formData = new FormData();
    formData.append('avatar', file);

    try {
        const response = await fetch('/api/profile/avatar', { method: 'POST', body: formData });
        checkEmployerAccess(response);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not upload the company logo.');
        imagePreview.src = data.profile_picture;
        showEditMessage('Company logo updated successfully.', 'success');
    } catch (error) {
        console.error('Company logo upload error:', error);
        imagePreview.src = previousImage;
        showEditMessage(error.message || 'Could not upload the company logo. Please try again.', 'error');
    } finally {
        URL.revokeObjectURL(previewUrl);
        imageInput.value = '';
        byId('change-image').disabled = false;
    }
});

editForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (saving || !profileLoaded) return;
    showEditMessage('');
    if (!validateForm()) {
        showEditMessage('Please review the highlighted fields.', 'error');
        const invalidField = editForm.querySelector('[aria-invalid="true"]');
        invalidField?.focus();
        return;
    }

    const profileData = {
        companyName: byId('companyName').value.trim(),
        contactName: byId('contactName').value.trim(),
        email: byId('email').value.trim(),
        phone: byId('number').value.trim(),
        location: byId('location').value.trim(),
        about: byId('about').value.trim()
    };

    saving = true;
    saveButton.disabled = true;
    saveButton.innerHTML = '<i class="bi bi-arrow-repeat" aria-hidden="true"></i> Saving...';
    showEditMessage('Saving your company profile...');
    try {
        const response = await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profileData)
        });
        checkEmployerAccess(response);
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Could not save your company profile.');
        showEditMessage(data.message || 'Company profile updated successfully.', 'success');
        window.setTimeout(() => {
            window.location.href = 'Employer_Profile.html';
        }, 1200);
    } catch (error) {
        console.error('Employer profile update error:', error);
        showEditMessage(error.message || 'Could not save your company profile. Please try again.', 'error');
    } finally {
        saving = false;
        saveButton.disabled = false;
        saveButton.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i> Save Changes';
    }
});

loadEmployerProfile();
