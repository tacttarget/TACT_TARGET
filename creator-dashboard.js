
document.addEventListener("DOMContentLoaded", async () => {

    const creatorStatus = document.getElementById("creatorStatus");

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
        return;
    }

    creatorStatus.textContent = "Welcome, Creator!";

    document.getElementById("logoutButton").addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
    });

    document.getElementById("templatesButton").addEventListener("click", () => {
        window.location.href = "creator-templates.html";
    });

    document.getElementById("legoButton").addEventListener("click", () => {
        window.location.href = "creator-lego.html";
    });

});
