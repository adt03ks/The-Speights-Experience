
/* ============================================
   OMNIPRESENCE VISITOR INTELLIGENCE
   Cloudflare Security Module
============================================ */

(() => {

    "use strict";

    const SITE_KEY =
        "0x4AAAAAAGuAdZchletmIIBu";

    let loading = null;


    function loadTurnstile() {

        if (window.turnstile?.render) {

            return Promise.resolve(window.turnstile);

        }

        if (loading) return loading;

        loading = new Promise((resolve, reject) => {

            const script =
                document.createElement("script");

            let settled = false;

            const timer = setTimeout(() => {

                finish(false);

            }, 15000);

            function finish(success) {

                if (settled) return;

                settled = true;

                clearTimeout(timer);

                if (success) {

                    resolve(window.turnstile);

                } else {

                    script.remove();

                    loading = null;

                    reject(
                        new Error("Security service unavailable")
                    );

                }

            }

            script.src =
                "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

            script.async = true;

            script.onload = () => {

                if (window.turnstile?.ready) {

                    window.turnstile.ready(
                        () => finish(true)
                    );

                } else {

                    finish(false);

                }

            };

            script.onerror = () => finish(false);

            document.head.appendChild(script);

        });

        return loading;

    }


    async function getToken(action, signal) {

        if (

            window.OVI?.getConsent() !== "accepted" ||

            signal?.aborted

        ) {

            throw new Error("Consent required");

        }

        const api = await loadTurnstile();

        if (

            window.OVI?.getConsent() !== "accepted" ||

            signal?.aborted

        ) {

            throw new Error("Consent withdrawn");

        }


        return new Promise((resolve, reject) => {

            const container =
                document.createElement("div");

            container.className =
                "ovi-security-challenge";

            document.body.appendChild(container);

            let widgetId = null;

            let finished = false;

            const timer = setTimeout(() => {

                finish(null);

            }, 45000);


            function finish(token) {

                if (finished) return;

                finished = true;

                clearTimeout(timer);

                signal?.removeEventListener(
                    "abort",
                    cancel
                );

                if (widgetId !== null) {

                    try {

                        api.remove(widgetId);

                    } catch {}

                }

                container.remove();

                if (

                    token &&

                    !signal?.aborted &&

                    window.OVI?.getConsent() === "accepted"

                ) {

                    resolve(token);

                } else {

                    reject(
                        new Error("Security verification stopped")
                    );

                }

            }

            function cancel() {

                finish(null);

            }

            signal?.addEventListener(
                "abort",
                cancel,
                { once: true }
            );

            if (signal?.aborted) {

                cancel();

                return;

            }

            try {

                widgetId = api.render(container, {

                    sitekey: SITE_KEY,

                    action,

                    appearance: "interaction-only",

                    theme: "auto",

                    callback: token => finish(token),

                    "error-callback": () => finish(null),

                    "expired-callback": () => finish(null),

                    "timeout-callback": () => finish(null),

                    retry: "never"

                });

                if (finished) {

                    api.remove(widgetId);

                }

            } catch {

                finish(null);

            }

        });

    }

    window.OVISecurity = Object.freeze({

        getToken

    });

})();
