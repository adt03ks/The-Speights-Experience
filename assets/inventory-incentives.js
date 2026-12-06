
// =============================================
// THE SPEIGHTS EXPERIENCE
// DYNAMIC INVENTORY INCENTIVE CONNECTION
// File: assets/inventory-incentives.js
// =============================================

import {
    centralDate,
    safeUrl
} from './site-content.js';

import {
    withIncentiveIds,
    incentiveDetailUrl
} from './incentive-routing.js';


// =============================================
// EXISTING LEGACY INCENTIVE FIELDS
// =============================================

const LEGACY_INCENTIVES = {

    appliances_link: 'appliance',

    financing_link: 'financing',

    realtor_link: 'realtor'

};


// =============================================
// RETRIEVE PUBLISHED INCENTIVES
// =============================================

export async function loadPublishedIncentives(supabase) {

    const { data, error } = await supabase

        .from('site_content_published')

        .select('content')

        .eq('page_key', 'incentives')

        .maybeSingle();

    if (error) {

        console.error(
            'Unable to load published incentives:',
            error
        );

        throw error;

    }

    const cards = data?.content?.cards;

    if (!Array.isArray(cards)) {

        return [];

    }

    return withIncentiveIds(cards);

}


// =============================================
// CHECK INCENTIVE AVAILABILITY
// =============================================

export function isIncentiveActive(card) {

    if (!card || !card.visible) {

        return false;

    }

    const today = centralDate();

    if (card.start && today < card.start) {

        return false;

    }

    if (
        card.autoHide &&
        card.end &&
        today > card.end
    ) {

        return false;

    }

    return true;

}


// =============================================
// RETRIEVE ACTIVE INCENTIVES
// =============================================

export async function loadActiveIncentives(supabase) {

    const cards =
        await loadPublishedIncentives(supabase);

    return cards.filter(isIncentiveActive);

}


// =============================================
// GENERATE INCENTIVE DETAIL URL
// =============================================

export function getInventoryIncentiveUrl(card) {

    return incentiveDetailUrl(card.id);

}


// =============================================
// LEGACY ASSIGNMENT MATCHING
// =============================================

function findLegacyIncentive(cards, keyword) {

    const matches = cards.filter(card => {

        const text = [
            card.id,
            card.title
        ]

            .filter(Boolean)

            .join(' ')

            .toLowerCase();

        return text.includes(keyword);

    });

    // Avoid automatically assigning an ambiguous match.

    return matches.length === 1

        ? matches[0]

        : null;

}


// =============================================
// RETRIEVE PROPERTY INCENTIVE ASSIGNMENTS
// =============================================

export function getAssignedIncentiveIds(
    listing,
    cards = []
) {

    if (!listing) {

        return [];

    }

    const assigned = new Set(

        Array.isArray(listing.incentive_ids)

            ? listing.incentive_ids.map(String)

            : []

    );

    // Preserve assignments made using older checkboxes.

    for (const [field, keyword] of
        Object.entries(LEGACY_INCENTIVES)) {

        if (!listing[field]) {

            continue;

        }

        const card =
            findLegacyIncentive(cards, keyword);

        if (card) {

            assigned.add(card.id);

        }

    }

    return [...assigned];

}


// =============================================
// RETRIEVE ACTIVE PROPERTY INCENTIVES
// =============================================

export function getAssignedIncentives(
    listing,
    cards = []
) {

    const assigned = new Set(

        getAssignedIncentiveIds(
            listing,
            cards
        )

    );

    return cards.filter(card =>

        assigned.has(card.id) &&

        isIncentiveActive(card)

    );

}


// =============================================
// GENERATE ADMIN INCENTIVE CHECKBOXES
// =============================================

export function renderIncentiveCheckboxes(
    container,
    cards = [],
    selectedIds = []
) {

    if (!container) {

        return;

    }

    container.replaceChildren();

    const selected = new Set(
        selectedIds.map(String)
    );

    const available = cards.filter(card =>

        isIncentiveActive(card) ||

        selected.has(card.id)

    );

    if (!available.length && !selected.size) {

        const message =
            document.createElement('p');

        message.textContent =
            'No published incentives are currently available.';

        message.style.color = '#64756d';

        message.style.fontSize = '13px';

        container.appendChild(message);

        return;

    }

    for (const card of available) {

        const row =
            document.createElement('div');

        row.className = 'check';

        const checkbox =
            document.createElement('input');

        checkbox.type = 'checkbox';

        checkbox.name = 'inventory_incentives';

        checkbox.value = card.id;

        checkbox.id =
            'inventory-incentive-' + card.id;

        checkbox.checked =
            selected.has(card.id);

        const label =
            document.createElement('label');

        label.htmlFor = checkbox.id;

        label.textContent =

            (card.title || 'Untitled Incentive') +

            (
                isIncentiveActive(card)

                    ? ''

                    : ' (Inactive)'
            );

        row.append(
            checkbox,
            label
        );

        container.appendChild(row);

    }

    // Preserve previously assigned incentives
    // that are no longer in the published catalog.

    const knownIds = new Set(
        cards.map(card => card.id)
    );

    for (const id of selected) {

        if (knownIds.has(id)) {

            continue;

        }

        const row =
            document.createElement('div');

        row.className = 'check';

        const checkbox =
            document.createElement('input');

        checkbox.type = 'checkbox';

        checkbox.name = 'inventory_incentives';

        checkbox.value = id;

        checkbox.checked = true;

        const label =
            document.createElement('label');

        label.textContent =
            'Previously assigned incentive: ' + id;

        label.prepend(checkbox);

        row.appendChild(label);

        container.appendChild(row);

    }

}


// =============================================
// COLLECT SELECTED INCENTIVE IDS
// =============================================

export function collectSelectedIncentiveIds(
    container
) {

    if (!container) {

        throw new Error(
            'Incentive selection container not found.'
        );

    }

    return Array.from(

        container.querySelectorAll(

            'input[name="inventory_incentives"]:checked'

        )

    ).map(input => input.value);

}


// =============================================
// GENERATE PUBLIC INCENTIVE LINKS
// =============================================

export function renderInventoryIncentiveLinks(
    container,
    listing,
    cards = []
) {

    if (!container) {

        return;

    }

    container.replaceChildren();

    const assigned =
        getAssignedIncentives(listing, cards);

    if (!assigned.length) {

        container.hidden = true;

        return;

    }

    container.hidden = false;

    const heading =
        document.createElement('strong');

    heading.textContent =
        'Available Purchase Incentives';

    container.appendChild(heading);

    for (const card of assigned) {

        const row =
            document.createElement('div');

        row.className =
            'inventory-incentive-row';

        const link =
            document.createElement('a');

        link.className =
            'inventory-incentive-link';

        link.href =
            getInventoryIncentiveUrl(card);

        link.textContent =

            '✦ ' +

            (card.title || 'View Incentive') +

            ' →';

        row.appendChild(link);

        container.appendChild(row);

    }

    const disclaimer =
        document.createElement('p');

    disclaimer.className =
        'inventory-incentive-disclaimer';

    disclaimer.textContent =

        'Contact Angela Speights to confirm eligibility, ' +

        'availability and applicable offer terms. ' +

        'Displayed incentives may not be combined.';

    container.appendChild(disclaimer);

}
