
document.addEventListener("DOMContentLoaded", async () => {

    try {

        // LOAD WEBSITE SETTINGS
        const { data: settings, error } = await supabaseClient
            .from("site_settings")
            .select("*")
            .eq("id", 1)
            .single();

        if (error) throw error;

        // APPLY BACKGROUND COLOUR
        if (settings.background_color) {

            document.body.style.backgroundColor =
                settings.background_color;

        }

        // APPLY ACCENT COLOUR
        if (settings.accent_color) {

            const accent = settings.accent_color;

            document.documentElement.style.setProperty(
                "--site-accent-color",
                accent
            );

            // CONVERT HEX COLOUR TO RGB
            const hex = accent.replace("#", "");

            const red = parseInt(hex.substring(0, 2), 16);
            const green = parseInt(hex.substring(2, 4), 16);
            const blue = parseInt(hex.substring(4, 6), 16);

            // LOAD EXISTING STYLESHEET
            const response = await fetch("style.css");

            if (!response.ok) {
                throw new Error("Could not load style.css");
            }

            let css = await response.text();

            // REPLACE ORIGINAL ACCENT COLOUR
            css = css.replace(
                /#B6FF00/gi,
                accent
            );

            // REPLACE LIME-GREEN GLOW COLOURS
            css = css.replace(
                /rgba\(\s*182\s*,\s*255\s*,\s*0\s*,/gi,
                `rgba(${red}, ${green}, ${blue},`
            );

            // APPLY UPDATED STYLES
            let themeStyle = document.getElementById(
                "dynamicWebsiteTheme"
            );

            if (!themeStyle) {

                themeStyle = document.createElement("style");
                themeStyle.id = "dynamicWebsiteTheme";
                document.head.appendChild(themeStyle);

            }

            themeStyle.textContent = css;

        }

        // APPLY BACKGROUND IMAGE
        if (settings.background_image_url) {

            document.body.style.backgroundImage =
                `url("${settings.background_image_url}")`;

            document.body.style.backgroundPosition = "center";
            document.body.style.backgroundSize = "cover";
            document.body.style.backgroundAttachment = "fixed";
            document.body.style.backgroundRepeat = "no-repeat";

        }

        // UPDATE WEBSITE LOGO
        if (settings.logo_url) {

            document.querySelectorAll(".logo-area img").forEach(logo => {

                logo.src = settings.logo_url;

            });

        }

        // UPDATE HOMEPAGE BANNER
        if (settings.banner_url) {

            const banner = document.querySelector(
                ".channel-banner img"
            );

            if (banner) {
                banner.src = settings.banner_url;
            }

        }

        // UPDATE WEBSITE FAVICON
        const faviconUrl =
            settings.favicon_url || settings.logo_url;

        if (faviconUrl) {

            let favicon = document.querySelector(
                "link[rel~='icon']"
            );

            if (!favicon) {

                favicon = document.createElement("link");
                favicon.rel = "icon";
                document.head.appendChild(favicon);

            }

            favicon.href = faviconUrl;

        }

        console.log("TACT_TARGET customization loaded!");

    } catch (error) {

        console.error(
            "Website customization error:",
            error
        );

    }

});
