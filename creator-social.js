
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const form = document.getElementById("socialLinkForm");
    const nameInput = document.getElementById("socialName");
    const urlInput = document.getElementById("socialURL");
    const styleInput = document.getElementById("socialStyle");

    const message = document.getElementById("socialMessage");
    const linksList = document.getElementById("socialLinksList");
    const creatorStatus = document.getElementById("creatorStatus");

    const backButton = document.getElementById("backButton");

    let socialLinks = [];
    let editingId = null;

    const defaultLinks = [
        {
            id: "youtube",
            name: "YouTube",
            url: "https://youtube.com/@tact_target",
            style: "youtube"
        },
        {
            id: "whatsapp",
            name: "WhatsApp Channel",
            url: "https://whatsapp.com/channel/0029Vb5jeBpBqbrFEOSwYO1K",
            style: "whatsapp"
        },
        {
            id: "instagram",
            name: "Instagram",
            url: "https://www.instagram.com/thinuka_u?cnvx=MWlpZTdhN3NjMXgxaQ==",
            style: "instagram"
        },
        {
            id: "tiktok",
            name: "TikTok",
            url: "https://www.tiktok.com/@tact_target?_r=1&_t=ZS-9C4oMgfyIOD",
            style: "tiktok"
        }
    ];


    // CHECK CREATOR LOGIN
    const { data: { user }, error: authError } =
        await supabaseClient.auth.getUser();

    if (authError || !user || user.id !== CREATOR_ID) {

        await supabaseClient.auth.signOut();

        window.location.href = "creator.html";

        return;
    }

    creatorStatus.textContent = "Welcome, Creator!";


    // LOAD SOCIAL LINKS FROM SUPABASE
    async function loadSocialLinks() {

        message.textContent = "";
        linksList.textContent = "Loading social links...";

        const { data, error } = await supabaseClient
            .from("homepage_sections")
            .select("content")
            .eq("section_key", "social")
            .single();

        if (error) {

            console.error(error);
            linksList.textContent = "Could not load social links.";
            message.textContent = error.message;

            return;
        }

        const savedLinks = data.content?.links;

        if (Array.isArray(savedLinks)) {

            socialLinks = savedLinks;

        } else {

            socialLinks = [...defaultLinks];

            const saveSuccess = await saveSocialLinks();

            if (!saveSuccess) return;
        }

        renderSocialLinks();
    }


    // SAVE SOCIAL LINKS TO SUPABASE
    async function saveSocialLinks() {

        const { error } = await supabaseClient
            .from("homepage_sections")
            .update({
                content: {
                    links: socialLinks
                },
                updated_at: new Date().toISOString()
            })
            .eq("section_key", "social");

        if (error) {

            console.error(error);

            message.textContent = "Save failed: " + error.message;

            return false;
        }

        message.textContent = "Changes saved successfully!";

        return true;
    }


    // DISPLAY SOCIAL LINKS
    function renderSocialLinks() {

        linksList.replaceChildren();

        if (socialLinks.length === 0) {

            linksList.textContent = "No social links added yet.";

            return;
        }

        socialLinks.forEach((link, index) => {

            const item = document.createElement("div");
            item.className = "social-editor-item";

            const details = document.createElement("div");

            const title = document.createElement("h3");
            title.textContent = link.name;

            const url = document.createElement("p");
            url.textContent = link.url;

            details.append(title, url);

            const controls = document.createElement("div");

            const editButton = document.createElement("button");
            editButton.textContent = "EDIT";

            editButton.addEventListener("click", () => {
                startEditing(link);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", async () => {

                if (!confirm("Delete " + link.name + "?")) return;

                socialLinks.splice(index, 1);

                await saveSocialLinks();

                renderSocialLinks();
            });

            const upButton = document.createElement("button");
            upButton.textContent = "↑";

            upButton.disabled = index === 0;

            upButton.addEventListener("click", async () => {

                if (index === 0) return;

                [socialLinks[index - 1], socialLinks[index]] =
                    [socialLinks[index], socialLinks[index - 1]];

                await saveSocialLinks();

                renderSocialLinks();
            });

            const downButton = document.createElement("button");
            downButton.textContent = "↓";

            downButton.disabled = index === socialLinks.length - 1;

            downButton.addEventListener("click", async () => {

                if (index === socialLinks.length - 1) return;

                [socialLinks[index + 1], socialLinks[index]] =
                    [socialLinks[index], socialLinks[index + 1]];

                await saveSocialLinks();

                renderSocialLinks();
            });

            controls.append(
                editButton,
                deleteButton,
                upButton,
                downButton
            );

            item.append(details, controls);

            linksList.appendChild(item);
        });
    }


    // START EDITING
    function startEditing(link) {

        editingId = link.id;

        nameInput.value = link.name;
        urlInput.value = link.url;
        styleInput.value = link.style || "custom";

        form.querySelector('button[type="submit"]').textContent =
            "SAVE CHANGES";

        message.textContent = "Editing " + link.name;
    }


    // ADD OR UPDATE SOCIAL LINK
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const name = nameInput.value.trim();
        const url = urlInput.value.trim();
        const style = styleInput.value;

        if (!name || !url) return;

        try {

            const parsedURL = new URL(url);

            if (!["https:", "http:"].includes(parsedURL.protocol)) {
                message.textContent = "Please enter a valid web URL.";
                return;
            }

        } catch {

            message.textContent = "Please enter a valid URL.";
            return;
        }

        if (editingId) {

            const link = socialLinks.find(item => item.id === editingId);

            if (link) {

                link.name = name;
                link.url = url;
                link.style = style;
            }

        } else {

            socialLinks.push({
                id: "link-" + Date.now(),
                name: name,
                url: url,
                style: style
            });
        }

        const success = await saveSocialLinks();

        if (!success) return;

        resetForm();
        renderSocialLinks();
    });


    // RESET FORM
    function resetForm() {

        form.reset();

        editingId = null;

        form.querySelector('button[type="submit"]').textContent =
            "ADD SOCIAL LINK +";
    }


    // CANCEL EDITING WHEN RESET
    form.addEventListener("reset", () => {

        editingId = null;

        form.querySelector('button[type="submit"]').textContent =
            "ADD SOCIAL LINK +";
    });


    // BACK TO DASHBOARD
    backButton.addEventListener("click", () => {

        window.location.href = "creator-dashboard.html";

    });


    // START
    await loadSocialLinks();

});
