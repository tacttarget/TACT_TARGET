
document.addEventListener("DOMContentLoaded", async () => {

    const homepage = document.querySelector(".homepage");

    if (!homepage || typeof supabaseClient === "undefined") return;

    // ONLY THESE FOUR SECTIONS CAN MOVE
    const movableSections = [
        "social",
        "videos",
        "gallery",
        "coming_soon"
    ];

    try {
        const { data: sections, error } = await supabaseClient
            .from("homepage_sections")
            .select("section_key, sort_order, is_visible")
            .in("section_key", movableSections)
            .order("sort_order", { ascending: true });

        if (error) throw error;

        const footer = homepage.querySelector("footer");
        const hero = homepage.querySelector(".hero");

        if (!footer || !hero) return;

        // FIND THE EXISTING HOMEPAGE ELEMENTS
        const elements = {
            social: homepage.querySelector(".social-links"),
            videos: homepage.querySelector(".video-section"),
            gallery: homepage.querySelector(".downloads"),
            coming_soon: homepage.querySelector(
                '[data-homepage-section="coming_soon"]'
            )
        };

        // APPLY VISIBILITY SETTINGS
        (sections || []).forEach(section => {
            const element = elements[section.section_key];

            if (!element) return;

            element.hidden = !section.is_visible;
        });

        // MOVE THE SECTIONS INTO THEIR SAVED ORDER
        (sections || []).forEach(section => {
            const element = elements[section.section_key];

            if (!element || !section.is_visible) return;

            homepage.insertBefore(element, footer);
        });

        console.log("TACT_TARGET homepage sections loaded!");

    } catch (error) {
        console.error("Homepage sections error:", error);
    }

});
