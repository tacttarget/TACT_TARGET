
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const form = document.getElementById("liveryForm");
    const titleInput = document.getElementById("liveryTitle");
    const descriptionInput = document.getElementById("liveryDescription");

    const imageFiles = document.getElementById("liveryImageFiles");
    const dropZone = document.getElementById("liveryDropZone");
    const imagePreview = document.getElementById("liveryImagePreview");
    const uploadStatus = document.getElementById("imageUploadStatus");

    const windowCodeInput = document.getElementById("windowLiveryCode");
    const bodyCodeInput = document.getElementById("bodyLiveryCode");

    const publishedInput = document.getElementById("liveryPublished");
    const submitButton = document.getElementById("liverySubmit");
    const cancelButton = document.getElementById("cancelEdit");
    const message = document.getElementById("liveryMessage");
    const liveryList = document.getElementById("liveryList");
    const formHeading = document.getElementById("formHeading");

    let liveries = [];
    let editingId = null;
    let selectedFiles = [];
    let existingImages = [];

    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
        return;
    }

    // SELECT AND VALIDATE IMAGES
    function validateFiles(files) {

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        const validFiles = [];

        for (const file of files) {

            if (!allowedTypes.includes(file.type)) {
                throw new Error(
                    `${file.name}: Please use JPG, PNG or WEBP.`
                );
            }

            if (file.size > 10 * 1024 * 1024) {
                throw new Error(
                    `${file.name}: Image must be smaller than 10 MB.`
                );
            }

            validFiles.push(file);
        }

        return validFiles;
    }

    // IMAGE PREVIEWS
    function renderImagePreviews() {

        imagePreview.innerHTML = "";

        existingImages.forEach((url, index) => {

            createPreviewCard(url, "Existing image", () => {

                existingImages.splice(index, 1);
                renderImagePreviews();

            });

        });

        selectedFiles.forEach((file, index) => {

            const url = URL.createObjectURL(file);

            createPreviewCard(url, file.name, () => {

                selectedFiles.splice(index, 1);
                renderImagePreviews();

            });

        });

    }

    function createPreviewCard(url, name, removeCallback) {

        const card = document.createElement("div");
        card.className = "image-preview-item";

        const image = document.createElement("img");
        image.src = url;
        image.alt = name;

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "REMOVE IMAGE";

        removeButton.addEventListener("click", removeCallback);

        card.appendChild(image);
        card.appendChild(removeButton);

        imagePreview.appendChild(card);

    }

    function addSelectedFiles(files) {

        try {

            const validFiles = validateFiles(files);

            selectedFiles.push(...validFiles);

            renderImagePreviews();

            uploadStatus.textContent =
                `${selectedFiles.length} new image(s) selected.`;

        } catch (error) {

            uploadStatus.textContent = error.message;

        }

    }

    imageFiles.addEventListener("change", () => {

        addSelectedFiles(Array.from(imageFiles.files));

        // Allow selecting the same file again.
        imageFiles.value = "";

    });

    // DRAG AND DROP
    dropZone.addEventListener("dragover", (event) => {

        event.preventDefault();
        dropZone.classList.add("drag-over");

    });

    dropZone.addEventListener("dragleave", () => {

        dropZone.classList.remove("drag-over");

    });

    dropZone.addEventListener("drop", (event) => {

        event.preventDefault();
        dropZone.classList.remove("drag-over");

        addSelectedFiles(Array.from(event.dataTransfer.files));

    });

    // UPLOAD ONE IMAGE
    async function uploadLiveryImage(file) {

        const extension = file.name.split(".").pop().toLowerCase();

        const fileName =
            `fr-legends/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

        const { error } = await supabaseClient.storage
            .from("creator-assets")
            .upload(fileName, file, {
                cacheControl: "3600",
                upsert: false
            });

        if (error) throw error;

        const { data } = supabaseClient.storage
            .from("creator-assets")
            .getPublicUrl(fileName);

        return data.publicUrl;

    }

    // LOAD LIVERIES
    async function loadLiveries() {

        liveryList.textContent = "Loading liveries...";

        const { data, error } = await supabaseClient
            .from("fr_legends_liveries")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {

            liveryList.textContent =
                "Could not load liveries: " + error.message;

            return;
        }

        liveries = data || [];

        renderLiveries();

    }

    // GET IMAGE ARRAY
    function getLiveryImages(livery) {

        if (Array.isArray(livery.image_urls) &&
            livery.image_urls.length > 0) {

            return livery.image_urls;

        }

        // Support older entries that only have image_url.
        return livery.image_url ? [livery.image_url] : [];

    }

    // DISPLAY LIVERIES
    function renderLiveries() {

        liveryList.innerHTML = "";

        if (liveries.length === 0) {

            liveryList.textContent = "No liveries added yet.";
            return;

        }

        liveries.forEach((livery) => {

            const card = document.createElement("div");
            card.className = "creator-item";

            const title = document.createElement("h3");
            title.textContent = livery.title;

            const description = document.createElement("p");
            description.textContent = livery.description || "";

            const imagesContainer = document.createElement("div");
            imagesContainer.className = "image-preview-grid";

            getLiveryImages(livery).forEach((url) => {

                const image = document.createElement("img");

                image.src = url;
                image.alt = livery.title;

                image.style.width = "100%";
                image.style.height = "120px";
                image.style.objectFit = "cover";
                image.style.borderRadius = "10px";

                imagesContainer.appendChild(image);

            });

            const status = document.createElement("p");

            status.textContent =
                livery.published ? "🟢 PUBLISHED" : "🟡 DRAFT";

            const editButton = document.createElement("button");
            editButton.textContent = "EDIT";

            editButton.addEventListener("click", () => {
                editLivery(livery);
            });

            const publishButton = document.createElement("button");

            publishButton.textContent =
                livery.published ? "UNPUBLISH" : "PUBLISH";

            publishButton.addEventListener("click", () => {
                togglePublish(livery);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", () => {
                deleteLivery(livery);
            });

            card.appendChild(title);
            card.appendChild(description);
            card.appendChild(imagesContainer);
            card.appendChild(status);
            card.appendChild(editButton);
            card.appendChild(publishButton);
            card.appendChild(deleteButton);

            liveryList.appendChild(card);

        });

    }

    // ADD OR UPDATE LIVERY
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        message.textContent = "";
        uploadStatus.textContent = "";

        submitButton.disabled = true;

        try {

            let finalImages = [...existingImages];

            if (selectedFiles.length > 0) {

                for (let i = 0; i < selectedFiles.length; i++) {

                    uploadStatus.textContent =
                        `Uploading image ${i + 1} of ${selectedFiles.length}...`;

                    const url = await uploadLiveryImage(selectedFiles[i]);

                    finalImages.push(url);

                }

            }

            if (finalImages.length === 0) {

                throw new Error("Please add at least one vehicle image.");

            }

            const liveryData = {

                title: titleInput.value.trim(),

                description: descriptionInput.value.trim(),

                image_urls: finalImages,

                // Keep the first image in the old column for compatibility.
                image_url: finalImages[0],

                window_livery_code: windowCodeInput.value.trim(),

                body_livery_code: bodyCodeInput.value.trim(),

                published: publishedInput.checked

            };

            if (editingId) {

                const { error } = await supabaseClient
                    .from("fr_legends_liveries")
                    .update(liveryData)
                    .eq("id", editingId);

                if (error) throw error;

                message.textContent = "Livery updated successfully!";

            } else {

                const { error } = await supabaseClient
                    .from("fr_legends_liveries")
                    .insert([liveryData]);

                if (error) throw error;

                message.textContent = "Livery added successfully!";

            }

            resetForm();

            await loadLiveries();

        } catch (error) {

            message.textContent = "Error: " + error.message;

        } finally {

            submitButton.disabled = false;
            uploadStatus.textContent = "";

        }

    });

    // EDIT LIVERY
    function editLivery(livery) {

        editingId = livery.id;

        titleInput.value = livery.title;

        descriptionInput.value = livery.description || "";

        windowCodeInput.value = livery.window_livery_code || "";

        bodyCodeInput.value = livery.body_livery_code || "";

        existingImages = [...getLiveryImages(livery)];

        selectedFiles = [];

        imageFiles.value = "";

        renderImagePreviews();

        publishedInput.checked = livery.published;

        formHeading.textContent = "EDIT LIVERY";

        submitButton.textContent = "SAVE CHANGES";

        cancelButton.hidden = false;

        message.textContent = "Editing: " + livery.title;

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }

    // PUBLISH OR UNPUBLISH
    async function togglePublish(livery) {

        const { error } = await supabaseClient
            .from("fr_legends_liveries")
            .update({
                published: !livery.published
            })
            .eq("id", livery.id);

        if (error) {

            alert("Could not update livery: " + error.message);
            return;

        }

        await loadLiveries();

    }

    // DELETE LIVERY
    async function deleteLivery(livery) {

        if (!confirm(`Are you sure you want to delete "${livery.title}"?`)) {
            return;
        }

        const { error } = await supabaseClient
            .from("fr_legends_liveries")
            .delete()
            .eq("id", livery.id);

        if (error) {

            alert("Could not delete livery: " + error.message);
            return;

        }

        if (editingId === livery.id) {
            resetForm();
        }

        await loadLiveries();

    }

    // RESET FORM
    function resetForm() {

        form.reset();

        editingId = null;

        selectedFiles = [];
        existingImages = [];

        imageFiles.value = "";

        imagePreview.innerHTML = "";

        uploadStatus.textContent = "";

        formHeading.textContent = "ADD NEW LIVERY";

        submitButton.textContent = "ADD LIVERY";

        cancelButton.hidden = true;

        message.textContent = "";

    }

    cancelButton.addEventListener("click", resetForm);

    // INITIAL LOAD
    await loadLiveries();

});
