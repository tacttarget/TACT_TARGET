
document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const form = document.getElementById("templateForm");
    const message = document.getElementById("templateMessage");
    const templateList = document.getElementById("templateList");

    // CHECK CREATOR LOGIN
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user || user.id !== CREATOR_ID) {
        await supabaseClient.auth.signOut();
        window.location.href = "creator.html";
        return;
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
                ? "Published"
                : "Draft";

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", async () => {

                if (!confirm("Delete this template?")) return;

                const { error } = await supabaseClient
                    .from("templates")
                    .delete()
                    .eq("id", template.id);

                if (error) {
                    alert(error.message);
                    return;
                }

                loadTemplates();
            });

            card.append(title, description, status, deleteButton);
            templateList.appendChild(card);

        });
    }

    // ADD TEMPLATE
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        message.textContent = "Saving template...";

        const newTemplate = {
            title: document.getElementById("templateTitle").value.trim(),
            description: document.getElementById("templateDescription").value.trim(),
            image_url: document.getElementById("templateImage").value.trim() || null,
            video_url: document.getElementById("templateVideo").value.trim() || null,
            download_url: document.getElementById("templateDownload").value.trim() || null,
            published: document.getElementById("templatePublished").checked
        };

        const { error } = await supabaseClient
            .from("templates")
            .insert([newTemplate]);

        if (error) {
            message.textContent = "Error: " + error.message;
            return;
        }

        message.textContent = "Template added successfully!";

        form.reset();

        loadTemplates();

    });

    // INITIAL LOAD
    await loadTemplates();

});
