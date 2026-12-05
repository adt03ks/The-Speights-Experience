/* ==============================================
   SHARED WEBSITE BACK NAVIGATION
============================================== */

function getSafeReturnPage() {

    const params = new URLSearchParams(
        window.location.search
    );

    const returnPage = params.get("return");

    function validate(value) {

        if (!value) return null;

        try {

            const url = new URL(
                value,
                window.location.origin
            );

            if (
                url.origin !== window.location.origin ||
                url.username ||
                url.password
            ) {
                return null;
            }

            if (url.href === window.location.href) {
                return null;
            }

            return url.href;

        } catch {

            return null;

        }

    }

    const explicitReturn = validate(returnPage);

    if (explicitReturn) {
        return explicitReturn;
    }

    const previousPage = validate(document.referrer);

    if (previousPage) {
        return previousPage;
    }

    const slug = params.get("home");

    if (
        slug &&
        /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
    ) {

        return "/home.html?slug=" +
            encodeURIComponent(slug);

    }

    return "/inventory.html";

}

function initializeBackNavigation() {

    document
        .querySelectorAll("[data-page-back]")
        .forEach(link => {

            link.href = getSafeReturnPage();

        });

}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeBackNavigation
    );

} else {

    initializeBackNavigation();

}
