
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";
    const STORAGE_BUCKET = "creator-assets";

    const form = document.getElementById("legoForm");
    const message = document.getElementById("legoMessage");
    const legoList = document.getElementById("legoList");

    const formHeading = document.getElementById("formHeading");
    const submitButton = document.getElementById("legoSubmit");
    const cancelButton = document.getElementById("cancelEdit");

    // IMAGE UPLOAD ELEMENTS
    const imageFileInput = document.getElementById("legoImageFile");
    const dropZone = document.getElementById("legoDropZone");
    const imagePreview = document.getElementById("legoImagePreview");
    const imageUploadStatus = document.getElementById("imageUploadStatus");
    const imageUrlInput = document.getElementById("legoImage");

    let editingMocId = null;
    let uploadingImage = false;
    let imageUploadFailed = false;


    // =====================================
    // CHECK CREATOR LOGIN
    // =====================================

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {

        await supabaseClient.auth.signOut();

        window.location.href = "creator.html";

        return;
    }


    // =====================================
    // IMAGE PREVIEW
    // =====================================

    function showImagePreview(url) {

        if (!url) {

            imagePreview.removeAttribute("src");
            imagePreview.style.display = "none";

            return;
        }

        imagePreview.src = url;
        imagePreview.style.display = "block";
    }


    // =====================================
    // UPLOAD IMAGE TO SUPABASE
    // =====================================

    async function uploadLegoImage(file) {

        if (!file) return;

        if (!file.type.startsWith("image/")) {

            imageUploadStatus.textContent =
                "Please select a valid image.";

            return;
        }

        uploadingImage = true;
        imageUploadFailed = false;

        imageUrlInput.value = "";

        imageUploadStatus.textContent =
            "Uploading image... Please wait.";

        let extension = file.name.split(".").pop().toLowerCase();

        const allowedExtensions = [
            "jpg", "jpeg", "png", "webp", "gif"
        ];

        if (!allowedExtensions.includes(extension)) {

            const mimeExtensions = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp",
                "image/gif": "gif"
            };

            extension = mimeExtensions[file.type];

            if (!extension) {

                imageUploadStatus.textContent =
                    "Unsupported image format.";

                uploadingImage = false;
                imageUploadFailed = true;

                return;
            }
        }

        // UNIQUE STORAGE FILE PATH
        const uniqueName =
            Date.now() + "-" +
            Math.random().toString(36).substring(2, 10) +
            "." + extension;

        const filePath = "lego/" + uniqueName;

        try {

            // UPLOAD TO SUPABASE
            const { data, error } = await supabaseClient
                .storage
                .from(STORAGE_BUCKET)
                .upload(filePath, file, {
                    cacheControl: "3600",
                    upsert: false,
                    contentType: file.type
                });

            if (error) {
                throw error;
            }

            // GET PUBLIC IMAGE URL
            const { data: publicData } = supabaseClient
                .storage
                .from(STORAGE_BUCKET)
                .getPublicUrl(data.path);

            const imageUrl = publicData.publicUrl;

            // SAVE IMAGE URL
            imageUrlInput.value = imageUrl;

            // SHOW PREVIEW
            showImagePreview(imageUrl);

            imageUploadStatus.textContent =
                "Image uploaded successfully!";

        } catch (error) {

            console.error("LEGO image upload error:", error);

            imageUploadStatus.textContent =
                "Upload failed: " + error.message;

            imageUploadFailed = true;

        } finally {

            uploadingImage = false;

        }
    }


    // =====================================
    // SELECT IMAGE
    // =====================================

    imageFileInput.addEventListener("change", async () => {

        const file = imageFileInput.files[0];

        if (file) {
            await uploadLegoImage(file);
        }

    });


    // =====================================
    // DRAG AND DROP
    // =====================================

    ["dragenter", "dragover"].forEach(eventName => {

        dropZone.addEventListener(eventName, event => {

            event.preventDefault();
            event.stopPropagation();

            dropZone.classList.add("drag-over");

        });

    });


    ["dragleave", "drop"].forEach(eventName => {

        dropZone.addEventListener(eventName, event => {

            event.preventDefault();
            event.stopPropagation();

            dropZone.classList.remove("drag-over");

        });

    });


    dropZone.addEventListener("drop", async event => {

        const files = event.dataTransfer.files;

        if (!files.length) return;

        const file = files[0];

        if (!file.type.startsWith("image/")) {

            imageUploadStatus.textContent =
                "Please drop an image file.";

            return;
        }

        const transfer = new DataTransfer();

        transfer.items.add(file);

        imageFileInput.files = transfer.files;

        await uploadLegoImage(file);

    });


    // =====================================
    // RESET FORM
    // =====================================

    function resetLegoForm() {

        editingMocId = null;

        form.reset();

        imageFileInput.value = "";
        imageUrlInput.value = "";

        showImagePreview("");

        imageUploadStatus.textContent = "";

        uploadingImage = false;
        imageUploadFailed = false;

        formHeading.textContent = "ADD NEW LEGO MOC";

        submitButton.textContent = "ADD LEGO MOC";

        cancelButton.hidden = true;

        message.textContent = "";

    }


    // =====================================
    // LOAD LEGO MOCs
    // =====================================

    async function loadLego() {

        legoList.textContent = "Loading LEGO MOCs...";

        const { data, error } = await supabaseClient
            .from("lego_mocs")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {

            legoList.textContent = error.message;

            return;
        }

        legoList.replaceChildren();

        if (!data.length) {

            legoList.textContent = "No LEGO MOCs added yet.";

            return;
        }


        data.forEach(moc => {

            const card = document.createElement("div");

            card.className = "creator-lego-card";


            const title = document.createElement("h3");

            title.textContent = moc.title;


            const description = document.createElement("p");

            description.textContent = moc.description || "";


            const status = document.createElement("p");

            status.textContent = moc.published
                ? "Status: Published"
                : "Status: Draft";


            // EDIT BUTTON
            const editButton = document.createElement("button");

            editButton.textContent = "EDIT";

            editButton.addEventListener("click", () => {

                editingMocId = moc.id;

                document.getElementById("legoTitle").value =
                    moc.title || "";

                document.getElementById("legoDescription").value =
                    moc.description || "";

                imageUrlInput.value =
                    moc.image_url || "";

                imageFileInput.value = "";

                showImagePreview(moc.image_url || "");

                imageUploadStatus.textContent =
                    moc.image_url
                        ? "Current LEGO image"
                        : "";

                imageUploadFailed = false;

                document.getElementById("legoVideo").value =
                    moc.video_url || "";

                document.getElementById("legoDownload").value =
                    moc.download_url || "";

                document.getElementById("legoPublished").checked =
                    moc.published === true;

                formHeading.textContent = "EDIT LEGO MOC";

                submitButton.textContent = "SAVE CHANGES";

                cancelButton.hidden = false;

                message.textContent = "Editing: " + moc.title;

                form.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            });


            // PUBLISH / UNPUBLISH BUTTON
            const publishButton = document.createElement("button");

            publishButton.textContent = moc.published
                ? "UNPUBLISH"
                : "PUBLISH";

            publishButton.addEventListener("click", async () => {

                const newStatus = !moc.published;

                const action = newStatus
                    ? "publish"
                    : "unpublish";

                if (!confirm(
                    `Are you sure you want to ${action} this LEGO MOC?`
                )) {
                    return;
                }

                publishButton.disabled = true;

                const { error } = await supabaseClient
                    .from("lego_mocs")
                    .update({
                        published: newStatus
                    })
                    .eq("id", moc.id);

                if (error) {

                    alert(error.message);

                    publishButton.disabled = false;

                    return;
                }

                await loadLego();

            });


            // DELETE BUTTON
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", async () => {

                if (!confirm(
                    "Delete this LEGO MOC permanently?"
                )) {
                    return;
                }

                const { error } = await supabaseClient
                    .from("lego_mocs")
                    .delete()
                    .eq("id", moc.id);

                if (error) {

                    alert(error.message);

                    return;
                }

                if (editingMocId === moc.id) {
                    resetLegoForm();
                }

                await loadLego();

            });


            card.append(
                title,
                description,
                status,
                editButton,
                publishButton,
                deleteButton
            );

            legoList.appendChild(card);

        });

    }


    // =====================================
    // ADD OR UPDATE LEGO MOC
    // =====================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (uploadingImage) {

            message.textContent =
                "Please wait for the image upload to finish.";

            return;
        }

        if (imageUploadFailed) {

            message.textContent =
                "The image upload failed. Please select the image again.";

            return;
        }

        submitButton.disabled = true;

        message.textContent = editingMocId
            ? "Saving changes..."
            : "Adding LEGO MOC...";


        const mocData = {

            title: document.getElementById("legoTitle")
                .value.trim(),

            description: document.getElementById("legoDescription")
                .value.trim(),

            image_url: imageUrlInput.value.trim() || null,

            video_url: document.getElementById("legoVideo")
                .value.trim() || null,

            download_url: document.getElementById("legoDownload")
                .value.trim() || null,

            published: document.getElementById("legoPublished")
                .checked

        };


        let result;

        if (editingMocId) {

            // UPDATE EXISTING LEGO MOC
            result = await supabaseClient
                .from("lego_mocs")
                .update(mocData)
                .eq("id", editingMocId);

        } else {

            // INSERT NEW LEGO MOC
            result = await supabaseClient
                .from("lego_mocs")
                .insert([mocData]);

        }


        if (result.error) {

            message.textContent =
                "Error: " + result.error.message;

            submitButton.disabled = false;

            return;
        }


        message.textContent = editingMocId
            ? "LEGO MOC updated successfully!"
            : "LEGO MOC added successfully!";

        resetLegoForm();

        await loadLego();

        submitButton.disabled = false;

    });


    // =====================================
    // CANCEL EDITING
    // =====================================

    cancelButton.addEventListener("click", () => {

        resetLegoForm();

    });


    // =====================================
    // INITIAL LOAD
    // =====================================

    await loadLego();

});
