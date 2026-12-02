const loginForm = document.getElementById("login-form");
const passwordInput = document.getElementById("password");
const passwordToggle = document.getElementById("toggle-password");

passwordToggle.hidden = false;
passwordToggle.addEventListener("click", () => {
    const showPassword = passwordInput.type === "password";
    passwordInput.type = showPassword ? "text" : "password";
    passwordToggle.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
});

loginForm.addEventListener("submit", async (event) => {

    // Prevent the page from refreshing
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = passwordInput.value;

    try {

        const response = await fetch("/api/login", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (response.ok) {

            alert("Login successful!");

            // Stage 3A: Open the dashboard belonging to the authenticated role.
            if (data.role === "job_seeker") {
                window.location.href = "Dashboard.html";
            } else if (data.role === "employer") {
                window.location.href = "Employer_Dashboard.html";
            }

        } else {

            alert(data.message);

        }

    } catch (error) {

        console.error("Login error:", error);

        alert("Could not connect to the server.");

    }

});
