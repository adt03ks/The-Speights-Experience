import {
  db,
  el,
  safeUrl,
  centralDate
} from './site-content.js';
import { withIncentiveIds, incentiveDetailUrl } from './incentive-routing.js';

// =============================================
// THE SPEIGHTS EXPERIENCE
// PUBLIC WEBSITE CONTENT RENDERER
// =============================================

const detailMode = document.body.dataset.contentPage === 'incentive-detail';
const page = detailMode ? 'incentives' : document.body.dataset.contentPage;


// =============================================
// DETERMINE CARD VISIBILITY
// =============================================

function isVisible(card) {

  if (!card || !card.visible) {
    return false;
  }

  if (page !== 'incentives') {
    return true;
  }

  const today = centralDate();

  // Hide upcoming incentives until start date.

  if (
    card.start &&
    today < card.start
  ) {
    return false;
  }

  // Hide expired incentives when enabled.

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
// SAFELY UPDATE EXISTING TEXT
// =============================================

function updateText(selector, value) {

  const node =
    document.querySelector(selector);

  if (
    node &&
    typeof value === 'string'
  ) {

    node.textContent = value;

  }

}


// =============================================
// FORMAT INCENTIVE DATES
// =============================================

function formatDate(value) {

  if (!value) return '';

  const date = new Date(
    value + 'T12:00:00'
  );

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat(
    'en-US',
    {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    }
  ).format(date);

}


// =============================================
// CREATE CONTENT IMAGE
// =============================================

function createImage(card, className) {

  const url = safeUrl(card.image);

  if (!url) return null;

  const image = el(
    'img',
    null,
    className
  );

  image.src = url;

  image.alt =
    card.alt ||
    card.title ||
    'Perry Homes Riceland';

  image.loading = 'lazy';

  image.decoding = 'async';

  image.addEventListener(
    'error',
    () => image.remove(),
    { once: true }
  );

  return image;

}


// =============================================
// CREATE PUBLIC INCENTIVE CARD
// =============================================

function createIncentive(card, detail = false) {

  const article = el(

    'article',

    null,

    'card managed-incentive-card'

  );


  // PROMOTIONAL IMAGE ABOVE CARD CONTENT

  const image = createImage(

    card,

    'incentive-promo-image'

  );

  if (image) {

    const imageShell = el(

      'div',

      null,

      'incentive-image-shell'

    );

    imageShell.append(image);

    article.append(imageShell);

  }


  // INCENTIVE TEXT CONTENT

  const body = el(

    'div',

    null,

    'managed-incentive-content'

  );


  // OPTIONAL ICON

  if (card.icon) {

    const icon = el(

      'div',

      card.icon,

      'symbol'

    );

    icon.setAttribute(

      'aria-hidden',

      'true'

    );

    body.append(icon);

  }


  // CATEGORY / TAG

  if (card.tag) {

    body.append(

      el(

        'div',

        card.tag,

        'tag'

      )

    );

  }


  // INCENTIVE TITLE

  body.append(

    el(

      'h3',

      card.title || 'Incentive Opportunity'

    )

  );


  // DESCRIPTION

  if (card.description) {

    body.append(

      el(

        'p',

        card.description,

        'incentive-description'

      )

    );

  }


  // PROGRAM DATES

  if (card.start || card.end) {

    const dates = el(

      'div',

      null,

      'incentive-dates'

    );

    dates.append(

      el(

        'strong',

        'Program Dates'

      )

    );

    const start = formatDate(

      card.start

    );

    const end = formatDate(

      card.end

    );

    let dateText = '';

    if (start && end) {

      dateText = start + ' – ' + end;

    } else if (start) {

      dateText = 'Begins ' + start;

    } else if (end) {

      dateText = 'Through ' + end;

    }

    if (dateText) {

      dates.append(

        el('div', dateText)

      );

      body.append(dates);

    }

  }


  // TERMS AND CONDITIONS

  if (card.terms) {

    const terms = el(

      'div',

      null,

      'incentive-terms'

    );

    terms.append(

      el(

        'strong',

        'Terms & Restrictions'

      )

    );

    terms.append(

      el(

        'p',

        card.terms

      )

    );

    body.append(terms);

  }


  // Every published incentive has a generated detail page.
  if (!detail) {
    const link = el('a', 'Explore Details →', 'card-link');
    link.href = incentiveDetailUrl(card.id);
    body.append(link);
  } else {
    const destination = safeUrl(card.url);
    if (destination) {
      const url = new URL(destination);
      // Avoid linking back into the same shared detail template.
      if (!(url.origin === location.origin && url.pathname === '/incentives/detail.html')) {
        if (url.origin === location.origin && url.pathname.startsWith('/incentives/')) {
          url.searchParams.set('return', location.pathname + location.search + location.hash);
        }
        const link = el('a', card.link || 'Additional Details →', 'card-link');
        link.href = url.href;
        if (url.origin !== location.origin) {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
        }
        body.append(link);
      }
    }
  }

  article.append(body);

  return article;

}


// =============================================
// CREATE INCLUDED FEATURE CATEGORY
// =============================================

function createFeature(card) {

  const article = el(

    'article',

    null,

    'feature-card managed-feature-card'

  );


  // CATEGORY IMAGE

  const image = createImage(

    card,

    'managed-feature-image'

  );

  if (image) {

    article.append(image);

  }


  // CATEGORY CONTENT

  const content = el(

    'div',

    null,

    'feature-content'

  );


  // CATEGORY ICON

  const icon = el(

    'div',

    card.icon || '✓',

    'feature-icon'

  );

  icon.setAttribute(

    'aria-hidden',

    'true'

  );

  content.append(icon);


  // TITLE AND FEATURE LIST

  const details = el('div');

  details.append(

    el(

      'h3',

      card.title || 'Included Features'

    )

  );


  const list = el('ul');

  const items = Array.isArray(

    card.items

  )

    ? card.items

    : String(card.items || '')

      .split('\n');


  // GENERATE UNLIMITED FEATURE ITEMS

  for (const item of items) {

    const text = String(

      item || ''

    ).trim();

    if (!text) continue;

    list.append(

      el('li', text)

    );

  }

  details.append(list);

  content.append(details);

  article.append(content);

  return article;

}


// =============================================
// EMPTY CONTENT STATE
// =============================================

function createEmptyState() {

  const box = el(

    'div',

    null,

    'managed-content-empty'

  );

  box.append(

    el(

      'h3',

      page === 'incentives'

        ? 'Discover Your Next Opportunity'

        : 'Personalized Home Features'

    )

  );

  box.append(

    el(

      'p',

      page === 'incentives'

        ? 'Please contact Angela Speights for the latest Perry Homes incentives, financing opportunities and available promotions.'

        : 'Please contact Angela Speights for the most current included features and specifications for Riceland 70-foot homes.'

    )

  );

  const link = el(

    'a',

    'Contact Angela Speights ↗',

    'managed-contact-button'

  );

  link.href =

    'mailto:Angela.Speights@perryhomes.com';

  box.append(link);

  return box;

}


// =============================================
// UPDATE PUBLIC PAGE CONTENT
// =============================================

function renderContent(content) {

  if (

    !content ||

    !Array.isArray(content.cards)

  ) {

    throw new Error(

      'Invalid published content format.'

    );

  }


  if (detailMode) {
    const root = document.getElementById('incentive-detail');
    const id = new URLSearchParams(location.search).get('id');
    const card = withIncentiveIds(content.cards).find(c => c.id === id && isVisible(c));
    if (!card) {
      root.textContent = 'This incentive is no longer available or has not yet started.';
      return;
    }
    document.title = (card.title || 'Incentive') + ' | Angela Speights';
    root.replaceChildren(createIncentive(card, true));
    const heading = root.querySelector('h3');
    if (heading) {
      const h1 = el('h1', heading.textContent);
      heading.replaceWith(h1);
    }
    if (content.notice) root.append(el('p', content.notice, 'detail-notice'));
    return;
  }

  const isIncentives =

    page === 'incentives';


  const container = document.querySelector(

    isIncentives

      ? '#explore .cards'

      : '.features'

  );


  if (!container) {

    throw new Error(

      'Public content container not found.'

    );

  }


  // BUILD CONTENT BEFORE REPLACING EXISTING PAGE

  const fragment =

    document.createDocumentFragment();


  const visibleCards =

    (isIncentives ? withIncentiveIds(content.cards) : content.cards).filter(isVisible);


  for (const card of visibleCards) {

    const article = isIncentives

      ? createIncentive(card)

      : createFeature(card);

    fragment.append(article);

  }


  // SHOW MESSAGE IF NO CARDS ARE PUBLISHED

  if (!visibleCards.length) {

    fragment.append(

      createEmptyState()

    );

  }


  // UPDATE PAGE HEADINGS AND DISCLOSURES

  if (isIncentives) {

    updateText(

      '#explore h2',

      content.heading

    );

    updateText(

      '#explore .lead',

      content.intro

    );

    updateText(

      '#explore .notice',

      content.notice

    );

  } else {

    updateText(

      '.section-heading h2',

      content.heading

    );

    updateText(

      '.intro p',

      content.intro

    );

    updateText(

      '.disclaimer',

      content.notice

    );

  }


  // AUTOMATIC RESPONSIVE CARD LAYOUT

  container.classList.add(

    'managed-content-grid'

  );

  container.dataset.count =

    String(visibleCards.length);


  // REPLACE ORIGINAL CONTENT

  container.replaceChildren(fragment);

}


// =============================================
// LOAD PUBLISHED CONTENT FROM SUPABASE
// =============================================

async function loadPublishedContent() {

  if (

    !['incentives', 'features']

      .includes(page)

  ) {

    return;

  }


  try {

    const {

      data,

      error

    } = await db

      .from('site_content_published')

      .select('content, updated_at')

      .eq('page_key', page)

      .maybeSingle();


    if (error) {

      throw error;

    }


    // PRESERVE ORIGINAL PAGE UNTIL FIRST PUBLISH

    if (!data || !data.content) {
      if (detailMode) document.getElementById('incentive-detail').textContent = 'No published incentive is available.';

      console.info(

        'No published CMS content yet. ' +

        'Displaying original website content.'

      );

      return;

    }


    // RENDER PUBLISHED CONTENT

    renderContent(data.content);


    console.info(

      'Published content loaded:',

      page,

      data.updated_at

    );

  } catch (error) {

    if (detailMode) document.getElementById('incentive-detail').textContent = 'Unable to load this incentive. Please return and try again.';

    // PRESERVE ORIGINAL WEBSITE IF DATABASE FAILS

    console.error(

      'Website content could not be loaded:',

      error.message

    );

  }

}


// =============================================
// INITIALIZE PUBLIC CONTENT MANAGER
// =============================================

if (document.readyState === 'loading') {

  document.addEventListener(

    'DOMContentLoaded',

    loadPublishedContent,

    { once: true }

  );

} else {

  loadPublishedContent();

}
