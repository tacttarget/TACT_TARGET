
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const form = document.getElementById("artForm");
    const titleInput = document.getElementById("artTitle");
    const descriptionInput = document.getElementById("artDescription");
    const imageInput = document.getElementById("artImage");
    const imageFile = document.getElementById("artImageFile");
    const dropZone = document.getElementById("artDropZone");
    const imagePreview = document.getElementById("artImagePreview");
    const uploadStatus = document.getElementById("imageUploadStatus");
    const publishedInput = document.getElementById("artPublished");
    const submitButton = document.getElementById("artSubmit");
    const cancelButton = document.getElementById("cancelEdit");
    const message = document.getElementById("artMessage");
    const artList = document.getElementById("artList");
    const formHeading = document.getElementById("formHeading");

    let artwork = [];
    let editingId = null;
    let selectedFile = null;


    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {

        await supabaseClient.auth.signOut();

        window.location.href = "creator.html";

        return;
    }


    // IMAGE PREVIEW
    function previewImage(file) {

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            uploadStatus.textContent = "Please select a JPG, PNG or WEBP image.";

            selectedFile = null;

            return;
        }

        if (file.size > 10 * 1024 * 1024) {

            uploadStatus.textContent = "Image must be smaller than 10 MB.";

            selectedFile = null;

            return;
        }

        selectedFile = file;

        imagePreview.src = URL.createObjectURL(file);
        imagePreview.style.display = "block";

        uploadStatus.textContent = "Image ready to upload!";
    }


    imageFile.addEventListener("change", () => {

        previewImage(imageFile.files[0]);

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

        const file = event.dataTransfer.files[0];

        if (!file) return;

        const transfer = new DataTransfer();

        transfer.items.add(file);

        imageFile.files = transfer.files;

        previewImage(file);

    });


    // UPLOAD IMAGE TO SUPABASE
    async function uploadArtworkImage(file) {

        const extension = file.name.split(".").pop().toLowerCase();

        const fileName =
            `art/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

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


    // LOAD ARTWORK
    async function loadArtwork() {

        artList.textContent = "Loading artwork...";

        const { data, error } = await supabaseClient
            .from("art_gallery")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {

            artList.textContent = "Could not load artwork: " + error.message;

            return;
        }

        artwork = data || [];

        renderArtwork();

    }


    // DISPLAY ARTWORK
    function renderArtwork() {

        artList.innerHTML = "";

        if (artwork.length === 0) {

            artList.textContent = "No artwork added yet.";

            return;
        }

        artwork.forEach((art) => {

            const card = document.createElement("div");

            card.className = "creator-item";

            const title = document.createElement("h3");
            title.textContent = art.title;

            const description = document.createElement("p");
            description.textContent = art.description || "";

            const image = document.createElement("img");

            image.src = art.image_url;
            image.alt = art.title;
            image.style.maxWidth = "220px";
            image.style.maxHeight = "180px";
            image.style.objectFit = "contain";
            image.style.borderRadius = "10px";

            const status = document.createElement("p");

            status.textContent = art.published ? "🟢 PUBLISHED" : "🟡 DRAFT";

            const editButton = document.createElement("button");

            editButton.textContent = "EDIT";

            editButton.addEventListener("click", () => {

                editArtwork(art);

            });

            const publishButton = document.createElement("button");

            publishButton.textContent =
                art.published ? "UNPUBLISH" : "PUBLISH";

            publishButton.addEventListener("click", () => {

                togglePublish(art);

            });

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", () => {

                deleteArtwork(art);

            });

            card.appendChild(title);
            card.appendChild(description);
            card.appendChild(image);
            card.appendChild(status);
            card.appendChild(editButton);
            card.appendChild(publishButton);
            card.appendChild(deleteButton);

            artList.appendChild(card);

        });

    }


    // ADD OR UPDATE ARTWORK
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        message.textContent = "";
        uploadStatus.textContent = "";

        submitButton.disabled = true;

        try {

            let finalImageURL = imageInput.value;

            if (selectedFile) {

                uploadStatus.textContent = "Uploading image...";

                finalImageURL = await uploadArtworkImage(selectedFile);

            }

            if (!finalImageURL) {

                throw new Error("Please select an artwork image.");

            }

            const artworkData = {

                title: titleInput.value.trim(),

                description: descriptionInput.value.trim(),

                image_url: finalImageURL,

                published: publishedInput.checked

            };

            if (editingId) {

                const { error } = await supabaseClient
                    .from("art_gallery")
                    .update(artworkData)
                    .eq("id", editingId);

                if (error) throw error;

                message.textContent = "Artwork updated successfully!";

            } else {

                const { error } = await supabaseClient
                    .from("art_gallery")
                    .insert([artworkData]);

                if (error) throw error;

                message.textContent = "Artwork added successfully!";

            }

            resetForm();

            await loadArtwork();

        } catch (error) {

            message.textContent = "Error: " + error.message;

        } finally {

            submitButton.disabled = false;

            uploadStatus.textContent = "";

        }

    });


    // EDIT ARTWORK
    function editArtwork(art) {

        editingId = art.id;

        titleInput.value = art.title;

        descriptionInput.value = art.description || "";

        imageInput.value = art.image_url;

        publishedInput.checked = art.published;

        imagePreview.src = art.image_url;

        imagePreview.style.display = "block";

        selectedFile = null;

        imageFile.value = "";

        formHeading.textContent = "EDIT ARTWORK";

        submitButton.textContent = "SAVE CHANGES";

        cancelButton.hidden = false;

        message.textContent = "Editing: " + art.title;

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }


    // PUBLISH OR UNPUBLISH
    async function togglePublish(art) {

        const { error } = await supabaseClient
            .from("art_gallery")
            .update({
                published: !art.published
            })
            .eq("id", art.id);

        if (error) {

            alert("Could not update artwork: " + error.message);

            return;
        }

        await loadArtwork();

    }


    // DELETE ARTWORK
    async function deleteArtwork(art) {

        if (!confirm(`Are you sure you want to delete "${art.title}"?`)) {

            return;
        }

        const { error } = await supabaseClient
            .from("art_gallery")
            .delete()
            .eq("id", art.id);

        if (error) {

            alert("Could not delete artwork: " + error.message);

            return;
        }

        if (editingId === art.id) {

            resetForm();

        }

        await loadArtwork();

    }


    // RESET FORM
    function resetForm() {

        form.reset();

        editingId = null;

        selectedFile = null;

        imageInput.value = "";

        imageFile.value = "";

        imagePreview.src = "";
        imagePreview.style.display = "none";

        uploadStatus.textContent = "";

        formHeading.textContent = "ADD NEW ARTWORK";

        submitButton.textContent = "ADD ARTWORK";

        cancelButton.hidden = true;

        message.textContent = "";

    }


    cancelButton.addEventListener("click", resetForm);


    // INITIAL LOAD
    await loadArtwork();

});
