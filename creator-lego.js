
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const form = document.getElementById("legoForm");
    const message = document.getElementById("legoMessage");
    const legoList = document.getElementById("legoList");

    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
        return;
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
                ? "Published"
                : "Draft";

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", async () => {

                if (!confirm("Delete this LEGO MOC?")) return;

                const { error } = await supabaseClient
                    .from("lego_mocs")
                    .delete()
                    .eq("id", moc.id);

                if (error) {
                    alert(error.message);
                    return;
                }

                loadLego();
            });

            card.append(title, description, status, deleteButton);
            legoList.appendChild(card);

        });
    }

    // ADD LEGO MOC
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        message.textContent = "Saving LEGO MOC...";

        const newMoc = {
            title: document.getElementById("legoTitle").value.trim(),
            description: document.getElementById("legoDescription").value.trim(),
            image_url: document.getElementById("legoImage").value.trim() || null,
            video_url: document.getElementById("legoVideo").value.trim() || null,
            download_url: document.getElementById("legoDownload").value.trim() || null,
            published: document.getElementById("legoPublished").checked
        };

        const { error } = await supabaseClient
            .from("lego_mocs")
            .insert([newMoc]);

        if (error) {
            message.textContent = "Error: " + error.message;
            return;
        }

        message.textContent = "LEGO MOC added successfully!";

        form.reset();

        loadLego();

    });

    // INITIAL LOAD
    await loadLego();

});
