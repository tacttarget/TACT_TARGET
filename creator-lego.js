
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const form = document.getElementById("legoForm");
    const message = document.getElementById("legoMessage");
    const legoList = document.getElementById("legoList");

    const formHeading = document.getElementById("formHeading");
    const submitButton = document.getElementById("legoSubmit");
    const cancelButton = document.getElementById("cancelEdit");

    let editingMocId = null;


    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {

        await supabaseClient.auth.signOut();

        window.location.href = "creator.html";

        return;
    }


    // RESET FORM
    function resetLegoForm() {

        editingMocId = null;

        form.reset();

        formHeading.textContent = "ADD NEW LEGO MOC";
        submitButton.textContent = "ADD LEGO MOC";

        cancelButton.hidden = true;

        message.textContent = "";

    }


    // LOAD LEGO MOCs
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

                document.getElementById("legoImage").value =
                    moc.image_url || "";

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


    // ADD OR UPDATE LEGO MOC
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        submitButton.disabled = true;

        message.textContent = editingMocId
            ? "Saving changes..."
            : "Adding LEGO MOC...";


        const mocData = {

            title: document.getElementById("legoTitle")
                .value.trim(),

            description: document.getElementById("legoDescription")
                .value.trim(),

            image_url: document.getElementById("legoImage")
                .value.trim() || null,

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


    // CANCEL EDITING
    cancelButton.addEventListener("click", () => {

        resetLegoForm();

    });


    // INITIAL LOAD
    await loadLego();

});
