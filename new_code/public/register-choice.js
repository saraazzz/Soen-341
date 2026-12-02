const accountPicker = document.getElementById('account-picker');
const continueLabel = document.getElementById('signup-continue-label');

function updateAccountChoice() {
    const isRecruiter = accountPicker.elements['account-type'].value === 'employer';
    accountPicker.action = isRecruiter ? 'employer-register.html' : 'job-seeker-register.html';
    continueLabel.textContent = isRecruiter ? 'Continue as a recruiter' : 'Continue as a job seeker';
}

accountPicker.addEventListener('change', updateAccountChoice);
window.addEventListener('pageshow', updateAccountChoice);
updateAccountChoice();
