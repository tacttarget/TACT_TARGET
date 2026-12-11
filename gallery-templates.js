
document.addEventListener("DOMContentLoaded", async () => {

    const templateGrid = document.getElementById("templateGrid");
    const searchInput = document.getElementById("templateSearch");

    if (!templateGrid) return;

    const ITEMS_PER_PAGE = 9;

    let templates = [];
    let currentPage = 1;

    // CREATE PAGINATION CONTAINER
    const pagination = document.createElement("div");
    pagination.className = "gallery-pagination";

    templateGrid.insertAdjacentElement("afterend", pagination);

    // PAGINATION STYLES
    const paginationStyles = document.createElement("style");

    paginationStyles.textContent = `
        .gallery-pagination {
            display: flex;
            justify-content: center;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
            margin: 30px auto;
        }

        .gallery-page-button {
            min-width: 42px;
            height: 42px;
            padding: 0 12px;
            border: 1px solid rgba(182, 255, 0, 0.35);
            border-radius: 8px;
            background: rgba(0, 0, 0, 0.7);
            color: white;
            font-family: inherit;
            font-weight: 700;
            cursor: pointer;
            transition: 0.25s ease;
        }

        .gallery-page-button:hover:not(:disabled),
        .gallery-page-button.active {
            background: #B6FF00;
            color: #080808;
            border-color: #B6FF00;
            box-shadow: 0 0 12px rgba(182, 255, 0, 0.25);
        }

        .gallery-page-button:disabled {
            opacity: 0.35;
            cursor: not-allowed;
        }

        .gallery-page-info {
            color: #B6FF00;
            font-size: 13px;
            font-weight: 600;
            margin: 0 5px;
        }
    `;

    document.head.appendChild(paginationStyles);

    // LOAD PUBLISHED TEMPLATES
    const { data, error } = await supabaseClient
        .from("templates")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });

    if (error) {
        templateGrid.textContent =
            "Unable to load templates. Please try again later.";

        console.error("Template loading error:", error);
        pagination.replaceChildren();
        return;
    }

    templates = data || [];

    // CREATE PAGINATION BUTTON
    function createPageButton(text, page, disabled = false, active = false) {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "gallery-page-button";
        button.textContent = text;
        button.disabled = disabled;

        if (active) {
            button.classList.add("active");
            button.setAttribute("aria-current", "page");
        }

        button.addEventListener("click", () => {
            currentPage = page;
            displayTemplates(searchInput ? searchInput.value : "");
        });

        return button;
    }

    // DISPLAY PAGINATION
    function displayPagination(totalPages) {

        pagination.replaceChildren();

        if (totalPages <= 1) return;

        pagination.appendChild(
            createPageButton("←", currentPage - 1, currentPage === 1)
        );

        for (let page = 1; page <= totalPages; page++) {

            pagination.appendChild(
                createPageButton(
                    page,
                    page,
                    false,
                    page === currentPage
                )
            );
        }

        pagination.appendChild(
            createPageButton("→", currentPage + 1, currentPage === totalPages)
        );

        const pageInfo = document.createElement("span");

        pageInfo.className = "gallery-page-info";
        pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;

        pagination.appendChild(pageInfo);
    }

    // DISPLAY TEMPLATES
    function displayTemplates(searchTerm = "") {

        templateGrid.replaceChildren();

        const query = searchTerm.trim().toLowerCase();

        // FILTER TEMPLATES
        const filteredTemplates = templates.filter(template => {

            const title = (template.title || "").toLowerCase();
            const description = (template.description || "").toLowerCase();

            return title.includes(query) || description.includes(query);
        });

        // NO RESULTS
        if (filteredTemplates.length === 0) {

            pagination.replaceChildren();

            // Show search message ONLY when searching
            if (query) {

                const message = document.createElement("p");

                message.textContent =
                    "No templates found. Try another search!";

                templateGrid.appendChild(message);
            }

            return;
        }

        // CALCULATE PAGINATION
        const totalPages = Math.ceil(
            filteredTemplates.length / ITEMS_PER_PAGE
        );

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

        const visibleTemplates = filteredTemplates.slice(
            startIndex,
            startIndex + ITEMS_PER_PAGE
        );

        // DISPLAY CURRENT PAGE
        visibleTemplates.forEach(template => {

            const card = document.createElement("article");
            card.className = "template-card";

            if (template.image_url) {

                const image = document.createElement("img");

                image.src = template.image_url;
                image.alt = (template.title || "Template") + " Preview";
                image.className = "template-image";

                card.appendChild(image);
            }

            const title = document.createElement("h3");

            title.textContent = template.title || "";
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

        // UPDATE PAGINATION
        displayPagination(totalPages);
    }

    // INITIAL DISPLAY
    displayTemplates();

    // LIVE SEARCH
    if (searchInput) {

        searchInput.addEventListener("input", () => {

            currentPage = 1;
            displayTemplates(searchInput.value);

        });
    }

});
