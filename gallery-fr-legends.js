
document.addEventListener("DOMContentLoaded", async () => {

    const grid = document.getElementById("liveryGrid");
    const searchInput = document.getElementById("liverySearch");

    const viewer = document.getElementById("liveryImageViewer");
    const viewerImage = document.getElementById("liveryViewerImage");
    const viewerCaption = document.getElementById("liveryViewerCaption");
    const viewerClose = document.getElementById("liveryViewerClose");

    if (!grid) return;

    const ITEMS_PER_PAGE = 9;

    let liveries = [];
    let currentPage = 1;


    // =====================================
    // PAGINATION CONTAINER
    // =====================================

    const pagination = document.createElement("div");

    pagination.className = "gallery-pagination";

    grid.insertAdjacentElement("afterend", pagination);


    // =====================================
    // PAGINATION STYLES
    // =====================================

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

        /* ADDITIONAL GALLERY IMAGES */

        .livery-gallery-images {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
            margin-top: 12px;
        }

        .livery-gallery-images img {
            display: block;
            width: 100%;
            aspect-ratio: 16 / 9;
            object-fit: cover;
            border-radius: 10px;
            cursor: pointer;
            transition: filter 0.3s ease;
        }

        .livery-gallery-images img:hover {
            filter: brightness(1.15);
        }

        .livery-main-thumbnail {
            cursor: pointer;
        }

        @media (max-width: 600px) {
            .livery-gallery-images {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }
    `;

    document.head.appendChild(paginationStyles);


    // =====================================
    // LOAD PUBLISHED LIVERIES
    // =====================================

    async function loadLiveries() {

        grid.innerHTML = "<p>Loading FR Legends liveries...</p>";

        const { data, error } = await supabaseClient
            .from("fr_legends_liveries")
            .select("*")
            .eq("published", true)
            .order("created_at", { ascending: false });

        if (error) {

            grid.textContent =
                "Could not load liveries: " + error.message;

            pagination.replaceChildren();

            console.error("Livery loading error:", error);

            return;
        }

        liveries = data || [];

        renderLiveries(searchInput ? searchInput.value : "");
    }


    // =====================================
    // GET MAIN THUMBNAIL
    // =====================================

    function getThumbnail(livery) {

        if (livery.image_url) {
            return livery.image_url;
        }

        // OLD ENTRY FALLBACK
        if (
            Array.isArray(livery.image_urls) &&
            livery.image_urls.length > 0
        ) {
            return livery.image_urls[0];
        }

        return "";
    }


    // =====================================
    // GET ADDITIONAL GALLERY IMAGES
    // =====================================

    function getGalleryImages(livery) {

        const images = Array.isArray(livery.image_urls)
            ? livery.image_urls
            : [];

        const thumbnail = getThumbnail(livery);

        if (!images.length) {
            return [];
        }

        // OLD FORMAT:
        // FIRST IMAGE WAS ALSO THE THUMBNAIL.
        if (thumbnail && images[0] === thumbnail) {
            return images.slice(1);
        }

        // NEW FORMAT:
        // image_urls CONTAINS ADDITIONAL IMAGES ONLY.
        return thumbnail
            ? images.filter(url => url !== thumbnail)
            : images;
    }


    // =====================================
    // IMAGE VIEWER
    // =====================================

    function openImageViewer(url, title) {

        if (!viewer || !viewerImage || !viewerCaption) return;

        viewerImage.src = url;
        viewerCaption.textContent = title;

        viewer.classList.add("active");

        document.body.style.overflow = "hidden";
    }


    function closeImageViewer() {

        if (!viewer || !viewerImage) return;

        viewer.classList.remove("active");

        viewerImage.src = "";

        document.body.style.overflow = "";
    }


    if (viewerClose) {

        viewerClose.addEventListener("click", closeImageViewer);
    }


    if (viewer) {

        viewer.addEventListener("click", event => {

            if (event.target === viewer) {
                closeImageViewer();
            }
        });
    }


    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeImageViewer();
        }
    });


    // =====================================
    // COPY LIVERY CODE
    // =====================================

    async function copyLiveryCode(code, button, originalText) {

        if (!code || !code.trim()) {

            button.textContent = "CODE NOT AVAILABLE";

            setTimeout(() => {
                button.textContent = originalText;
            }, 1800);

            return;
        }

        try {

            await navigator.clipboard.writeText(code);

            button.textContent = "COPIED! ✓";

        } catch (error) {

            const temporaryInput = document.createElement("textarea");

            temporaryInput.value = code;

            temporaryInput.style.position = "fixed";
            temporaryInput.style.opacity = "0";

            document.body.appendChild(temporaryInput);

            temporaryInput.select();

            const copied = document.execCommand("copy");

            temporaryInput.remove();

            button.textContent = copied
                ? "COPIED! ✓"
                : "COPY FAILED";
        }

        setTimeout(() => {

            button.textContent = originalText;

        }, 1800);
    }


    // =====================================
    // CREATE LIVERY CARD
    // =====================================

    function createLiveryCard(livery) {

        const card = document.createElement("article");

        // SAME CARD CLASS AS TEMPLATES
        card.className = "template-card";


        // =====================================
        // MAIN THUMBNAIL
        // =====================================

        const thumbnail = getThumbnail(livery);

        if (thumbnail) {

            const image = document.createElement("img");

            image.src = thumbnail;

            image.alt =
                (livery.title || "Livery") + " Preview";

            image.className = "template-image livery-main-thumbnail";

            image.loading = "lazy";

            image.addEventListener("click", () => {

                openImageViewer(
                    thumbnail,
                    (livery.title || "Livery") + " - Main Thumbnail"
                );
            });

            card.appendChild(image);
        }


        // =====================================
        // TITLE
        // =====================================

        const title = document.createElement("h3");

        title.textContent = livery.title || "";

        card.appendChild(title);


        // =====================================
        // DESCRIPTION
        // =====================================

        if (livery.description) {

            const description = document.createElement("p");

            description.textContent = livery.description;

            card.appendChild(description);
        }


        // =====================================
        // ADDITIONAL GALLERY IMAGES
        // =====================================

        const galleryImages = getGalleryImages(livery);

        if (galleryImages.length > 0) {

            const imagesContainer = document.createElement("div");

            imagesContainer.className = "livery-gallery-images";

            galleryImages.forEach((url, index) => {

                const galleryImage = document.createElement("img");

                galleryImage.src = url;

                galleryImage.alt =
                    `${livery.title || "Livery"} - Image ${index + 1}`;

                galleryImage.loading = "lazy";

                galleryImage.addEventListener("click", () => {

                    openImageViewer(
                        url,
                        `${livery.title || "Livery"} - Image ${index + 1}`
                    );
                });

                imagesContainer.appendChild(galleryImage);
            });

            card.appendChild(imagesContainer);
        }


        // =====================================
        // CODE BUTTON CONTAINER
        // =====================================

        const buttonContainer = document.createElement("div");

        // SAME BUTTON LAYOUT AS TEMPLATES
        buttonContainer.className = "template-action-buttons";


        // =====================================
        // BODY CODE BUTTON - FIRST
        // =====================================

        const bodyButton = document.createElement("a");

        bodyButton.href = "#";

        bodyButton.className = "template-download-button";

        bodyButton.textContent = "BODY CODE";

        bodyButton.addEventListener("click", event => {

            event.preventDefault();

            copyLiveryCode(
                livery.body_livery_code,
                bodyButton,
                "BODY CODE"
            );
        });

        buttonContainer.appendChild(bodyButton);


        // =====================================
        // WINDOW CODE BUTTON - SECOND
        // =====================================

        const windowButton = document.createElement("a");

        windowButton.href = "#";

        windowButton.className = "template-download-button";

        windowButton.textContent = "WINDOW CODE";

        windowButton.addEventListener("click", event => {

            event.preventDefault();

            copyLiveryCode(
                livery.window_livery_code,
                windowButton,
                "WINDOW CODE"
            );
        });

        buttonContainer.appendChild(windowButton);


        card.appendChild(buttonContainer);

        return card;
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

            renderLiveries(searchInput ? searchInput.value : "");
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
    // DISPLAY LIVERIES
    // =====================================

    function renderLiveries(searchTerm = "") {

        grid.replaceChildren();

        const query = searchTerm.trim().toLowerCase();


        // FILTER LIVERIES
        const filteredLiveries = liveries.filter(livery => {

            const title = (livery.title || "").toLowerCase();

            const description =
                (livery.description || "").toLowerCase();

            return title.includes(query) ||
                   description.includes(query);
        });


        // NO SEARCH RESULTS
        if (filteredLiveries.length === 0) {

            pagination.replaceChildren();

            const message = document.createElement("p");

            message.textContent = query
                ? "No FR Legends liveries found."
                : "No liveries available yet.";

            grid.appendChild(message);

            return;
        }


        // CALCULATE PAGINATION
        const totalPages = Math.ceil(
            filteredLiveries.length / ITEMS_PER_PAGE
        );

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

        const visibleLiveries = filteredLiveries.slice(
            startIndex,
            startIndex + ITEMS_PER_PAGE
        );


        // DISPLAY CURRENT PAGE
        visibleLiveries.forEach(livery => {

            grid.appendChild(createLiveryCard(livery));
        });


        // UPDATE PAGINATION
        displayPagination(totalPages);
    }


    // =====================================
    // LIVE SEARCH
    // =====================================

    if (searchInput) {

        searchInput.addEventListener("input", () => {

            currentPage = 1;

            renderLiveries(searchInput.value);
        });
    }


    // =====================================
    // INITIAL LOAD
    // =====================================

    await loadLiveries();

});
