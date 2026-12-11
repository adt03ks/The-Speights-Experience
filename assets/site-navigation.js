/* ==============================================
   THE SPEIGHTS EXPERIENCE
   CENTRALIZED WEBSITE NAVIGATION
   AngelaSpeights.com
============================================== */

(function () {

    "use strict";

    /* ==========================================
       MASTER NAVIGATION LINKS

       Manage your website navigation here.
       Connected menus will reflect these changes.
    ========================================== */

    const navigationLinks = [

        {
            label: "Home Page",
            href: "/index.html"
        },

        {
            label: "Life in Riceland",
            href: "/amenities.html"
        },

        {
            label: "Available Homes & Inventory Deals",
            href: "/inventory.html"
        },

        {
            label: "Explore Lot Opportunities",
            href: "/lot-opportunities.html"
        },

        {
            label: "Compare Floor Plans",
            href: "/floorplan-comparison.html"
        },

        {
            label: "Included Features",
            href: "/riceland-70-included-features.html"
        },

        {
            label: "Incentives & Special Offers",
            href: "/incentives/index.html"
        },

        {
            label: "Mortgage Calculator",
            href: "https://adt03ks.github.io/Speights-Mortgage-Calculator-/",
            external: true
        },

        {
            label: "Register with Angela Speights",
            href: "https://share-na2.hsforms.com/282sc8OMfSeaoRKMBnFYQ2Q42926n",
            external: true
        }

    ];

    /* ==========================================
       IDENTIFY CURRENT PAGE
    ========================================== */

    function normalizePath(path) {

        return path
            .replace(/\/index\.html$/i, "/")
            .replace(/\/+$/, "") || "/";

    }

    /* ==========================================
       BUILD CENTRALIZED NAVIGATION
    ========================================== */

    function initializeSiteNavigation() {

        const menus = document.querySelectorAll(
            "#navMenu, #mobileMenu, [data-site-navigation]"
        );

        const currentPath = normalizePath(
            window.location.pathname
        );

        menus.forEach(menu => {

            if (menu.dataset.navigationInitialized === "true") {
                return;
            }

            const fragment = document.createDocumentFragment();

            navigationLinks.forEach(item => {

                const link = document.createElement("a");

                link.href = item.href;
                link.textContent = item.label;

                if (item.external) {

                    link.target = "_blank";
                    link.rel = "noopener noreferrer";

                } else {

                    const linkPath = normalizePath(
                        new URL(
                            item.href,
                            window.location.origin
                        ).pathname
                    );

                    if (linkPath === currentPath) {

                        link.setAttribute(
                            "aria-current",
                            "page"
                        );

                        link.classList.add(
                            "current-page"
                        );

                    }

                }

                fragment.appendChild(link);

            });

            /* Replace only the menu contents.
               Existing menu container and styling remain. */

            menu.replaceChildren(fragment);

            menu.dataset.navigationInitialized = "true";

        });

    }

    if (document.querySelector(
        "#navMenu, #mobileMenu, [data-site-navigation]"
    )) {

        initializeSiteNavigation();

    } else if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeSiteNavigation
        );

    }

})();
