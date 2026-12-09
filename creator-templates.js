
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const form = document.getElementById("templateForm");
    const message = document.getElementById("templateMessage");
    const templateList = document.getElementById("templateList");

    const formHeading = document.getElementById("formHeading");
    const submitButton = document.getElementById("templateSubmit");
    const cancelButton = document.getElementById("cancelEdit");

    let editingTemplateId = null;

    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
        return;
    }


    // RESET FORM
    function resetTemplateForm() {

        editingTemplateId = null;

        form.reset();

        formHeading.textContent = "ADD NEW TEMPLATE";
        submitButton.textContent = "ADD TEMPLATE";

        cancelButton.hidden = true;

        message.textContent = "";

    }


    // LOAD TEMPLATES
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

                document.getElementById("templateImage").value =
                    template.image_url || "";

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


    // ADD OR UPDATE TEMPLATE
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        submitButton.disabled = true;

        message.textContent = editingTemplateId
            ? "Saving changes..."
            : "Adding template...";

        const templateData = {

            title: document.getElementById("templateTitle")
                .value.trim(),

            description: document.getElementById("templateDescription")
                .value.trim(),

            image_url: document.getElementById("templateImage")
                .value.trim() || null,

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


    // CANCEL EDITING
    cancelButton.addEventListener("click", () => {

        resetTemplateForm();

    });


    // INITIAL LOAD
    await loadTemplates();

});
