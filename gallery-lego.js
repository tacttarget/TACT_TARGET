
document.addEventListener("DOMContentLoaded", async () => {

    const legoGrid = document.getElementById("legoGrid");

    if (!legoGrid) return;

    // LOAD PUBLISHED LEGO MOCs FROM SUPABASE
    const { data, error } = await supabaseClient
        .from("lego_mocs")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });

    if (error) {
        legoGrid.textContent = "Unable to load LEGO MOCs. Please try again later.";
        console.error("LEGO loading error:", error);
        return;
    }

    legoGrid.replaceChildren();

    if (!data.length) {
        legoGrid.textContent = "No LEGO MOCs available yet. Check back soon!";
        return;
    }

    // DISPLAY LEGO MOCs
    data.forEach(moc => {

        const card = document.createElement("article");
        card.className = "template-card";

        if (moc.image_url) {
            const image = document.createElement("img");
            image.src = moc.image_url;
            image.alt = moc.title + " Preview";
            image.className = "template-image";
            card.appendChild(image);
        }

        const title = document.createElement("h3");
        title.textContent = moc.title;
        card.appendChild(title);

        if (moc.description) {
            const description = document.createElement("p");
            description.textContent = moc.description;
            card.appendChild(description);
        }

        if (moc.download_url) {
            const download = document.createElement("a");
            download.href = moc.download_url;
            download.className = "template-download-button";
            download.textContent = "DOWNLOAD FILE ↗";
            download.target = "_blank";
            download.rel = "noopener noreferrer";
            card.appendChild(download);
        }

        if (moc.video_url) {
            const video = document.createElement("a");
            video.href = moc.video_url;
            video.className = "template-download-button";
            video.textContent = "WATCH VIDEO ↗";
            video.target = "_blank";
            video.rel = "noopener noreferrer";
            card.appendChild(video);
        }

        legoGrid.appendChild(card);

    });

});
