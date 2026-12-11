
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const creatorStatus = document.getElementById("creatorStatus");

    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {

        await supabaseClient.auth.signOut();

        window.location.href = "creator.html";

        return;
    }

    creatorStatus.textContent = "Welcome, Creator!";


    // MANAGE TEMPLATES
    document.getElementById("templatesButton").addEventListener("click", () => {

        window.location.href = "creator-templates.html";

    });


    // MANAGE LEGO MOCs
    document.getElementById("legoButton").addEventListener("click", () => {

        window.location.href = "creator-lego.html";

    });


    // MANAGE ART GALLERY
    document.getElementById("artGalleryButton").addEventListener("click", () => {

        window.location.href = "creator-art.html";

    });


    // MANAGE FR LEGENDS LIVERIES
    document.getElementById("frLegendsButton").addEventListener("click", () => {

        window.location.href = "creator-fr-legends.html";

    });


    // BACK TO DASHBOARD
    document.getElementById("backButton").addEventListener("click", () => {

        window.location.href = "creator-dashboard.html";

    });

});
