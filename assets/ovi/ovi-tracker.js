
/* ============================================
   OMNIPRESENCE VISITOR INTELLIGENCE
   AngelaSpeights.com
   Website Tracking Engine
   Version 1.0.0
============================================ */

(() => {

    "use strict";

    if (window.OVI) return;

    const script = document.currentScript;

    const MODE =
        script?.dataset.mode === "live"
            ? "live"
            : "preview";

    const ENDPOINT =
        "https://yyrynwzgtdopoqfognns.supabase.co/functions/v1/ovi-collect";

    const PREFIX =
    MODE === "preview"
        ? "ovi_preview_"
        : "ovi_";

const VERSION = "v2";

const KEYS = {

    consent: PREFIX + "consent_" + VERSION,

    visitor: PREFIX + "visitor_" + VERSION,

    session: PREFIX + "session_" + VERSION

};

    const SESSION_TIMEOUT = 30 * 60 * 1000;

    const CONSENT_DURATION =
        90 * 24 * 60 * 60 * 1000;

    const APPROVED_ORIGINS = new Set([

        "https://angelaspeights.com",

        "https://www.angelaspeights.com"

    ]);

    const APPROVED_PAGES = new Set([

        "/",
        "/index.html",
        "/inventory.html",
        "/home.html",
        "/floorplans.html",
        "/floor-plans.html",
        "/lot-opportunities.html",
        "/amenities.html",
        "/special-financing.html",
        "/riceland-70-incentive.html",
        "/contact.html"

    ]);

    const SOURCES = new Set([

        "direct",
        "google",
        "facebook",
        "instagram",
        "email",
        "sms",
        "other"

    ]);

    let pageTracked = false;

    let activeRequest = null;
let consentDeniedForPage = false;

    /* ========================================
       STORAGE UTILITIES
    ======================================== */

    function read(key) {

        try {

            return JSON.parse(
                localStorage.getItem(key)
            );

        } catch {

            return null;

        }

    }

    function write(key, value) {

        try {

            localStorage.setItem(
                key,
                JSON.stringify(value)
            );

            return true;

        } catch {

            return false;

        }

    }

    function remove(key) {

        try {

            localStorage.removeItem(key);

        } catch {}

    }

    function clearIdentifiers() {

        remove(KEYS.visitor);

        remove(KEYS.session);

    }


    /* ========================================
       VISITOR PRIVACY SIGNALS
    ======================================== */

    function privacyBlocked() {

        return (

            navigator.globalPrivacyControl === true ||

            navigator.doNotTrack === "1" ||

            window.doNotTrack === "1" ||

            navigator.msDoNotTrack === "1"

        );

    }

   
function getConsent() {

    if (privacyBlocked()) {

        consentDeniedForPage = true;

        activeRequest?.abort();

        remove(KEYS.consent);

        clearIdentifiers();

        return "blocked";

    }

    if (consentDeniedForPage) {

        return "declined";

    }

    const preference = read(KEYS.consent);

    if (

        !preference ||

        typeof preference.expires !== "number" ||

        Date.now() >= preference.expires

    ) {

        remove(KEYS.consent);

        clearIdentifiers();

        return "unset";

    }

    if (preference.status === "accepted") {

        return "accepted";

    }

    if (preference.status === "declined") {

        clearIdentifiers();

        return "declined";

    }

    clearIdentifiers();

    return "unset";

}


   
function setConsent(status) {

    if (

        status !== "accepted" &&

        status !== "declined"

    ) return false;


    if (privacyBlocked()) {

        consentDeniedForPage = true;

        activeRequest?.abort();

        remove(KEYS.consent);

        clearIdentifiers();

        return false;

    }


    if (status === "declined") {

        consentDeniedForPage = true;

        activeRequest?.abort();

        remove(KEYS.consent);

        clearIdentifiers();

        pageTracked = false;

    }


    const saved = write(KEYS.consent, {

        status,

        expires:
            Date.now() + CONSENT_DURATION

    });


    if (!saved) {

        consentDeniedForPage = true;

        activeRequest?.abort();

        remove(KEYS.consent);

        clearIdentifiers();

        return false;

    }


    consentDeniedForPage =
        status === "declined";


    window.dispatchEvent(

        new CustomEvent("ovi:consent-changed")

    );


    if (status === "accepted") {

        trackPage();

    }

    return true;

}


    /* ========================================
       REFERRAL SOURCE
    ======================================== */

    function referralSource() {

        const params =
            new URLSearchParams(location.search);

        const source = (
            params.get("utm_source") || ""
        ).toLowerCase();

        if (

            source === "facebook" ||
            source === "fb"

        ) return "facebook";

        if (

            source === "instagram" ||
            source === "ig"

        ) return "instagram";

        if (source === "google") return "google";

        if (source === "email") return "email";

        if (source === "sms") return "sms";

        if (!document.referrer) {

            return source ? "other" : "direct";

        }

        try {

            const referrer =
                new URL(document.referrer);

            const host =
                referrer.hostname.toLowerCase();

            if (

                host === "facebook.com" ||

                host.endsWith(".facebook.com")

            ) return "facebook";

            if (

                host === "instagram.com" ||

                host.endsWith(".instagram.com")

            ) return "instagram";

            if (

                host === "google.com" ||

                host.endsWith(".google.com")

            ) return "google";

            if (

                host === "angelaspeights.com" ||

                host === "www.angelaspeights.com"

            ) return "direct";

            return "other";

        } catch {

            return "other";

        }

    }


    /* ========================================
       DEVICE CLASSIFICATION
    ======================================== */

    function deviceType() {

        const ua = navigator.userAgent || "";

        if (

            /iPad|Tablet|PlayBook/i.test(ua) ||

            (

                /Android/i.test(ua) &&

                !/Mobile/i.test(ua)

            ) ||

            (

                /Macintosh/i.test(ua) &&

                navigator.maxTouchPoints > 1

            )

        ) return "tablet";

        if (

            navigator.userAgentData?.mobile === true ||

            /Mobile|iPhone|Android/i.test(ua)

        ) return "mobile";

        return ua ? "desktop" : "unknown";

    }


    /* ========================================
       VISITOR IDENTIFICATION
    ======================================== */

    function visitorId() {

        let visitor = read(KEYS.visitor);

        if (

            !visitor ||

            typeof visitor.id !== "string"

        ) {

            visitor = {

                id: crypto.randomUUID()

            };

            if (!write(KEYS.visitor, visitor)) {

                return null;

            }

        }

        return visitor.id;

    }


    /* ========================================
       SESSION MANAGEMENT
    ======================================== */

    function sessionId() {

        const now = Date.now();

        let session = read(KEYS.session);

        if (

            !session ||

            typeof session.id !== "string" ||

            typeof session.lastActivity !== "number" ||

            now - session.lastActivity >
                SESSION_TIMEOUT

        ) {

            session = {

                id: crypto.randomUUID(),

                lastActivity: now,

                source: referralSource()

            };

        }

        session.lastActivity = now;

        if (!write(KEYS.session, session)) {

            return null;

        }

        return session;

    }


    /* ========================================
       PROPERTY CLASSIFICATION
    ======================================== */

    function propertySlug() {

        if (location.pathname !== "/home.html") {

            return null;

        }

        const slug =

            new URLSearchParams(location.search)

                .get("slug");

        if (

            slug &&

            slug.length <= 150 &&

            /^\d{4,6}-[a-z0-9]+(?:-[a-z0-9]+)*$/
                .test(slug)

        ) {

            return slug;

        }

        return null;

    }


    /* ========================================
       COLLECT APPROVED PAGE VIEWS
    ======================================== */

    async function trackPage() {

        if (pageTracked || activeRequest) return;

        if (getConsent() !== "accepted") return;

        if (!APPROVED_PAGES.has(location.pathname)) {

            return;

        }

        if (

            MODE === "live" &&

            !APPROVED_ORIGINS.has(location.origin)

        ) return;

        if (

            !window.isSecureContext ||

            typeof crypto.randomUUID !== "function"

        ) return;

        const visitor = visitorId();

        const session = sessionId();

        if (!visitor || !session) return;

        const event = {

            consent: true,

            visitor_id: visitor,

            session_id: session.id,

            page_path: location.pathname,

            property_slug: propertySlug(),

            referral_source:

                SOURCES.has(session.source)

                    ? session.source

                    : "other",

            device_type: deviceType()

        };


        /* Preview mode never transmits data. */

        if (MODE === "preview") {

            pageTracked = true;

            console.info(

                "[OVI PREVIEW] Page view prepared:",

                {

                    page_path: event.page_path,

                    property_slug: event.property_slug,

                    referral_source:
                        event.referral_source,

                    device_type: event.device_type

                }

            );

            return;

        }


        /* Recheck consent immediately before sending. */

        if (getConsent() !== "accepted") return;

        const controller = new AbortController();

        activeRequest = controller;

        const timeout = setTimeout(

            () => controller.abort(),

            5000

        );

        try {

            const response = await fetch(ENDPOINT, {

                method: "POST",

                credentials: "omit",

                referrerPolicy: "no-referrer",

                headers: {

                    "Content-Type": "application/json"

                },

                body: JSON.stringify(event),

                signal: controller.signal

            });

            if (response.status === 204) {

                pageTracked = true;

            }

        } catch {

            // Analytics must never interrupt the website.

        } finally {

            clearTimeout(timeout);

            activeRequest = null;

        }

    }


    /* ========================================
       SYNCHRONIZE PRIVACY ACROSS BROWSER TABS
    ======================================== */

    window.addEventListener("storage", event => {

        if (

            event.key !== KEYS.consent &&

            event.key !== null

        ) return;

        if (getConsent() !== "accepted") {

            activeRequest?.abort();

            clearIdentifiers();

            pageTracked = false;

        }

        window.dispatchEvent(

            new CustomEvent("ovi:consent-changed")

        );

    });


    /* ========================================
       PUBLIC PRIVACY INTERFACE
    ======================================== */

    window.OVI = Object.freeze({

        mode: MODE,

        getConsent,

        setConsent,

        trackPage,

        isApprovedPage: () =>
            APPROVED_PAGES.has(location.pathname)

    });


    /* ========================================
       INITIALIZE
    ======================================== */

    function initialize() {

        if (getConsent() === "accepted") {

            trackPage();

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
