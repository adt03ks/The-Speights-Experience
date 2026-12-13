
/* ============================================
   OMNIPRESENCE VISITOR INTELLIGENCE
   Visitor Privacy Interface
============================================ */

(() => {

    "use strict";

    function initialize() {

        if (!window.OVI) return;

        if (!OVI.isApprovedPage()) return;

        if (document.getElementById("ovi-privacy")) {

            return;

        }

        const container =
            document.createElement("div");

        container.id = "ovi-privacy";

        container.innerHTML = `

            <section
                class="ovi-privacy-panel"
                id="ovi-privacy-panel"
                role="region"
                aria-labelledby="ovi-privacy-title"
                hidden
            >

                <div class="ovi-brand">

                    THE SPEIGHTS EXPERIENCE

                </div>

                <h2 id="ovi-privacy-title">

                    Your Experience. Your Privacy.

                </h2>

                <div class="ovi-gold-line"></div>

                <p>

                    We use optional website analytics
                    to understand how visitors explore
                    our homes, floor plans and community
                    information.

                </p>

                <p>

                    If you accept, we use a random
                    browser identifier to recognize
                    return visits and measure page
                    activity for up to 90 days.

                </p>

                <p>

                    Analytics are optional. Your choice
                    will not affect your ability to
                    explore our website.

                </p>
<p>
    Optional analytics use Cloudflare security
    verification to help prevent automated traffic.
    You may decline without affecting your
    ability to browse this website.
</p>
                <div
                    class="ovi-privacy-status"
                    id="ovi-privacy-status"
                    role="status"
                ></div>

                <div class="ovi-privacy-actions">

                    <button
                        type="button"
                        class="ovi-button ovi-decline"
                    >
                        Decline analytics
                    </button>

                    <button
                        type="button"
                        class="ovi-button ovi-accept"
                    >
                        Accept analytics
                    </button>

                </div>

                <button
                    type="button"
                    class="ovi-close-preferences"
                    hidden
                >
                    Close preferences
                </button>

               <div class="ovi-privacy-footer">

    <a
        href="/privacy-policy.html"
        class="ovi-policy-link"
        target="_blank"
        rel="noopener noreferrer"
    >
        Privacy Policy
    </a>

    <span class="ovi-footer-divider">
        |
    </span>

    Powered by OmniPresence Visitor Intelligence

</div>

            </section>

            <button
                class="ovi-preferences"
                type="button"
                aria-controls="ovi-privacy-panel"
                aria-expanded="false"
            >

                Privacy Preferences

            </button>

        `;

        document.body.appendChild(container);

        const panel =
            container.querySelector(
                ".ovi-privacy-panel"
            );

        const preferences =
            container.querySelector(
                ".ovi-preferences"
            );

        const accept =
            container.querySelector(
                ".ovi-accept"
            );

        const decline =
            container.querySelector(
                ".ovi-decline"
            );

        const close =
            container.querySelector(
                ".ovi-close-preferences"
            );

        const status =
            container.querySelector(
                ".ovi-privacy-status"
            );


        function refreshStatus() {

            const consent = OVI.getConsent();

            accept.disabled =
                consent === "blocked";

            decline.disabled =
                consent === "blocked";

            close.hidden =
                consent === "unset";

            if (consent === "accepted") {

                status.textContent =
                    "Optional analytics are enabled.";

            } else if (consent === "declined") {

                status.textContent =
                    "Optional analytics are disabled.";

            } else if (consent === "blocked") {

                status.textContent =
                    "Your browser privacy signal is being respected. Analytics are disabled.";

            } else {

                status.textContent = "";

            }

        }


        function showPanel(moveFocus = false) {

            refreshStatus();

            panel.hidden = false;

            preferences.hidden = true;

            preferences.setAttribute(

                "aria-expanded",

                "true"

            );

            if (moveFocus) {

                if (!decline.disabled) {

                    decline.focus();

                } else {

                    close.focus();

                }

            }

        }


        function hidePanel(moveFocus = false) {

            panel.hidden = true;

            preferences.hidden = false;

            preferences.setAttribute(

                "aria-expanded",

                "false"

            );

            if (moveFocus) {

                preferences.focus();

            }

        }


        accept.addEventListener("click", () => {

            if (OVI.setConsent("accepted")) {

                hidePanel(true);

            } else {

                status.textContent =
                    "Your preference could not be saved. Analytics will remain disabled.";

            }

        });


        decline.addEventListener("click", () => {

            if (OVI.setConsent("declined")) {

                hidePanel(true);

            } else {

                status.textContent =
                    "Analytics remain disabled, but your preference could not be saved.";

            }

        });


        preferences.addEventListener("click", () => {

            showPanel(true);

        });


        close.addEventListener("click", () => {

            hidePanel(true);

        });


        window.addEventListener(

            "ovi:consent-changed",

            () => {

                refreshStatus();

            }

        );


        if (OVI.getConsent() === "unset") {

            showPanel();

        } else {

            hidePanel();

        }

    }


    if (document.readyState === "loading") {

        document.addEventListener(

            "DOMContentLoaded",

            initialize,

            { once: true }

        );

    } else {

        initialize();

    }

})();
