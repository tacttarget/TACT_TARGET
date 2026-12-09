
document.addEventListener("DOMContentLoaded", async () => {

    const status = document.getElementById("customizeStatus");
    const saveButton = document.getElementById("saveSettingsButton");
    const resetButton = document.getElementById("resetSettingsButton");

    // COLOUR INPUTS
    const backgroundColor = document.getElementById("backgroundColor");
    const accentColor = document.getElementById("accentColor");

    // IMAGE INPUTS
    const backgroundFile = document.getElementById("backgroundFile");
    const logoFile = document.getElementById("logoFile");
    const faviconFile = document.getElementById("faviconFile");
    const bannerFile = document.getElementById("bannerFile");

    // IMAGE PREVIEWS
    const backgroundPreview = document.getElementById("backgroundPreview");
    const logoPreview = document.getElementById("logoPreview");
    const faviconPreview = document.getElementById("faviconPreview");
    const bannerPreview = document.getElementById("bannerPreview");

    // CROPPER INSTANCES
    const croppers = {
        background: null,
        logo: null,
        favicon: null,
        banner: null
    };

    const CREATOR_UID = "2617497d-8788-41d4-a550-87ae106741e2";

    // ORIGINAL WEBSITE DEFAULTS
    const DEFAULT_BACKGROUND = "#0b0b0b";
    const DEFAULT_ACCENT = "#B6FF00";

    // CHECK CREATOR LOGIN
    const { data: authData, error: authError } =
        await supabaseClient.auth.getUser();

    if (
        authError ||
        !authData.user ||
        authData.user.id !== CREATOR_UID
    ) {
        window.location.href = "creator.html";
        return;
    }

    // LOAD SAVED SETTINGS
    const { data: settings, error: settingsError } =
        await supabaseClient
            .from("site_settings")
            .select("*")
            .eq("id", 1)
            .single();

    if (settingsError) {
        status.textContent = "Unable to load website settings.";
        console.error(settingsError);
        return;
    }

    // LOAD SAVED COLOURS
    backgroundColor.value =
        settings.background_color || DEFAULT_BACKGROUND;

    accentColor.value =
        settings.accent_color || DEFAULT_ACCENT;

    // LOAD EXISTING IMAGE PREVIEWS
    function loadPreview(preview, url) {
        if (url) {
            preview.src = url;
            preview.style.display = "block";
        }
    }

    loadPreview(backgroundPreview, settings.background_image_url);
    loadPreview(logoPreview, settings.logo_url);
    loadPreview(faviconPreview, settings.favicon_url);
    loadPreview(bannerPreview, settings.banner_url);

    status.textContent = "Customization settings loaded!";

    // IMAGE CROPPING
    function setupCropper(fileInput, preview, type) {

        fileInput.addEventListener("change", () => {

            const file = fileInput.files[0];

            if (!file) return;

            // CHECK IMAGE TYPE
            if (!file.type.startsWith("image/")) {
                status.textContent = "Please select an image file.";
                fileInput.value = "";
                return;
            }

            // CHECK FILE SIZE
            if (file.size > 10 * 1024 * 1024) {
                status.textContent =
                    "Please choose an image smaller than 10 MB.";
                fileInput.value = "";
                return;
            }

            const reader = new FileReader();

            reader.onload = () => {

                // DESTROY PREVIOUS CROPPER
                if (croppers[type]) {
                    croppers[type].destroy();
                    croppers[type] = null;
                }

                preview.onload = () => {

                    preview.style.display = "block";

                    // CHOOSE IMAGE SHAPE
                    let aspectRatio;

                    if (type === "logo" || type === "favicon") {
                        aspectRatio = 1;
                    } else if (type === "banner") {
                        aspectRatio = 16 / 5;
                    } else {
                        aspectRatio = 16 / 9;
                    }

                    // CREATE CROPPER
                    croppers[type] = new Cropper(preview, {

                        aspectRatio: aspectRatio,
                        viewMode: 1,
                        dragMode: "move",
                        autoCropArea: 0.9,
                        responsive: true,
                        background: false,
                        zoomable: true,
                        zoomOnWheel: true,
                        movable: true,
                        cropBoxMovable: true,
                        cropBoxResizable: true,
                        guides: true,
                        center: true

                    });

                    status.textContent =
                        "Drag to reposition, resize the crop area and use your mouse wheel to zoom.";

                };

                preview.src = reader.result;

            };

            reader.readAsDataURL(file);

        });

    }

    // CONNECT ALL FOUR IMAGE CROPPERS
    setupCropper(backgroundFile, backgroundPreview, "background");
    setupCropper(logoFile, logoPreview, "logo");
    setupCropper(faviconFile, faviconPreview, "favicon");
    setupCropper(bannerFile, bannerPreview, "banner");

    // UPLOAD CROPPED IMAGE TO SUPABASE
    async function uploadCroppedImage(cropper, fileName) {

        if (!cropper) return null;

        const canvas = cropper.getCroppedCanvas({

            maxWidth: 2500,
            maxHeight: 2500,
            imageSmoothingEnabled: true,
            imageSmoothingQuality: "high"

        });

        const blob = await new Promise(resolve => {
            canvas.toBlob(resolve, "image/png");
        });

        if (!blob) {
            throw new Error("Could not process the cropped image.");
        }

        const path =
            "branding/" + fileName + "-" + Date.now() + ".png";

        const { error: uploadError } =
            await supabaseClient.storage
                .from("creator-assets")
                .upload(path, blob, {

                    contentType: "image/png",
                    upsert: false

                });

        if (uploadError) throw uploadError;

        const { data: publicData } =
            supabaseClient.storage
                .from("creator-assets")
                .getPublicUrl(path);

        return publicData.publicUrl;

    }

    // SAVE WEBSITE SETTINGS
    saveButton.addEventListener("click", async () => {

        saveButton.disabled = true;
        status.textContent = "Saving website changes...";

        try {

            // KEEP EXISTING IMAGE URLS
            let backgroundUrl = settings.background_image_url;
            let logoUrl = settings.logo_url;
            let faviconUrl = settings.favicon_url;
            let bannerUrl = settings.banner_url;

            // UPLOAD NEW CROPPED IMAGES
            if (croppers.background) {
                backgroundUrl = await uploadCroppedImage(
                    croppers.background,
                    "background"
                );
            }

            if (croppers.logo) {
                logoUrl = await uploadCroppedImage(
                    croppers.logo,
                    "logo"
                );
            }

            if (croppers.favicon) {
                faviconUrl = await uploadCroppedImage(
                    croppers.favicon,
                    "favicon"
                );
            }

            if (croppers.banner) {
                bannerUrl = await uploadCroppedImage(
                    croppers.banner,
                    "banner"
                );
            }

            // PREPARE UPDATED SETTINGS
            const updatedSettings = {

                background_color: backgroundColor.value,
                accent_color: accentColor.value,

                background_image_url: backgroundUrl,
                logo_url: logoUrl,
                favicon_url: faviconUrl,
                banner_url: bannerUrl,

                updated_at: new Date().toISOString()

            };

            // SAVE TO DATABASE
            const { error: updateError } =
                await supabaseClient
                    .from("site_settings")
                    .update(updatedSettings)
                    .eq("id", 1);

            if (updateError) throw updateError;

            // UPDATE LOCAL SETTINGS
            Object.assign(settings, updatedSettings);

            // DESTROY CROPPERS
            destroyCroppers();

            // CLEAR FILE INPUTS
            clearFileInputs();

            status.textContent =
                "Website settings saved successfully!";

        } catch (error) {

            console.error("Customization save error:", error);

            status.textContent =
                "Save failed: " + error.message;

        } finally {

            saveButton.disabled = false;

        }

    });

    // DESTROY ALL CROPPERS
    function destroyCroppers() {

        Object.keys(croppers).forEach(type => {

            if (croppers[type]) {
                croppers[type].destroy();
                croppers[type] = null;
            }

        });

    }

    // CLEAR IMAGE INPUTS
    function clearFileInputs() {

        backgroundFile.value = "";
        logoFile.value = "";
        faviconFile.value = "";
        bannerFile.value = "";

    }

    // RESET IMAGE PREVIEWS
    function clearPreviews() {

        [
            backgroundPreview,
            logoPreview,
            faviconPreview,
            bannerPreview

        ].forEach(preview => {

            preview.removeAttribute("src");
            preview.style.display = "none";

        });

    }

    // RESET WEBSITE TO ORIGINAL DEFAULTS
    resetButton.addEventListener("click", async () => {

        const confirmed = confirm(
            "Reset the website to its original TACT_TARGET appearance?\n\nThis will clear all custom colours and images from the active website settings."
        );

        if (!confirmed) return;

        resetButton.disabled = true;
        saveButton.disabled = true;

        status.textContent = "Restoring original website settings...";

        try {

            // ORIGINAL WEBSITE SETTINGS
            const defaultSettings = {

                background_color: DEFAULT_BACKGROUND,
                accent_color: DEFAULT_ACCENT,

                background_image_url: null,
                logo_url: null,
                favicon_url: null,
                banner_url: null,

                updated_at: new Date().toISOString()

            };

            // UPDATE SUPABASE
            const { error: resetError } =
                await supabaseClient
                    .from("site_settings")
                    .update(defaultSettings)
                    .eq("id", 1);

            if (resetError) throw resetError;

            // UPDATE LOCAL SETTINGS
            Object.assign(settings, defaultSettings);

            // RESTORE COLOUR INPUTS
            backgroundColor.value = DEFAULT_BACKGROUND;
            accentColor.value = DEFAULT_ACCENT;

            // DESTROY ACTIVE CROPPERS
            destroyCroppers();

            // CLEAR FILE INPUTS
            clearFileInputs();

            // CLEAR PREVIEWS
            clearPreviews();

            status.textContent =
                "Website restored to its original appearance!";

        } catch (error) {

            console.error("Website reset error:", error);

            status.textContent =
                "Reset failed: " + error.message;

        } finally {

            resetButton.disabled = false;
            saveButton.disabled = false;

        }

    });

});
