
document.addEventListener("DOMContentLoaded", async () => {

    const artGrid = document.getElementById("artGrid");
    const artSearch = document.getElementById("artSearch");

    if (!artGrid) return;

    const ITEMS_PER_PAGE = 9;

    let artworks = [];
    let currentPage = 1;

    // =====================================
    // ART GALLERY STYLES
    // =====================================

    const styles = document.createElement("style");

    styles.textContent = `

        /* ARTWORK CARD IMAGE SIZE */

        #artGrid .template-card {
            cursor: pointer;
            overflow: hidden;
        }

        #artGrid .template-card > img {
            display: block;
            width: 100%;
            height: 240px;
            object-fit: cover;
            object-position: center;
        }

        /* ARTWORK PREVIEW OVERLAY */

        .art-preview-overlay {
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(0, 0, 0, 0.88);
            backdrop-filter: blur(10px);
        }

        .art-preview-overlay.active {
            display: flex;
        }

        .art-preview-box {
            position: relative;
            width: 100%;
            max-width: 850px;
            max-height: 90vh;
            overflow-y: auto;
            padding: 25px;
            border: 1px solid rgba(182, 255, 0, 0.3);
            border-radius: 18px;
            background: #101010;
            box-shadow: 0 0 35px rgba(182, 255, 0, 0.12);
            text-align: center;
        }

        .art-preview-image {
            display: block;
            width: 100%;
            max-height: 60vh;
            object-fit: contain;
            border-radius: 12px;
            margin: 0 auto 20px;
        }

        .art-preview-title {
            color: #B6FF00;
            font-size: 25px;
            margin: 10px 0;
        }

        .art-preview-description {
            color: #ddd;
            font-size: 15px;
            line-height: 1.7;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            margin: 15px 0 25px;
        }

        .art-preview-close {
            display: inline-block;
            padding: 12px 28px;
            border: 1px solid #B6FF00;
            border-radius: 8px;
            background: transparent;
            color: #B6FF00;
            font-weight: 700;
            cursor: pointer;
            transition: 0.25s ease;
        }

        .art-preview-close:hover {
            background: #B6FF00;
            color: #080808;
            box-shadow: 0 0 15px rgba(182, 255, 0, 0.3);
        }

        @media (max-width: 600px) {

            #artGrid .template-card > img {
                height: 190px;
            }

            .art-preview-box {
                padding: 15px;
            }

            .art-preview-title {
                font-size: 21px;
            }

        }

    `;

    document.head.appendChild(styles);


    // =====================================
    // CREATE ARTWORK PREVIEW
    // =====================================

    const overlay = document.createElement("div");

    overlay.className = "art-preview-overlay";

    const previewBox = document.createElement("div");

    previewBox.className = "art-preview-box";

    const previewImage = document.createElement("img");

    previewImage.className = "art-preview-image";
    previewImage.alt = "";

    const previewTitle = document.createElement("h2");

    previewTitle.className = "art-preview-title";

    const previewDescription = document.createElement("p");

    previewDescription.className = "art-preview-description";

    const closeButton = document.createElement("button");

    closeButton.type = "button";
    closeButton.className = "art-preview-close";
    closeButton.textContent = "← BACK TO GALLERY";

    previewBox.appendChild(previewImage);
    previewBox.appendChild(previewTitle);
    previewBox.appendChild(previewDescription);
    previewBox.appendChild(closeButton);

    overlay.appendChild(previewBox);

    document.body.appendChild(overlay);


    // OPEN PREVIEW

    function openPreview(art) {

        previewImage.src = art.image_url;
        previewImage.alt = art.title || "Artwork";

        previewTitle.textContent = art.title || "Untitled Artwork";

        previewDescription.textContent =
            art.description || "No description available.";

        overlay.classList.add("active");

        document.body.style.overflow = "hidden";

        closeButton.focus();

    }


    // CLOSE PREVIEW

    function closePreview() {

        overlay.classList.remove("active");

        document.body.style.overflow = "";

    }

    closeButton.addEventListener("click", closePreview);


    // CLICK OUTSIDE PREVIEW TO CLOSE

    overlay.addEventListener("click", event => {

        if (event.target === overlay) {
            closePreview();
        }

    });


    // ESCAPE KEY TO CLOSE

    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            overlay.classList.contains("active")
        ) {
            closePreview();
        }

    });


    // =====================================
    // CREATE PAGINATION CONTAINER
    // =====================================

    const pagination = document.createElement("div");

    pagination.className = "gallery-pagination";

    artGrid.insertAdjacentElement("afterend", pagination);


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


    // =====================================
    // LOAD PUBLISHED ARTWORK
    // =====================================

    async function loadArtwork() {

        artGrid.innerHTML = "<p>Loading artwork...</p>";

        const { data, error } = await supabaseClient
            .from("art_gallery")
            .select("*")
            .eq("published", true)
            .order("created_at", { ascending: false });

        if (error) {

            console.error("Art Gallery Error:", error);

            artGrid.innerHTML =
                "<p>Unable to load artwork. Please try again later.</p>";

            pagination.replaceChildren();

            return;
        }

        artworks = data || [];

        displayArtwork(artSearch ? artSearch.value : "");
    }


    // =====================================
    // CREATE PAGINATION BUTTON
    // =====================================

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

            displayArtwork(artSearch ? artSearch.value : "");

        });

        return button;
    }


    // =====================================
    // DISPLAY PAGINATION
    // =====================================

    function displayPagination(totalPages) {

        pagination.replaceChildren();

        if (totalPages <= 1) return;

        pagination.appendChild(
            createPageButton(
                "←",
                currentPage - 1,
                currentPage === 1
            )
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
            createPageButton(
                "→",
                currentPage + 1,
                currentPage === totalPages
            )
        );

        const pageInfo = document.createElement("span");

        pageInfo.className = "gallery-page-info";

        pageInfo.textContent =
            `Page ${currentPage} of ${totalPages}`;

        pagination.appendChild(pageInfo);
    }


    // =====================================
    // DISPLAY ARTWORK
    // =====================================

    function displayArtwork(searchTerm = "") {

        artGrid.replaceChildren();

        const query = searchTerm.trim().toLowerCase();

        // FILTER ARTWORK

        const filteredArtwork = artworks.filter(art => {

            const title = (art.title || "").toLowerCase();

            const description = (art.description || "").toLowerCase();

            return title.includes(query) ||
                   description.includes(query);

        });


        // NO SEARCH RESULTS

        if (filteredArtwork.length === 0) {

            pagination.replaceChildren();

            if (query) {

                const message = document.createElement("p");

                message.textContent = "No artwork found.";

                artGrid.appendChild(message);

            }

            return;
        }


        // CALCULATE PAGINATION

        const totalPages = Math.ceil(
            filteredArtwork.length / ITEMS_PER_PAGE
        );

        if (currentPage > totalPages) {

            currentPage = totalPages;

        }

        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

        const visibleArtwork = filteredArtwork.slice(
            startIndex,
            startIndex + ITEMS_PER_PAGE
        );


        // DISPLAY CURRENT PAGE

        visibleArtwork.forEach(art => {

            const card = document.createElement("div");

            card.className = "template-card";

            card.setAttribute("role", "button");
            card.setAttribute("tabindex", "0");

            card.setAttribute(
                "aria-label",
                `View artwork: ${art.title || "Untitled"}`
            );


            const image = document.createElement("img");

            image.src = art.image_url;
            image.alt = art.title || "Artwork";
            image.loading = "lazy";


            const content = document.createElement("div");

            content.className = "template-card-content";


            const title = document.createElement("h3");

            title.textContent = art.title || "";


            const description = document.createElement("p");

            description.textContent = art.description || "";


            content.appendChild(title);
            content.appendChild(description);

            card.appendChild(image);
            card.appendChild(content);


            // CLICK CARD TO OPEN PREVIEW

            card.addEventListener("click", () => {

                openPreview(art);

            });


            // KEYBOARD ACCESSIBILITY

            card.addEventListener("keydown", event => {

                if (event.key === "Enter" || event.key === " ") {

                    event.preventDefault();

                    openPreview(art);

                }

            });


            artGrid.appendChild(card);

        });


        // UPDATE PAGINATION

        displayPagination(totalPages);

    }


    // =====================================
    // INITIAL LOAD
    // =====================================

    await loadArtwork();


    // =====================================
    // LIVE SEARCH
    // =====================================

    if (artSearch) {

        artSearch.addEventListener("input", () => {

            currentPage = 1;

            displayArtwork(artSearch.value);

        });

    }

});
