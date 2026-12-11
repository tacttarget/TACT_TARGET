document.addEventListener("DOMContentLoaded", async () => {

    const CREATOR_ID = "2617497d-8788-41d4-a550-87ae106741e2";

    const sectionList = document.getElementById("homepageSectionList");
    const builderStatus = document.getElementById("builderStatus");
    const preview = document.getElementById("homepagePreview");

    // THE THREE MAIN HOMEPAGE SECTIONS
    const movableSections = [
        "social",
        "videos",
        "gallery"
    ];

    const sectionNames = {
        social: "Social Media Links",
        videos: "Latest Videos",
        gallery: "Gallery"
    };

    let sections = [];

    function showStatus(message) {
        if (builderStatus) {
            builderStatus.textContent = message;
        }
    }

    // CHECK CREATOR LOGIN
    try {
        const { data: { user }, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError || !user || user.id !== CREATOR_ID) {
            await supabaseClient.auth.signOut();
            window.location.href = "creator.html";
            return;
        }

        await loadSections();

    } catch (error) {
        console.error("Homepage builder error:", error);
        showStatus("Something went wrong. Check the console.");
    }

    // LOAD THREE MAIN SECTIONS
    async function loadSections() {
        sectionList.innerHTML = "<p>Loading sections...</p>";

        const { data, error } = await supabaseClient
            .from("homepage_sections")
            .select("*")
            .in("section_key", movableSections)
            .order("sort_order", { ascending: true });

        if (error) {
            console.error(error);
            sectionList.innerHTML =
                "<p>Could not load homepage sections.</p>";
            showStatus(error.message);
            return;
        }

        sections = data || [];
        renderSections();
        showStatus("Homepage sections loaded!");
    }

    // DISPLAY SECTION CONTROLS
    function renderSections() {
        sectionList.innerHTML = "";

        sections.forEach((section, index) => {
            const item = document.createElement("div");
            item.className = "homepage-section-item";

            const title = document.createElement("h3");
            title.textContent =
                sectionNames[section.section_key];

            const visibility = document.createElement("p");
            visibility.textContent = section.is_visible
                ? "Status: Visible"
                : "Status: Hidden";

            visibility.style.color = section.is_visible
                ? "#B6FF00"
                : "#ff7777";

            const controls = document.createElement("div");
            controls.className = "section-controls";

            const upButton = document.createElement("button");
            upButton.textContent = "↑ Up";
            upButton.disabled = index === 0;
            upButton.addEventListener("click", () => {
                moveSection(index, -1);
            });

            const downButton = document.createElement("button");
            downButton.textContent = "↓ Down";
            downButton.disabled = index === sections.length - 1;
            downButton.addEventListener("click", () => {
                moveSection(index, 1);
            });

            const visibilityButton = document.createElement("button");
            visibilityButton.textContent = section.is_visible
                ? "Hide"
                : "Show";
            visibilityButton.addEventListener("click", () => {
                toggleVisibility(section);
            });

            controls.appendChild(upButton);
            controls.appendChild(downButton);
            controls.appendChild(visibilityButton);

            item.appendChild(title);
            item.appendChild(visibility);
            item.appendChild(controls);

            sectionList.appendChild(item);
        });

        if (sections.length === 0) {
            sectionList.innerHTML =
                "<p>No homepage sections found.</p>";
        }
    }

    // MOVE SECTION UP OR DOWN
    async function moveSection(index, direction) {
        const newIndex = index + direction;

        if (newIndex < 0 || newIndex >= sections.length) return;

        const currentSection = sections[index];
        const otherSection = sections[newIndex];

        showStatus("Updating section order...");

        const currentOrder = currentSection.sort_order;
        const otherOrder = otherSection.sort_order;

        const firstUpdate = await supabaseClient
            .from("homepage_sections")
            .update({ sort_order: otherOrder })
            .eq("section_key", currentSection.section_key);

        if (firstUpdate.error) {
            showStatus(firstUpdate.error.message);
            return;
        }

        const secondUpdate = await supabaseClient
            .from("homepage_sections")
            .update({ sort_order: currentOrder })
            .eq("section_key", otherSection.section_key);

        if (secondUpdate.error) {
            showStatus(secondUpdate.error.message);
            await loadSections();
            return;
        }

        await loadSections();
        refreshPreview();
        showStatus("Section order updated!");
    }

    // HIDE OR SHOW SECTION
    async function toggleVisibility(section) {
        const newVisibility = !section.is_visible;

        showStatus("Updating visibility...");

        const { error } = await supabaseClient
            .from("homepage_sections")
            .update({ is_visible: newVisibility })
            .eq("section_key", section.section_key);

        if (error) {
            console.error(error);
            showStatus(error.message);
            return;
        }

        await loadSections();
        refreshPreview();

        showStatus(
            newVisibility
                ? "Section is now visible!"
                : "Section is now hidden!"
        );
    }

    // REFRESH HOMEPAGE PREVIEW
    function refreshPreview() {
        if (preview) {
            preview.src = "index.html?preview=" + Date.now();
        }
    }

});