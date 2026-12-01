const registrationForm = document.querySelector('.auth-form');
const registrationPassword = document.getElementById('password');
const registrationConfirmation = document.getElementById('confirmPassword');
const passwordMatch = document.getElementById('password-match');
const registrationSubmit = registrationForm.querySelector('.auth-submit');
const registrationSubmitLabel = registrationSubmit.querySelector('.auth-submit-label');
const passwordRules = {
    length: /^.{8,}$/,
    uppercase: /[A-Z]/,
    lowercase: /[a-z]/,
    number: /\d/
};
const passwordRuleItems = registrationForm.querySelectorAll('[data-password-rule]');
const passwordToggles = registrationForm.querySelectorAll('.auth-password-toggle');
let confirmationEdited = false;

function setRegistrationPending(pending) {
    registrationSubmit.disabled = pending;
    registrationSubmitLabel.textContent = pending ? 'Creating account…' : 'Create account';
    registrationForm.setAttribute('aria-busy', String(pending));
}

function updatePasswordFeedback() {
    for (const item of passwordRuleItems) {
        const met = passwordRules[item.dataset.passwordRule].test(registrationPassword.value);
        item.classList.toggle('is-met', met);
        item.lastElementChild.textContent = met ? ', met' : ', unmet';
    }

    const mismatch = confirmationEdited && registrationConfirmation.value !== ''
        && registrationConfirmation.value !== registrationPassword.value;

    if (mismatch) {
        registrationConfirmation.setAttribute('aria-invalid', 'true');
    } else {
        registrationConfirmation.removeAttribute('aria-invalid');
    }

    const message = mismatch ? 'Passwords do not match.' : '';
    if (passwordMatch.textContent !== message) passwordMatch.textContent = message;
}

for (const toggle of passwordToggles) {
    const input = document.getElementById(toggle.getAttribute('aria-controls'));
    const label = input === registrationPassword ? 'password' : 'confirm password';
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        toggle.setAttribute('aria-label', (show ? 'Hide ' : 'Show ') + label);
    });
}

registrationPassword.addEventListener('input', updatePasswordFeedback);
registrationConfirmation.addEventListener('input', () => {
    confirmationEdited = true;
    updatePasswordFeedback();
});
registrationForm.addEventListener('reset', () => {
    confirmationEdited = false;
    for (const toggle of passwordToggles) {
        const input = document.getElementById(toggle.getAttribute('aria-controls'));
        if (input.type === 'text') toggle.click();
    }
    queueMicrotask(updatePasswordFeedback);
});
window.addEventListener('pageshow', updatePasswordFeedback);
updatePasswordFeedback();
