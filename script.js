
// =====================================
// TACT_TARGET - YOUTUBE VIDEO GALLERY
// =====================================

const API_KEY = "AIzaSyBoBOZRzz1axkCOOOIDJDFEyhU9HsP4igk";

const CHANNEL_ID = "UC79dq4ucC1HpefyuNONOwLA";
const UPLOADS_PLAYLIST = "UU" + CHANNEL_ID.substring(2);

const carousel = document.querySelector(".video-carousel");



// =====================================
// TITLE TYPING + MOUSE-FOLLOWING GLOW
// WORKS ON ALL THREE PAGES
// =====================================

const glowTitles = document.querySelectorAll(".hero h1");

glowTitles.forEach(title => {

    const titleText = title.textContent.trim();

    title.setAttribute("data-text", titleText);

    title.style.setProperty("--typing-width", `${titleText.length}ch`);
    title.style.setProperty("--typing-steps", titleText.length);

    title.classList.add("typing-title");

    title.addEventListener("pointermove", event => {

        const rect = title.getBoundingClientRect();

        const mouseX = event.clientX - rect.left;
        const mouseY = event.clientY - rect.top;

        title.style.setProperty("--glow-x", `${mouseX}px`);
        title.style.setProperty("--glow-y", `${mouseY}px`);

        title.classList.add("mouse-glow-active");

    });

    title.addEventListener("pointerleave", () => {

        title.classList.remove("mouse-glow-active");

    });

});



// =====================================
// MOUSE-FOLLOWING SEARCH BAR GLOW
// WORKS ON TEMPLATE + LEGO PAGES
// =====================================

const searchBars = document.querySelectorAll(".template-search");

searchBars.forEach(searchBar => {

    searchBar.addEventListener("pointermove", event => {

        const rect = searchBar.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        searchBar.style.setProperty("--search-glow-x", `${x}px`);
        searchBar.style.setProperty("--search-glow-y", `${y}px`);

        searchBar.classList.add("search-glow-active");

    });

    searchBar.addEventListener("pointerleave", () => {

        searchBar.classList.remove("search-glow-active");

    });

});



// =====================================
// WATCH & EXPLORE MOUSE-FOLLOWING GLOW
// =====================================

const videoSection = document.querySelector(".video-section");

if (videoSection) {

    videoSection.addEventListener("pointermove", event => {

        const rect = videoSection.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        videoSection.style.setProperty("--mouse-x", `${x}px`);
        videoSection.style.setProperty("--mouse-y", `${y}px`);

    });

}



// =====================================
// DOWNLOAD BUTTON MOUSE-FOLLOWING GLOW
// =====================================

const downloadButtons = document.querySelectorAll(".download-button");

downloadButtons.forEach(button => {

    button.addEventListener("pointermove", event => {

        const rect = button.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        button.style.setProperty("--mouse-x", `${x}px`);
        button.style.setProperty("--mouse-y", `${y}px`);

    });

});



// =====================================
// CONVERT YOUTUBE DURATION
// =====================================

function getDurationSeconds(duration) {

    const match = duration.match(
        /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/
    );

    if (!match) return 0;

    return (
        Number(match[1] || 0) * 3600 +
        Number(match[2] || 0) * 60 +
        Number(match[3] || 0)
    );

}



// =====================================
// LOAD LATEST 6 LONG-FORM VIDEOS
// =====================================

async function loadVideos() {

    if (!carousel) return;

    carousel.innerHTML = "<p>Loading latest videos...</p>";

    try {

        let longVideos = [];
        let nextPageToken = "";
        let pagesChecked = 0;

        while (longVideos.length < 6 && pagesChecked < 10) {

            let playlistURL =
                `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${UPLOADS_PLAYLIST}&maxResults=50&key=${API_KEY}`;

            if (nextPageToken) {
                playlistURL += `&pageToken=${nextPageToken}`;
            }

            const playlistResponse = await fetch(playlistURL);

            if (!playlistResponse.ok) {
                throw new Error("Could not load YouTube uploads.");
            }

            const playlistData = await playlistResponse.json();

            const videoIds = playlistData.items
                .map(item => item.snippet.resourceId.videoId)
                .filter(Boolean);

            if (videoIds.length === 0) break;

            const videoResponse = await fetch(
                `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${videoIds.join(",")}&key=${API_KEY}`
            );

            if (!videoResponse.ok) {
                throw new Error("Could not load video details.");
            }

            const videoData = await videoResponse.json();

            const uploadOrder = new Map(
                videoIds.map((id, index) => [id, index])
            );

            const qualifyingVideos = videoData.items
                .filter(video => {

                    const seconds = getDurationSeconds(
                        video.contentDetails.duration
                    );

                    return seconds > 180;

                })
                .sort((a, b) =>
                    uploadOrder.get(a.id) - uploadOrder.get(b.id)
                );

            longVideos.push(...qualifyingVideos);

            nextPageToken = playlistData.nextPageToken || "";
            pagesChecked++;

            if (!nextPageToken) break;

        }

        longVideos = longVideos.slice(0, 6);

        carousel.innerHTML = "";

        if (longVideos.length === 0) {
            carousel.textContent = "No long-form videos found yet.";
            return;
        }

        // CREATE VIDEO CARDS

        longVideos.forEach(video => {

            const card = document.createElement("a");

            card.className = "video-card";
            card.href = `https://www.youtube.com/watch?v=${video.id}`;
            card.target = "_blank";
            card.rel = "noopener noreferrer";

            const thumbnail = document.createElement("div");
            thumbnail.className = "video-thumbnail";

            const image = document.createElement("img");

            image.src =
                video.snippet.thumbnails.high?.url ||
                video.snippet.thumbnails.medium?.url ||
                video.snippet.thumbnails.default?.url;

            image.alt = video.snippet.title;
            image.style.width = "100%";
            image.style.height = "100%";
            image.style.objectFit = "cover";
            image.style.borderRadius = "12px";

            thumbnail.appendChild(image);

            const title = document.createElement("h3");
            title.textContent = video.snippet.title;

            const channel = document.createElement("p");
            channel.textContent = "TACTTARGET • YOUTUBE";

            card.appendChild(thumbnail);
            card.appendChild(title);
            card.appendChild(channel);

            carousel.appendChild(card);

        });

        console.log(
            "TACT_TARGET loaded videos:",
            longVideos.map(video => video.snippet.title)
        );

    } catch (error) {

        console.error("YouTube loading error:", error);

        carousel.textContent =
            "Unable to load videos. Please check your API key and connection.";

    }

}



// =====================================
// MOUSE DRAG SCROLLING
// =====================================

if (carousel) {

    let isDragging = false;
    let startX = 0;
    let scrollStart = 0;
    let moved = false;

    carousel.addEventListener("mousedown", event => {

        if (event.button !== 0) return;

        isDragging = true;
        moved = false;
        startX = event.pageX;
        scrollStart = carousel.scrollLeft;

        carousel.classList.add("dragging");

    });

    window.addEventListener("mousemove", event => {

        if (!isDragging) return;

        const distance = event.pageX - startX;

        if (Math.abs(distance) > 4) {
            moved = true;
        }

        carousel.scrollLeft = scrollStart - distance;

    });

    window.addEventListener("mouseup", () => {

        isDragging = false;
        carousel.classList.remove("dragging");

    });

    carousel.addEventListener("wheel", event => {

        if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {

            event.preventDefault();
            carousel.scrollLeft += event.deltaY;

        }

    }, { passive: false });

    carousel.addEventListener("click", event => {

        if (moved) {

            event.preventDefault();
            event.stopPropagation();
            moved = false;

        }

    }, true);

}



// =====================================
// TEMPLATE & LEGO GALLERY
// SEARCH + PAGINATION
// =====================================

const gallerySearch = document.getElementById("templateSearch");
const templateGrid = document.querySelector(".template-grid");

if (gallerySearch && templateGrid) {

    const allCards = Array.from(
        templateGrid.querySelectorAll(".template-card")
    );

    const ITEMS_PER_PAGE = 10;

    let currentPage = 1;
    let filteredCards = [...allCards];

    // RESULTS MESSAGE

    const noResults = document.createElement("p");

    noResults.className = "no-template-results";
    noResults.textContent = "No matching items found.";
    noResults.style.display = "none";

    templateGrid.after(noResults);

    // PAGINATION CONTAINER

    const pagination = document.createElement("div");

    pagination.className = "gallery-pagination";

    noResults.after(pagination);

    // CREATE PAGE BUTTON

    function createPageButton(text, page, active = false) {

        const button = document.createElement("button");

        button.textContent = text;
        button.className = "page-button";

        if (active) {
            button.classList.add("active");
        }

        button.addEventListener("click", () => {

            currentPage = page;
            renderGallery();

        });

        return button;

    }

    // DISPLAY ITEMS AND PAGE BUTTONS

    function renderGallery() {

        const totalPages = Math.ceil(
            filteredCards.length / ITEMS_PER_PAGE
        );

        const startIndex =
            (currentPage - 1) * ITEMS_PER_PAGE;

        const endIndex =
            startIndex + ITEMS_PER_PAGE;

        const visibleCards = filteredCards.slice(
            startIndex,
            endIndex
        );

        allCards.forEach(card => {
            card.style.display = "none";
        });

        visibleCards.forEach(card => {
            card.style.display = "";
        });

        noResults.style.display =
            filteredCards.length === 0 ? "block" : "none";

        pagination.innerHTML = "";

        if (totalPages <= 1) {
            pagination.style.display = "none";
            return;
        }

        pagination.style.display = "flex";

        // PREVIOUS BUTTON

        const previousButton = document.createElement("button");

        previousButton.textContent = "← PREVIOUS";
        previousButton.className = "page-button";

        previousButton.disabled = currentPage === 1;

        previousButton.addEventListener("click", () => {

            if (currentPage > 1) {
                currentPage--;
                renderGallery();
            }

        });

        pagination.appendChild(previousButton);

        // NUMBERED PAGE BUTTONS

        for (let page = 1; page <= totalPages; page++) {

            pagination.appendChild(
                createPageButton(
                    page,
                    page,
                    currentPage === page
                )
            );

        }

        // NEXT BUTTON

        const nextButton = document.createElement("button");

        nextButton.textContent = "NEXT →";
        nextButton.className = "page-button";

        nextButton.disabled = currentPage === totalPages;

        nextButton.addEventListener("click", () => {

            if (currentPage < totalPages) {
                currentPage++;
                renderGallery();
            }

        });

        pagination.appendChild(nextButton);

    }

    // SEARCH ALL GALLERY ITEMS

    gallerySearch.addEventListener("input", () => {

        const searchText = gallerySearch.value
            .trim()
            .toLowerCase();

        filteredCards = allCards.filter(card => {

            const name = card.querySelector("h3")
                .textContent
                .toLowerCase();

            return name.includes(searchText);

        });

        currentPage = 1;

        renderGallery();

    });

    // INITIAL DISPLAY

    renderGallery();

}



// =====================================
// START WEBSITE
// =====================================

loadVideos();
