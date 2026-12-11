
document.addEventListener("DOMContentLoaded", async () => {

    const socialContainer = document.querySelector(".social-links");

    if (!socialContainer || typeof supabaseClient === "undefined") return;

    try {

        const { data, error } = await supabaseClient
            .from("homepage_sections")
            .select("content")
            .eq("section_key", "social")
            .single();

        if (error) throw error;

        const links = data.content?.links;

        if (!Array.isArray(links)) return;

        // CLEAR THE OLD BUTTONS
        socialContainer.replaceChildren();

        // CREATE BUTTONS FROM SAVED LINKS
        links.forEach(link => {

            if (!link.name || !link.url) return;

            let parsedURL;

            try {
                parsedURL = new URL(link.url);
            } catch {
                return;
            }

            if (!["https:", "http:"].includes(parsedURL.protocol)) return;

            const button = document.createElement("a");

            button.href = parsedURL.href;
            button.target = "_blank";
            button.rel = "noopener noreferrer";

            const allowedStyles = [
                "youtube",
                "whatsapp",
                "instagram",
                "tiktok",
                "custom"
            ];

            const style = allowedStyles.includes(link.style)
                ? link.style
                : "custom";

            button.className = `social-button ${style}`;
            button.textContent = link.name;

            socialContainer.appendChild(button);

        });

        console.log("Social links loaded successfully!");

    } catch (error) {

        console.error("Social links loading error:", error);

    }

});
