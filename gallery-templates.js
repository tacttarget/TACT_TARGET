
document.addEventListener("DOMContentLoaded", async () => {

    const templateGrid = document.getElementById("templateGrid");
    const searchInput = document.getElementById("templateSearch");

    if (!templateGrid) return;

    // LOAD PUBLISHED TEMPLATES FROM SUPABASE
    const { data, error } = await supabaseClient
        .from("templates")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });

    if (error) {
        templateGrid.textContent = "Unable to load templates. Please try again later.";
        console.error("Template loading error:", error);
        return;
    }

    const templates = data || [];

    // DISPLAY TEMPLATES
    function displayTemplates(searchTerm = "") {

        templateGrid.replaceChildren();

        const query = searchTerm.trim().toLowerCase();

        const filteredTemplates = templates.filter(template => {

            const title = (template.title || "").toLowerCase();
            const description = (template.description || "").toLowerCase();

            return title.includes(query) || description.includes(query);

        });

        if (filteredTemplates.length === 0) {

            const message = document.createElement("p");

            message.textContent = query
                ? "No templates found. Try another search!"
                : "No templates available yet. Check back soon!";

            templateGrid.appendChild(message);
            return;
        }

        filteredTemplates.forEach(template => {

            const card = document.createElement("article");
            card.className = "template-card";

            if (template.image_url) {

                const image = document.createElement("img");
                image.src = template.image_url;
                image.alt = template.title + " Preview";
                image.className = "template-image";

                card.appendChild(image);
            }

            const title = document.createElement("h3");
            title.textContent = template.title;
            card.appendChild(title);

            if (template.description) {

                const description = document.createElement("p");
                description.textContent = template.description;

                card.appendChild(description);
            }

            // BUTTON CONTAINER
            const buttonContainer = document.createElement("div");
            buttonContainer.className = "template-action-buttons";

            if (template.download_url) {

                const download = document.createElement("a");
                download.href = template.download_url;
                download.className = "template-download-button";
                download.textContent = "DOWNLOAD FILE ↗";
                download.target = "_blank";
                download.rel = "noopener noreferrer";

                buttonContainer.appendChild(download);
            }

            if (template.video_url) {

                const video = document.createElement("a");
                video.href = template.video_url;
                video.className = "template-download-button";
                video.textContent = "WATCH VIDEO ↗";
                video.target = "_blank";
                video.rel = "noopener noreferrer";

                buttonContainer.appendChild(video);
            }

            if (buttonContainer.children.length > 0) {
                card.appendChild(buttonContainer);
            }

            templateGrid.appendChild(card);

        });
    }

    // INITIAL DISPLAY
    displayTemplates();

    // LIVE SEARCH
    if (searchInput) {

        searchInput.addEventListener("input", () => {
            displayTemplates(searchInput.value);
        });

    }

});
