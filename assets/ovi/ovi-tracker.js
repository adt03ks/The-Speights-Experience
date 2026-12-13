
/* ==============================================
   OMNIPRESENCE VISITOR INTELLIGENCE
   Secure Website Tracking Engine
   Version 5
============================================== */

(() => {

    "use strict";

    if (window.OVI) return;

    const MODE =
        document.currentScript?.dataset.mode === "live"
            ? "live"
            : "preview";

    const ENDPOINT =
        "https://yyrynwzgtdopoqfognns.supabase.co/functions/v1/ovi-collect";

    const ORIGINS = new Set([
        "https://angelaspeights.com",
        "https://www.angelaspeights.com"
    ]);

    const APPROVED_PAGES = new Map([
        ["/", "homepage"],
        ["/index.html", "homepage"],
        ["/inventory.html", "inventory"],
        ["/home.html", "property"],
        ["/floorplans.html", "floorplan"],
        ["/floor-plans.html", "floorplan"],
        ["/lot-opportunities.html", "homesite"],
        ["/amenities.html", "amenities"],
        ["/special-financing.html", "financing"],
        ["/riceland-70-incentive.html", "incentives"],
        ["/contact.html", "contact"]
    ]);

    const PREFIX =
        MODE === "preview"
            ? "ovi_preview_"
            : "ovi_";

    const KEYS = {
        consent: PREFIX + "consent_v3",
        visitor: PREFIX + "visitor_v3",
        session: PREFIX + "session_v3"
    };

    const CONSENT_DURATION =
        90 * 24 * 60 * 60 * 1000;

    const SESSION_DURATION =
        30 * 60 * 1000;

    const UUID_PATTERN =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    let activeRequest = null;
    let pageTracked = false;
    let storageFailure = false;


    /* ==========================================
       BROWSER STORAGE
    ========================================== */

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

            const serialized = JSON.stringify(value);

            localStorage.setItem(key, serialized);

            return localStorage.getItem(key)
                === serialized;

        } catch {

            return false;

        }

    }

    function remove(key) {

        try {

            localStorage.removeItem(key);

            return localStorage.getItem(key) === null;

        } catch {

            return false;

        }

    }

    function clearIdentifiers() {

        const visitorRemoved =
            remove(KEYS.visitor);

        const sessionRemoved =
            remove(KEYS.session);

        return visitorRemoved && sessionRemoved;

    }


    /* Remove obsolete OVI browser storage only. */

    for (const prefix of ["ovi_", "ovi_preview_"]) {

        for (const version of ["v1", "v2"]) {

            for (const type of [
                "consent", "visitor", "session"
            ]) {

                remove(prefix + type + "_" + version);

            }

        }

    }


    /* ==========================================
       PRIVACY AND CONSENT
    ========================================== */

    function privacyBlocked() {

        return (

            navigator.globalPrivacyControl === true ||

            navigator.doNotTrack === "1" ||

            window.doNotTrack === "1"

        );

    }

    function stopCollection() {

        activeRequest?.abort();

    }

    function getConsent() {

        if (privacyBlocked()) {

            stopCollection();

            remove(KEYS.consent);

            clearIdentifiers();

            return "blocked";

        }

        if (storageFailure) {

            stopCollection();

            return "declined";

        }

        const preference = read(KEYS.consent);

        if (

            !preference ||

            !Number.isFinite(preference.expires) ||

            Date.now() >= preference.expires

        ) {

            stopCollection();

            remove(KEYS.consent);

            clearIdentifiers();

            return "unset";

        }

        if (preference.status === "accepted") {

            return "accepted";

        }

        stopCollection();

        clearIdentifiers();

        return preference.status === "declined"
            ? "declined"
            : "unset";

    }

    function notifyConsentChanged() {

        window.dispatchEvent(

            new CustomEvent("ovi:consent-changed", {

                detail: {
                    status: getConsent()
                }

            })

        );

    }

    function setConsent(status) {

        if (

            status !== "accepted" &&

            status !== "declined"

        ) return false;

        if (privacyBlocked()) {

            stopCollection();

            remove(KEYS.consent);

            clearIdentifiers();

            notifyConsentChanged();

            return false;

        }

        let identifiersCleared = true;

        if (status === "declined") {

            stopCollection();

            storageFailure = true;

            remove(KEYS.consent);

            identifiersCleared =
                clearIdentifiers();

        }

        const saved = write(KEYS.consent, {

            status,

            expires:
                Date.now() + CONSENT_DURATION

        });

        storageFailure = !saved;

        if (!saved) {

            stopCollection();

            remove(KEYS.consent);

            clearIdentifiers();

            console.warn(
                "[OVI] Privacy preference could not be saved. Analytics stopped for this page."
            );

        }

        notifyConsentChanged();

        if (saved && status === "accepted") {

            trackPage();

        }

        return saved && identifiersCleared;

    }


    /* ==========================================
       VISITOR AND SESSION IDENTIFIERS
    ========================================== */

    function getVisitor() {

        if (getConsent() !== "accepted") {

            return null;

        }

        let visitor = read(KEYS.visitor);

        if (

            typeof visitor !== "string" ||

            !UUID_PATTERN.test(visitor)

        ) {

            visitor = crypto.randomUUID();

            if (!write(KEYS.visitor, visitor)) {

                return null;

            }

        }

        return visitor;

    }

    function getReferralSource() {

        try {

            const params =
                new URLSearchParams(location.search);

            const source = (
                params.get("utm_source") || ""
            ).toLowerCase();

            if (["email", "sms"].includes(source)) {

                return source;

            }

            if (source === "facebook") return "facebook";

            if (source === "instagram") return "instagram";

            if (source === "google") return "google";

            if (!document.referrer) return "direct";

            const host =
                new URL(document.referrer)
                    .hostname.toLowerCase();

            function matches(domain) {

                return host === domain ||
                    host.endsWith("." + domain);

            }

            if (matches("google.com")) return "google";

            if (
                matches("facebook.com") ||
                matches("fb.com")
            ) return "facebook";

            if (matches("instagram.com")) {

                return "instagram";

            }

            return "other";

        } catch {

            return "other";

        }

    }

    function getSession() {

        if (getConsent() !== "accepted") {

            return null;

        }

        let session = read(KEYS.session);

        const now = Date.now();

        if (

            !session ||

            typeof session.id !== "string" ||

            !UUID_PATTERN.test(session.id) ||

            !Number.isFinite(session.lastActivity) ||

            session.lastActivity > now ||

            now - session.lastActivity >= SESSION_DURATION

        ) {

            session = {

                id: crypto.randomUUID(),

                source: getReferralSource(),

                lastActivity: now

            };

        } else {

            session.lastActivity = now;

        }

        return write(KEYS.session, session)
            ? session
            : null;

    }


    /* ==========================================
       APPROVED WEBSITE ACTIVITY
    ========================================== */

    function isApprovedPage() {

        return APPROVED_PAGES.has(location.pathname);

    }

    function getDeviceType() {

        const ua = navigator.userAgent || "";

        if (

            /iPad|Tablet/i.test(ua) ||

            (
                /Android/i.test(ua) &&
                !/Mobile/i.test(ua)
            ) ||

            (
                navigator.platform === "MacIntel" &&
                navigator.maxTouchPoints > 1
            )

        ) {

            return "tablet";

        }

        if (/Mobile|iPhone|Android/i.test(ua)) {

            return "mobile";

        }

        return ua ? "desktop" : "unknown";

    }

    function getPropertySlug() {

        if (location.pathname !== "/home.html") {

            return null;

        }

        const slug =
            new URLSearchParams(location.search)
                .get("slug");

        if (

            typeof slug === "string" &&

            slug.length <= 150 &&

            /^\d{4,6}-[a-z0-9]+(?:-[a-z0-9]+)*$/
                .test(slug)

        ) {

            return slug;

        }

        return null;

    }

    function buildEvent() {

        if (getConsent() !== "accepted") return null;

        const visitor = getVisitor();

        const session = getSession();

        if (!visitor || !session) {

            clearIdentifiers();

            return null;

        }

        return {

            consent: true,

            visitor_id: visitor,

            session_id: session.id,

            page_path: location.pathname,

            property_slug: getPropertySlug(),

            referral_source: session.source,

            device_type: getDeviceType()

        };

    }


    /* ==========================================
       SECURE COLLECTION
    ========================================== */

    async function sendEvent(event, action) {

        if (

            activeRequest ||

            !ORIGINS.has(location.origin) ||

            getConsent() !== "accepted" ||

            typeof window.OVISecurity?.getToken
                !== "function"

        ) {

            return null;

        }

        const controller = new AbortController();

        activeRequest = controller;

        let timeout = null;

        try {

            const token =
                await window.OVISecurity.getToken(

                    action,

                    controller.signal

                );

            if (

                controller.signal.aborted ||

                getConsent() !== "accepted"

            ) {

                return null;

            }

            timeout = setTimeout(
                () => controller.abort(),
                10000
            );

            const response = await fetch(ENDPOINT, {

                method: "POST",

                credentials: "omit",

                referrerPolicy: "no-referrer",

                headers: {

                    "Content-Type": "application/json"

                },

                signal: controller.signal,

                body: JSON.stringify({

                    ...event,

                    turnstile_token: token

                })

            });

            return response.status;

        } catch {

            return null;

        } finally {

            clearTimeout(timeout);

            if (activeRequest === controller) {

                activeRequest = null;

            }

        }

    }


    /* ==========================================
       AUTOMATIC PAGE VIEW COLLECTION
    ========================================== */

    async function trackPage() {

        if (

            pageTracked ||

            activeRequest ||

            !isApprovedPage() ||

            !window.isSecureContext ||

            !crypto.randomUUID ||

            getConsent() !== "accepted"

        ) return false;

        if (

            MODE === "live" &&

            !ORIGINS.has(location.origin)

        ) return false;

        const event = buildEvent();

        if (!event) return false;

        if (MODE === "preview") {

            pageTracked = true;

            console.info(

                "[OVI PREVIEW v5] Page view prepared:",

                {

                    page_path: event.page_path,

                    property_slug: event.property_slug,

                    referral_source:
                        event.referral_source,

                    device_type: event.device_type

                }

            );

            return true;

        }

        const status = await sendEvent(
            event,
            "ovi_pageview"
        );

        if (status === 204) {

            pageTracked = true;

            return true;

        }

        return false;

    }


    /* ==========================================
       CONTROLLED SYNTHETIC COLLECTION TEST

       Only available in preview mode.
       Never invoked automatically.
    ========================================== */

    async function runSecureTest() {

        if (

            MODE !== "preview" ||

            !isApprovedPage() ||

            getConsent() !== "accepted"

        ) {

            console.warn(
                "[OVI] Preview mode and consent required."
            );

            return null;

        }

        const status = await sendEvent({

            consent: true,

            visitor_id:
                "11111111-1111-4111-8111-111111111111",

            session_id:
                "22222222-2222-4222-8222-222222222222",

            page_path: "/index.html",

            property_slug: null,

            referral_source: "direct",

            device_type: getDeviceType()

        }, "ovi_test");

        console.info(
            "[OVI v5] Secure test HTTP status:",
            status
        );

        return status;

    }


    /* ==========================================
       CROSS-TAB PRIVACY SYNCHRONIZATION
    ========================================== */

    window.addEventListener("storage", event => {

        if (

            event.key !== null &&

            event.key !== KEYS.consent

        ) return;

        if (getConsent() !== "accepted") {

            stopCollection();

            clearIdentifiers();

        }

        notifyConsentChanged();

        if (getConsent() === "accepted") {

            trackPage();

        }

    });

    window.addEventListener("pagehide", () => {

        stopCollection();

    });

    window.addEventListener("pageshow", () => {

        if (getConsent() === "accepted") {

            trackPage();

        }

    });


    /* ==========================================
       PUBLIC TRACKING INTERFACE
    ========================================== */

    window.OVI = Object.freeze({

        version: "5.0",

        mode: MODE,

        getConsent,

        setConsent,

        trackPage,

        isApprovedPage,

        ...(MODE === "preview"
            ? { runSecureTest }
            : {})

    });


    /* ==========================================
       INITIALIZATION
    ========================================== */

    function initialize() {

        if (!isApprovedPage()) return;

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
