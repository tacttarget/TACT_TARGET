
document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("creatorLoginForm");
    const loginMessage = document.getElementById("loginMessage");

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = document.getElementById("creatorEmail").value;
        const password = document.getElementById("creatorPassword").value;

        loginMessage.textContent = "Logging in...";

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            loginMessage.textContent = error.message;
            return;
        }

        loginMessage.textContent = "Login successful!";

        window.location.href = "creator-dashboard.html";

    });

});
