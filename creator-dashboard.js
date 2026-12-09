
document.addEventListener("DOMContentLoaded", async () => {

    const creatorStatus = document.getElementById("creatorStatus");

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
        return;
    }

    creatorStatus.textContent = "Welcome, Creator!";

    // LOG OUT
    document.getElementById("logoutButton").addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
    });

    // MANAGE TEMPLATES
    document.getElementById("templatesButton").addEventListener("click", () => {
        window.location.href = "creator-templates.html";
    });

    // MANAGE LEGO MOCs
    document.getElementById("legoButton").addEventListener("click", () => {
        window.location.href = "creator-lego.html";
    });

    // WEBSITE CUSTOMIZATION
    document.getElementById("customizeButton").addEventListener("click", () => {
        window.location.href = "creator-customize.html";
    });

});
