
document.addEventListener("DOMContentLoaded", async () => {

    // =====================================
    // TACT_TARGET - FR LEGENDS LIVERY MANAGER
    // =====================================

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    // FORM ELEMENTS
    const form = document.getElementById("liveryForm");
    const titleInput = document.getElementById("liveryTitle");
    const descriptionInput = document.getElementById("liveryDescription");

    // THUMBNAIL ELEMENTS
    const thumbnailInput = document.getElementById("liveryThumbnail");
    const thumbnailDropZone = document.getElementById("thumbnailDropZone");
    const thumbnailStatus = document.getElementById("thumbnailStatus");

    // ADDITIONAL GALLERY IMAGE ELEMENTS
    const imageFiles = document.getElementById("liveryImageFiles");
    const dropZone = document.getElementById("liveryDropZone");
    const galleryImageCount = document.getElementById("galleryImageCount");
    const uploadStatus = document.getElementById("imageUploadStatus");

    // LIVERY DETAILS
    const windowCodeInput = document.getElementById("windowLiveryCode");
    const bodyCodeInput = document.getElementById("bodyLiveryCode");
    const publishedInput = document.getElementById("liveryPublished");

    // BUTTONS AND DISPLAY
    const submitButton = document.getElementById("liverySubmit");
    const cancelButton = document.getElementById("cancelEdit");
    const message = document.getElementById("liveryMessage");
    const liveryList = document.getElementById("liveryList");
    const formHeading = document.getElementById("formHeading");


    // =====================================
    // STATE
    // =====================================

    let liveries = [];

    let editingId = null;

    let selectedThumbnailFile = null;
    let existingThumbnailUrl = "";

    let selectedFiles = [];
    let existingImages = [];


    // =====================================
    // CHECK CREATOR LOGIN
    // =====================================

    const {
        data: { user },
        error: authError
    } = await supabaseClient.auth.getUser();

    if (authError || !user || user.id !== CREATOR_ID) {
        window.location.href = "creator-login.html";
        return;
    }


    // =====================================
    // HELPER FUNCTIONS
    // =====================================

    function escapeHTML(value) {

        return String(value || "").replace(/[&<>"']/g, character => {

            const characters = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return characters[character];
        });
    }


    function showMessage(text, type = "success") {

        message.textContent = text;
        message.className = type;
    }


    function showUploadStatus(text, type = "") {

        uploadStatus.textContent = text;
        uploadStatus.className = type;
    }


    function isValidImage(file) {

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        const maximumSize = 10 * 1024 * 1024;

        return (
            allowedTypes.includes(file.type) &&
            file.size <= maximumSize
        );
    }


    // =====================================
    // IMAGE COUNT DISPLAY
    // =====================================

    function updateImageCounts() {

        if (selectedThumbnailFile) {

            thumbnailStatus.textContent =
                `New thumbnail selected: ${selectedThumbnailFile.name}`;

        } else if (existingThumbnailUrl) {

            thumbnailStatus.textContent =
                "Existing thumbnail will be kept.";

        } else {

            thumbnailStatus.textContent =
                "No thumbnail selected.";
        }


        const totalGalleryImages =
            existingImages.length + selectedFiles.length;

        galleryImageCount.textContent =
            `${totalGalleryImages} additional image${totalGalleryImages === 1 ? "" : "s"} selected.`;
    }


    // =====================================
    // GET LEGACY GALLERY IMAGES
    // =====================================

    function getAdditionalImages(livery) {

        const images = Array.isArray(livery.image_urls)
            ? livery.image_urls
            : [];

        const thumbnail = livery.image_url || "";

        if (!images.length) {
            return [];
        }

        if (thumbnail && images[0] === thumbnail) {
            return images.slice(1);
        }

        return thumbnail
            ? images.filter(url => url !== thumbnail)
            : [...images];
    }


    function getThumbnail(livery) {

        if (livery.image_url) {
            return livery.image_url;
        }

        const images = Array.isArray(livery.image_urls)
            ? livery.image_urls
            : [];

        return images[0] || "";
    }


    // =====================================
    // UPLOAD IMAGE TO SUPABASE STORAGE
    // =====================================

    async function uploadLiveryImage(file) {

        const extension = file.name
            .split(".")
            .pop()
            .toLowerCase();

        const fileName =
            `${Date.now()}-${Math.random().toString(36).substring(2, 10)}.${extension}`;

        const filePath = `fr-legends/${fileName}`;

        const { error: uploadError } =
            await supabaseClient.storage
                .from("creator-assets")
                .upload(filePath, file, {
                    cacheControl: "3600",
                    upsert: false,
                    contentType: file.type
                });

        if (uploadError) {
            throw uploadError;
        }

        const { data } = supabaseClient.storage
            .from("creator-assets")
            .getPublicUrl(filePath);

        return data.publicUrl;
    }


    // =====================================
    // THUMBNAIL FILE SELECTION
    // =====================================

    function handleThumbnailSelection(file) {

        if (!file) return;

        if (!isValidImage(file)) {

            showUploadStatus(
                "Invalid thumbnail. Use JPG, PNG or WEBP under 10 MB.",
                "error"
            );

            return;
        }

        selectedThumbnailFile = file;

        showUploadStatus("");
        updateImageCounts();
    }


    thumbnailInput.addEventListener("change", () => {

        const file = thumbnailInput.files[0];

        handleThumbnailSelection(file);

        thumbnailInput.value = "";
    });


    // =====================================
    // THUMBNAIL DRAG AND DROP
    // =====================================

    thumbnailDropZone.addEventListener("dragover", event => {

        event.preventDefault();

        thumbnailDropZone.classList.add("drag-over");
    });


    thumbnailDropZone.addEventListener("dragleave", event => {

        event.preventDefault();

        thumbnailDropZone.classList.remove("drag-over");
    });


    thumbnailDropZone.addEventListener("drop", event => {

        event.preventDefault();
        event.stopPropagation();

        thumbnailDropZone.classList.remove("drag-over");

        const file = event.dataTransfer.files[0];

        handleThumbnailSelection(file);
    });


    // =====================================
    // ADDITIONAL GALLERY IMAGE SELECTION
    // =====================================

    function handleGallerySelection(files) {

        const newFiles = Array.from(files);

        if (!newFiles.length) return;

        const validFiles = [];

        for (const file of newFiles) {

            if (!isValidImage(file)) {

                showUploadStatus(
                    `${file.name} was skipped. Use JPG, PNG or WEBP under 10 MB.`,
                    "error"
                );

                continue;
            }

            validFiles.push(file);
        }

        selectedFiles.push(...validFiles);

        updateImageCounts();
    }


    imageFiles.addEventListener("change", () => {

        handleGallerySelection(imageFiles.files);

        imageFiles.value = "";
    });


    // =====================================
    // GALLERY DRAG AND DROP
    // =====================================

    dropZone.addEventListener("dragover", event => {

        event.preventDefault();

        dropZone.classList.add("drag-over");
    });


    dropZone.addEventListener("dragleave", event => {

        event.preventDefault();

        dropZone.classList.remove("drag-over");
    });


    dropZone.addEventListener("drop", event => {

        event.preventDefault();
        event.stopPropagation();

        dropZone.classList.remove("drag-over");

        handleGallerySelection(event.dataTransfer.files);
    });


    // =====================================
    // LOAD LIVERIES
    // =====================================

    async function loadLiveries() {

        const { data, error } = await supabaseClient
            .from("fr_legends_liveries")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {

            console.error(error);

            liveryList.innerHTML =
                "<p>Could not load liveries.</p>";

            return;
        }

        liveries = data || [];

        renderLiveries();
    }


    // =====================================
    // RENDER CREATOR LIVERY LIST
    // NO IMAGE THUMBNAILS
    // =====================================

    function renderLiveries() {

        liveryList.innerHTML = "";

        if (!liveries.length) {

            liveryList.innerHTML =
                "<p>No FR Legends liveries have been added yet.</p>";

            return;
        }


        liveries.forEach(livery => {

            const card = document.createElement("div");

            card.className = "livery-admin-card";


            // IMAGE THUMBNAIL REMOVED FROM ADMIN LIST.
            // ONLY TEXT AND MANAGEMENT BUTTONS ARE DISPLAYED.

            card.innerHTML = `

                <div class="livery-admin-details">

                    <h3>${escapeHTML(livery.title)}</h3>

                    <p>${escapeHTML(livery.description)}</p>

                    <p class="livery-status">

                        ${livery.published ? "Published" : "Draft"}

                    </p>

                    <div class="livery-actions">

                        <button
                            type="button"
                            class="edit-button"
                            data-action="edit"
                            data-id="${livery.id}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="publish-button"
                            data-action="publish"
                            data-id="${livery.id}">
                            ${livery.published ? "Unpublish" : "Publish"}
                        </button>

                        <button
                            type="button"
                            class="delete-button"
                            data-action="delete"
                            data-id="${livery.id}">
                            Delete
                        </button>

                    </div>

                </div>

            `;

            liveryList.appendChild(card);
        });
    }


    // =====================================
    // EDIT LIVERY
    // =====================================

    function editLivery(id) {

        const livery = liveries.find(item => item.id === id);

        if (!livery) return;

        editingId = id;

        titleInput.value = livery.title || "";
        descriptionInput.value = livery.description || "";

        windowCodeInput.value =
            livery.window_livery_code || "";

        bodyCodeInput.value =
            livery.body_livery_code || "";

        publishedInput.checked = !!livery.published;


        // LOAD EXISTING THUMBNAIL.
        existingThumbnailUrl = getThumbnail(livery);

        selectedThumbnailFile = null;


        // LOAD ONLY ADDITIONAL GALLERY IMAGES.
        existingImages = getAdditionalImages(livery);

        selectedFiles = [];


        formHeading.textContent = "EDIT FR LEGENDS LIVERY";

        submitButton.textContent = "UPDATE LIVERY";

        cancelButton.style.display = "inline-block";


        showMessage("");
        showUploadStatus("");

        updateImageCounts();

        form.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }


    // =====================================
    // PUBLISH / UNPUBLISH
    // =====================================

    async function togglePublish(id) {

        const livery = liveries.find(item => item.id === id);

        if (!livery) return;

        const { error } = await supabaseClient
            .from("fr_legends_liveries")
            .update({
                published: !livery.published
            })
            .eq("id", id);

        if (error) {

            console.error(error);

            showMessage(
                "Could not update publishing status.",
                "error"
            );

            return;
        }

        showMessage(
            livery.published
                ? "Livery unpublished successfully."
                : "Livery published successfully."
        );

        await loadLiveries();
    }


    // =====================================
    // DELETE LIVERY
    // =====================================

    async function deleteLivery(id) {

        const confirmed = confirm(
            "Are you sure you want to delete this livery?"
        );

        if (!confirmed) return;

        const { error } = await supabaseClient
            .from("fr_legends_liveries")
            .delete()
            .eq("id", id);

        if (error) {

            console.error(error);

            showMessage(
                "Could not delete this livery.",
                "error"
            );

            return;
        }

        showMessage("Livery deleted successfully.");

        await loadLiveries();
    }


    // =====================================
    // LIST BUTTON EVENTS
    // =====================================

    liveryList.addEventListener("click", async event => {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;

        if (action === "edit") {
            editLivery(id);
        }

        if (action === "publish") {
            await togglePublish(id);
        }

        if (action === "delete") {
            await deleteLivery(id);
        }
    });


    // =====================================
    // SAVE / UPDATE LIVERY
    // =====================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const title = titleInput.value.trim();

        const description = descriptionInput.value.trim();

        if (!title) {

            showMessage(
                "Please enter a livery title.",
                "error"
            );

            return;
        }


        // A NEW LIVERY MUST HAVE A THUMBNAIL.
        if (!editingId && !selectedThumbnailFile) {

            showMessage(
                "Please select a main thumbnail image.",
                "error"
            );

            return;
        }


        // VALIDATE THE THUMBNAIL AGAIN.
        if (
            selectedThumbnailFile &&
            !isValidImage(selectedThumbnailFile)
        ) {

            showMessage(
                "The thumbnail image is invalid.",
                "error"
            );

            return;
        }


        // VALIDATE GALLERY IMAGES AGAIN.
        if (!selectedFiles.every(isValidImage)) {

            showMessage(
                "One or more gallery images are invalid.",
                "error"
            );

            return;
        }


        submitButton.disabled = true;

        submitButton.textContent = editingId
            ? "UPDATING..."
            : "UPLOADING...";

        showMessage("");
        showUploadStatus("Preparing images...");


        try {

            // =====================================
            // UPLOAD / KEEP THUMBNAIL
            // =====================================

            let thumbnailUrl = existingThumbnailUrl;

            if (selectedThumbnailFile) {

                showUploadStatus("Uploading thumbnail...");

                thumbnailUrl = await uploadLiveryImage(
                    selectedThumbnailFile
                );
            }


            if (!thumbnailUrl) {

                throw new Error(
                    "A thumbnail image is required."
                );
            }


            // =====================================
            // UPLOAD ADDITIONAL GALLERY IMAGES
            // =====================================

            const finalGalleryImages = [...existingImages];

            for (let i = 0; i < selectedFiles.length; i++) {

                showUploadStatus(
                    `Uploading gallery image ${i + 1} of ${selectedFiles.length}...`
                );

                const imageUrl = await uploadLiveryImage(
                    selectedFiles[i]
                );

                finalGalleryImages.push(imageUrl);
            }


            // =====================================
            // DATABASE DATA
            // =====================================

            const liveryData = {

                title: title,

                description: description,

                // ONE MAIN THUMBNAIL.
                image_url: thumbnailUrl,

                // ONLY ADDITIONAL GALLERY IMAGES.
                image_urls: finalGalleryImages,

                window_livery_code:
                    windowCodeInput.value.trim(),

                body_livery_code:
                    bodyCodeInput.value.trim(),

                published: publishedInput.checked
            };


            // =====================================
            // INSERT OR UPDATE
            // =====================================

            let databaseError = null;


            if (editingId) {

                const { error } = await supabaseClient
                    .from("fr_legends_liveries")
                    .update(liveryData)
                    .eq("id", editingId);

                databaseError = error;

            } else {

                const { error } = await supabaseClient
                    .from("fr_legends_liveries")
                    .insert([liveryData]);

                databaseError = error;
            }


            if (databaseError) {
                throw databaseError;
            }


            // =====================================
            // SUCCESS
            // =====================================

            showMessage(
                editingId
                    ? "Livery updated successfully!"
                    : "New livery added successfully!"
            );

            showUploadStatus("");

            resetForm();

            await loadLiveries();

        } catch (error) {

            console.error(error);

            showMessage(
                error.message || "Something went wrong while saving.",
                "error"
            );

            showUploadStatus(
                "Please check the images and try again.",
                "error"
            );

        } finally {

            submitButton.disabled = false;

            submitButton.textContent = editingId
                ? "UPDATE LIVERY"
                : "ADD LIVERY";
        }
    });


    // =====================================
    // RESET FORM
    // =====================================

    function resetForm() {

        form.reset();

        editingId = null;

        selectedThumbnailFile = null;
        existingThumbnailUrl = "";

        selectedFiles = [];
        existingImages = [];

        thumbnailInput.value = "";
        imageFiles.value = "";

        formHeading.textContent = "ADD NEW FR LEGENDS LIVERY";

        submitButton.textContent = "ADD LIVERY";

        cancelButton.style.display = "none";

        showMessage("");
        showUploadStatus("");

        updateImageCounts();
    }


    // =====================================
    // CANCEL EDIT
    // =====================================

    cancelButton.addEventListener("click", () => {

        resetForm();
    });


    // =====================================
    // INITIAL LOAD
    // =====================================

    updateImageCounts();

    cancelButton.style.display = "none";

    await loadLiveries();

});
