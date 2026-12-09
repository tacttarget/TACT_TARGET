
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";
    const STORAGE_BUCKET = "creator-assets";

    const form = document.getElementById("templateForm");
    const message = document.getElementById("templateMessage");
    const templateList = document.getElementById("templateList");

    const formHeading = document.getElementById("formHeading");
    const submitButton = document.getElementById("templateSubmit");
    const cancelButton = document.getElementById("cancelEdit");

    // IMAGE UPLOAD ELEMENTS
    const imageFileInput = document.getElementById("templateImageFile");
    const dropZone = document.getElementById("templateDropZone");
    const imagePreview = document.getElementById("templateImagePreview");
    const imageUploadStatus = document.getElementById("imageUploadStatus");
    const imageUrlInput = document.getElementById("templateImage");

    let editingTemplateId = null;
    let uploadingImage = false;
    let imageUploadFailed = false;

    // CHECK CREATOR LOGIN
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

    async function uploadTemplateImage(file) {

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

        // GET FILE EXTENSION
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

        // CREATE UNIQUE STORAGE FILE PATH
        const uniqueName =
            Date.now() + "-" +
            Math.random().toString(36).substring(2, 10) +
            "." + extension;

        const filePath = "templates/" + uniqueName;

        try {

            // UPLOAD TO SUPABASE STORAGE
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

            // SAVE URL IN HIDDEN INPUT
            imageUrlInput.value = imageUrl;

            // SHOW PREVIEW
            showImagePreview(imageUrl);

            imageUploadStatus.textContent =
                "Image uploaded successfully!";

        } catch (error) {

            console.error("Template image upload error:", error);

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
            await uploadTemplateImage(file);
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

        // UPDATE FILE INPUT
        const transfer = new DataTransfer();
        transfer.items.add(file);

        imageFileInput.files = transfer.files;

        await uploadTemplateImage(file);

    });


    // =====================================
    // RESET FORM
    // =====================================

    function resetTemplateForm() {

        editingTemplateId = null;

        form.reset();

        imageFileInput.value = "";
        imageUrlInput.value = "";

        showImagePreview("");

        imageUploadStatus.textContent = "";

        uploadingImage = false;
        imageUploadFailed = false;

        formHeading.textContent = "ADD NEW TEMPLATE";
        submitButton.textContent = "ADD TEMPLATE";

        cancelButton.hidden = true;

        message.textContent = "";

    }


    // =====================================
    // LOAD TEMPLATES
    // =====================================

    async function loadTemplates() {

        templateList.textContent = "Loading templates...";

        const { data, error } = await supabaseClient
            .from("templates")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            templateList.textContent = error.message;
            return;
        }

        templateList.replaceChildren();

        if (!data.length) {
            templateList.textContent = "No templates added yet.";
            return;
        }

        data.forEach(template => {

            const card = document.createElement("div");
            card.className = "creator-template-card";

            const title = document.createElement("h3");
            title.textContent = template.title;

            const description = document.createElement("p");
            description.textContent = template.description || "";

            const status = document.createElement("p");

            status.textContent = template.published
                ? "Status: Published"
                : "Status: Draft";

            // EDIT BUTTON
            const editButton = document.createElement("button");

            editButton.textContent = "EDIT";

            editButton.addEventListener("click", () => {

                editingTemplateId = template.id;

                document.getElementById("templateTitle").value =
                    template.title || "";

                document.getElementById("templateDescription").value =
                    template.description || "";

                imageUrlInput.value =
                    template.image_url || "";

                imageFileInput.value = "";

                showImagePreview(template.image_url || "");

                imageUploadStatus.textContent =
                    template.image_url
                        ? "Current template image"
                        : "";

                imageUploadFailed = false;

                document.getElementById("templateVideo").value =
                    template.video_url || "";

                document.getElementById("templateDownload").value =
                    template.download_url || "";

                document.getElementById("templatePublished").checked =
                    template.published === true;

                formHeading.textContent = "EDIT TEMPLATE";
                submitButton.textContent = "SAVE CHANGES";

                cancelButton.hidden = false;

                message.textContent =
                    "Editing: " + template.title;

                form.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            });


            // PUBLISH / UNPUBLISH BUTTON
            const publishButton = document.createElement("button");

            publishButton.textContent = template.published
                ? "UNPUBLISH"
                : "PUBLISH";

            publishButton.addEventListener("click", async () => {

                const newStatus = !template.published;

                const action = newStatus
                    ? "publish"
                    : "unpublish";

                if (!confirm(
                    `Are you sure you want to ${action} this template?`
                )) {
                    return;
                }

                publishButton.disabled = true;

                const { error } = await supabaseClient
                    .from("templates")
                    .update({
                        published: newStatus
                    })
                    .eq("id", template.id);

                if (error) {

                    alert(error.message);
                    publishButton.disabled = false;

                    return;
                }

                await loadTemplates();

            });


            // DELETE BUTTON
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", async () => {

                if (!confirm("Delete this template permanently?")) {
                    return;
                }

                const { error } = await supabaseClient
                    .from("templates")
                    .delete()
                    .eq("id", template.id);

                if (error) {
                    alert(error.message);
                    return;
                }

                if (editingTemplateId === template.id) {
                    resetTemplateForm();
                }

                await loadTemplates();

            });


            card.append(
                title,
                description,
                status,
                editButton,
                publishButton,
                deleteButton
            );

            templateList.appendChild(card);

        });

    }


    // =====================================
    // ADD OR UPDATE TEMPLATE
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

        message.textContent = editingTemplateId
            ? "Saving changes..."
            : "Adding template...";

        const templateData = {

            title: document.getElementById("templateTitle")
                .value.trim(),

            description: document.getElementById("templateDescription")
                .value.trim(),

            image_url: imageUrlInput.value.trim() || null,

            video_url: document.getElementById("templateVideo")
                .value.trim() || null,

            download_url: document.getElementById("templateDownload")
                .value.trim() || null,

            published: document.getElementById("templatePublished")
                .checked

        };


        let result;

        if (editingTemplateId) {

            // UPDATE EXISTING TEMPLATE
            result = await supabaseClient
                .from("templates")
                .update(templateData)
                .eq("id", editingTemplateId);

        } else {

            // INSERT NEW TEMPLATE
            result = await supabaseClient
                .from("templates")
                .insert([templateData]);

        }


        if (result.error) {

            message.textContent =
                "Error: " + result.error.message;

            submitButton.disabled = false;

            return;
        }

        message.textContent = editingTemplateId
            ? "Template updated successfully!"
            : "Template added successfully!";

        resetTemplateForm();

        await loadTemplates();

        submitButton.disabled = false;

    });


    // =====================================
    // CANCEL EDITING
    // =====================================

    cancelButton.addEventListener("click", () => {

        resetTemplateForm();

    });


    // =====================================
    // INITIAL LOAD
    // =====================================

    await loadTemplates();

});
