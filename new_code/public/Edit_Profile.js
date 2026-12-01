let currentEmail = "";

async function loadEditProfile() {

    try {

        const response = await fetch('/api/profile');

        if (!response.ok) {
            throw new Error('Could not load profile.');
        }

        const profile = await response.json();
        if (profile.role !== 'job_seeker') {
        window.location.href = 'Employer_Profile.html';
        return;
        }

        // Fill in the form fields
        document.getElementById('firstName').value =
            profile.first_name || '';

        document.getElementById('lastName').value =
            profile.last_name || '';

        currentEmail = profile.email || '';
        document.getElementById('email').value = currentEmail;

        document.getElementById('number').value =
            profile.phone || '';

        document.getElementById('location').value =
            profile.location || '';

        document.getElementById('address').value =
            profile.address || '';

        document.getElementById('postalCode').value =
            profile.postal_code || '';

        document.getElementById('about').value =
            profile.about || '';

    } catch (error) {

        console.error('Error loading edit profile:', error);

        alert('Could not load your profile.');

    }

}

loadEditProfile();

const editForm = document.querySelector('.edit-form');

editForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    const firstName =
    document.getElementById('firstName').value.trim();

const lastName =
    document.getElementById('lastName').value.trim();

const phone =
    document.getElementById('number').value.trim();

const email =
    document.getElementById('email').value.trim();

const location =
    document.getElementById('location').value.trim();

const address =
    document.getElementById('address').value.trim();

const postalCode =
    document.getElementById('postalCode').value.trim();

const about =
    document.getElementById('about').value.trim();


// Name validation
const namePattern = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/;

if (
    firstName.length < 2 ||
    firstName.length > 50 ||
    !namePattern.test(firstName)
) {
    alert(
        "First name must contain only letters, spaces, hyphens, or apostrophes."
    );
    return;
}

if (
    lastName.length < 2 ||
    lastName.length > 50 ||
    !namePattern.test(lastName)
) {
    alert(
        "Last name must contain only letters, spaces, hyphens, or apostrophes."
    );
    return;
}


// Phone is optional. Check the format only when one is entered.
const phonePattern =
    /^(?:\+1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;

if (phone && !phonePattern.test(phone)) {
    alert(
        "Please enter a valid 10-digit phone number. " +
        "Example: 514-123-4567"
    );
    return;
}


// Keep the account's current email, including demo addresses.
// A new email still has to use a supported provider.
const emailPattern =
    /^[^\s@]+@(gmail\.com|hotmail\.com|outlook\.com|live\.com|msn\.com|yahoo\.com|icloud\.com|me\.com|proton\.me|protonmail\.com|aol\.com|mail\.com)$/i;

if (email.toLowerCase() !== currentEmail.toLowerCase() && !emailPattern.test(email)) {
    alert(
        "Please enter a valid email address using a supported email provider."
    );
    return;
}


// Location, address, and postal code are optional.
if (location && (location.length < 2 || location.length > 255)) {
    alert("Please enter a valid location.");
    return;
}

if (address.length > 255) {
    alert("Address must be 255 characters or less.");
    return;
}

if (postalCode.length > 20) {
    alert("Postal code must be 20 characters or less.");
    return;
}

// About validation


    try {

        const response = await fetch('/api/profile', {
            method: 'PUT',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                firstName: firstName,
                lastName: lastName,
                email: email,
                phone: phone,
                location: location,
                address: address,
                postalCode: postalCode,
                about: about
            })
        });

        const data = await response.json();

        if (response.ok) {

            alert('Profile updated successfully!');

            window.location.href = 'Profile.html';

        } else {

            alert(data.message);

        }

    } catch (error) {

        console.error('Profile update error:', error);

        alert('Could not connect to the server.');

    }

});

// Auto-format North American phone numbers as (XXX) XXX-XXXX
const phoneInputEl = document.getElementById('number');
if (phoneInputEl) {
    phoneInputEl.addEventListener('input', () => {
        const digits = phoneInputEl.value.replace(/\D/g, '').slice(0, 10);
        if (digits.length === 0) {
            phoneInputEl.value = '';
        } else if (digits.length <= 3) {
            phoneInputEl.value = `(${digits}`;
        } else if (digits.length <= 6) {
            phoneInputEl.value = `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
        } else {
            phoneInputEl.value = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
        }
    });
}

// Auto-format Canadian postal codes as A1A 1A1
const postalInputEl = document.getElementById('postalCode');
if (postalInputEl) {
    postalInputEl.addEventListener('input', () => {
        const clean = postalInputEl.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        postalInputEl.value = clean.length > 3 ? `${clean.slice(0, 3)} ${clean.slice(3)}` : clean;
    });
}

// Detect city and postal code via browser geolocation + OpenStreetMap Nominatim
const detectLocationBtn = document.getElementById('detect-location-btn');
if (detectLocationBtn) {
    detectLocationBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser.');
            return;
        }
        detectLocationBtn.disabled = true;
        detectLocationBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Detecting...';
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const { latitude, longitude } = pos.coords;
                    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`);
                    const data = await res.json();
                    const addr = data.address || {};
                    const city = addr.city || addr.town || addr.village || '';
                    const state = addr.state_code || addr.state || '';
                    const locStr = [city, state].filter(Boolean).join(', ');
                    if (locStr) document.getElementById('location').value = locStr;
                    if (addr.postcode && !document.getElementById('postalCode').value) {
                        document.getElementById('postalCode').value = addr.postcode.toUpperCase();
                    }
                } catch {
                    alert('Could not look up your city. Please enter it manually.');
                } finally {
                    detectLocationBtn.disabled = false;
                    detectLocationBtn.innerHTML = '<i class="bi bi-geo-alt"></i> Detect my city';
                }
            },
            () => {
                alert('Location permission was denied. Please enter your location manually.');
                detectLocationBtn.disabled = false;
                detectLocationBtn.innerHTML = '<i class="bi bi-geo-alt"></i> Detect my city';
            },
            { timeout: 8000 }
        );
    });
}
