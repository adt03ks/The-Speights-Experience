import {
  db,
  PAGE_URLS,
  el,
  safeUrl,
  verifyAdmin,
  uploadContentImage,
  centralDate
} from './site-content.js';
import { withIncentiveIds } from './incentive-routing.js';

// =============================================
// THE SPEIGHTS EXPERIENCE
// CONTENT MANAGEMENT STUDIO
// =============================================

const $ = id => document.getElementById(id);

let page = 'incentives';
let draft = null;
let dirty = false;
let busy = false;


// =============================================
// SYSTEM STATUS
// =============================================

function status(text) {

  $('status').textContent = text;

}

function lock(on) {

  busy = on;

  for (const node of $('editor').querySelectorAll(
    'button,input,textarea,select'
  )) {

    node.disabled = on;

  }

}

function change() {

  dirty = true;

  updateCount();

}


// =============================================
// INCENTIVE VISIBILITY
// =============================================

function visibleCard(card) {

  if (!card.visible) {
    return false;
  }

  if (page !== 'incentives') {
    return true;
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

function updateCount() {

  if (!draft) return;

  const visible = draft.cards.filter(
    visibleCard
  ).length;

  $('count').textContent =
    `${draft.cards.length} cards · ` +
    `${visible} currently visible`;

}


// =============================================
// CREATE EDITABLE FIELDS
// =============================================

function field(
  parent,
  label,
  object,
  key,
  type = 'text'
) {

  const wrapper = el('label', label);

  const input = el(
    type === 'textarea'
      ? 'textarea'
      : 'input'
  );

  if (type !== 'textarea') {
    input.type = type;
  }

  input.value = object[key] ?? '';

  input.addEventListener('input', () => {

    object[key] = input.value;

    change();

  });

  wrapper.append(input);

  parent.append(wrapper);

  return input;

}


// =============================================
// CREATE CHECKBOX
// =============================================

function check(
  parent,
  label,
  object,
  key
) {

  const wrapper = el('label');

  const input = el('input');

  input.type = 'checkbox';

  input.checked = Boolean(object[key]);

  input.onchange = () => {

    object[key] = input.checked;

    change();

  };

  wrapper.append(
    input,
    document.createTextNode(' ' + label)
  );

  parent.append(wrapper);

}


// =============================================
// CREATE ACTION BUTTON
// =============================================

function button(
  parent,
  label,
  action,
  className = 'secondary'
) {

  const btn = el(
    'button',
    label,
    className
  );

  btn.type = 'button';

  btn.onclick = action;

  parent.append(btn);

  return btn;

}


// =============================================
// IMPORT EXISTING WEBSITE CONTENT
// =============================================

async function importPage(selectedPage) {

  const response = await fetch(
    PAGE_URLS[selectedPage],
    {
      cache: 'no-store'
    }
  );

  if (!response.ok) {

    throw new Error(
      'Cannot load original page: ' +
      response.status
    );

  }

  const documentText =
    await response.text();

  const doc = new DOMParser()
    .parseFromString(
      documentText,
      'text/html'
    );

  const offer =
    selectedPage === 'incentives';

  const txt = (node, selector) =>

    node.querySelector(selector)
      ?.textContent
      .trim()
      .replace(/\s+/g, ' ') || '';

  const attr = (
    node,
    selector,
    name
  ) =>

    node.querySelector(selector)
      ?.getAttribute(name) || '';

  const image = node => {

    const src = attr(
      node,
      'img',
      'src'
    );

    return src
      ? new URL(src, response.url).href
      : '';

  };

  const nodes = [

    ...doc.querySelectorAll(

      offer
        ? '.cards > .card'
        : '.features > .feature-card'

    )

  ];

  if (!nodes.length) {

    throw new Error(
      'Original cards not found. ' +
      'No content was imported.'
    );

  }

  const cards = nodes.map(node => {

    if (offer) {

      return {

        title: txt(node, 'h3'),

        tag: txt(node, '.tag'),

        icon: txt(node, '.symbol'),

        description: txt(node, 'p'),

        terms: [

          ...node.querySelectorAll('p')

        ]
          .slice(1)
          .map(p =>
            p.textContent
              .trim()
              .replace(/\s+/g, ' ')
          )
          .join('\n'),

        url: attr(
          node,
          'a.card-link',
          'href'
        ),

        link: txt(
          node,
          'a.card-link'
        ),

        image: image(node),

        alt: attr(
          node,
          'img',
          'alt'
        ),

        start: '',

        end: '',

        autoHide: true,

        visible: true

      };

    }

    return {

      title: txt(node, 'h3'),

      icon: txt(node, '.feature-icon'),

      image: image(node),

      alt: attr(node, 'img', 'alt'),

      items: [

        ...node.querySelectorAll('li')

      ].map(item =>
        item.textContent.trim()
      ),

      visible: true

    };

  });


  // IMPORT EXISTING PROMOTIONAL DATES

  if (offer) {

    for (const card of cards) {

      if (
        card.title ===
        'Home Appliance Package'
      ) {

        card.start = '2026-11-01';

        card.end = '2026-11-30';

      }

      if (
        card.title.includes(
          'Special Financing'
        )
      ) {

        card.start = '2026-11-02';

        card.end = '2026-11-30';

      }

      if (
        card.title.includes(
          'Realtor Rewards'
        )
      ) {

        card.start = '2026-08-01';

        card.end = '2026-12-31';

      }

    }

  }

  return {

    heading: txt(

      doc,

      offer
        ? '#explore h2'
        : '.section-heading h2'

    ),

    intro: txt(

      doc,

      offer
        ? '#explore .lead'
        : '.intro p'

    ),

    notice: txt(

      doc,

      offer
        ? '#explore .notice'
        : '.disclaimer'

    ),

    cards

  };

}


// =============================================
// LOAD PAGE AND VERIFY ADMINISTRATOR
// =============================================

async function load() {

  lock(true);

  status('Checking administrator authorization…');

  try {

    const user = await verifyAdmin();

    if (!user) {

      throw new Error(

        'Administrator authorization required. ' +
        'Please sign in using your existing ' +
        'Inventory Manager login.'

      );

    }

    status('Loading saved content…');

    const result = await db

      .from('site_content_pages')

      .select('draft')

      .eq('page_key', page)

      .maybeSingle();

    if (result.error) {

      throw result.error;

    }

    if (result.data?.draft) {

      draft = structuredClone(
        result.data.draft
      );

    } else {

      status(
        'Importing original website content…'
      );

      draft = await importPage(page);

    }

    if (!Array.isArray(draft.cards)) {

      throw new Error(
        'Saved draft has an invalid format.'
      );

    }

    if (page === 'incentives') draft.cards = withIncentiveIds(draft.cards);

    dirty = false;

    $('editor').hidden = false;

    $('publicLink').href =
      PAGE_URLS[page];

    render();

    status(

      result.data

        ? 'Saved draft loaded successfully.'

        : 'Original website content imported. ' +
          'Review the content and save a draft ' +
          'before publishing.'

    );

  } catch (error) {

    $('editor').hidden = true;

    status(

      'Unable to load Content Management Studio: ' +

      error.message

    );

  } finally {

    lock(false);

  }

}


// =============================================
// IMAGE MANAGER
// =============================================

function imageEditor(parent, card) {

  const box = el('div');

  parent.append(box);

  const preview = el(
    'img',
    null,
    'preview'
  );

  preview.alt =
    card.alt || 'Content image preview';


  function refresh() {

    const url = safeUrl(card.image);

    preview.hidden = !url;

    if (url) {

      preview.src = url;

    } else {

      preview.removeAttribute('src');

    }

  }


  refresh();

  box.append(preview);


  // MANUAL IMAGE URL

  const urlInput = field(

    box,

    'Image URL',

    card,

    'image'

  );

  urlInput.addEventListener(
    'input',
    refresh
  );


  // IMAGE ACCESSIBILITY DESCRIPTION

  const altInput = field(

    box,

    'Image description / alternative text',

    card,

    'alt'

  );

  altInput.addEventListener(
    'input',
    () => {

      preview.alt =
        card.alt || 'Content image preview';

    }
  );


  // FILE UPLOAD

  const label = el(

    'label',

    'Upload Image — JPEG, PNG or WebP, maximum 10 MB'

  );

  const fileInput = el('input');

  fileInput.type = 'file';

  fileInput.accept =
    'image/jpeg,image/png,image/webp';

  label.append(fileInput);

  box.append(label);


  button(

    box,

    'Upload Selected Image',

    async () => {

      const file = fileInput.files[0];

      if (!file) {

        status('Select an image first.');

        return;

      }

      lock(true);

      status('Uploading image…');

      try {

        const imageUrl =
          await uploadContentImage(
            file,
            page
          );

        card.image = imageUrl;

        urlInput.value = imageUrl;

        fileInput.value = '';

        refresh();

        change();

        status(

          'Image uploaded successfully. ' +

          'Save the draft or publish ' +

          'when ready.'

        );

      } catch (error) {

        status(

          'Upload failed: ' +

          error.message

        );

      } finally {

        lock(false);

      }

    }

  );


  // REMOVE IMAGE

  button(

    box,

    'Remove Image from Card',

    () => {

      card.image = '';

      urlInput.value = '';

      refresh();

      change();

    },

    'danger'

  );

}


// =============================================
// RENDER CONTENT MANAGEMENT EDITOR
// =============================================

function render() {

  const fields = $('pageFields');

  fields.replaceChildren();

  field(

    fields,

    'Section Heading',

    draft,

    'heading'

  );

  field(

    fields,

    'Introduction',

    draft,

    'intro',

    'textarea'

  );

  field(

    fields,

    'Notice / Disclaimer',

    draft,

    'notice',

    'textarea'

  );


  const root = $('cards');

  root.replaceChildren();


  $('add').textContent =

    page === 'incentives'

      ? '+ Add New Incentive'

      : '+ Add Feature Category';


  // CREATE EACH EDITABLE CARD

  draft.cards.forEach((card, index) => {

    const box = el(

      'section',

      null,

      'edit-card'

    );

    const top = el(

      'div',

      null,

      'toolbar'

    );

    top.append(

      el(

        'h3',

        `Card ${index + 1} — ` +

        (card.title || 'Untitled')

      )

    );

    const actions = el(

      'div',

      null,

      'actions'

    );


    // MOVE CARD UP

    button(

      actions,

      '↑ Move Up',

      () => {

        if (index > 0) {

          [

            draft.cards[index - 1],

            draft.cards[index]

          ] = [

            draft.cards[index],

            draft.cards[index - 1]

          ];

          change();

          render();

        }

      }

    );


    // MOVE CARD DOWN

    button(

      actions,

      '↓ Move Down',

      () => {

        if (

          index < draft.cards.length - 1

        ) {

          [

            draft.cards[index + 1],

            draft.cards[index]

          ] = [

            draft.cards[index],

            draft.cards[index + 1]

          ];

          change();

          render();

        }

      }

    );


    // REMOVE CARD

    button(

      actions,

      'Remove Card',

      () => {

        if (

          confirm(

            'Remove this card from the draft? ' +

            'It will disappear from the public ' +

            'website after publishing.'

          )

        ) {

          draft.cards.splice(index, 1);

          change();

          render();

        }

      },

      'danger'

    );

    top.append(actions);

    box.append(top);


    // CARD VISIBILITY

    check(

      box,

      'Show on Public Website',

      card,

      'visible'

    );


    // CARD IMAGE

    imageEditor(box, card);


    // CARD TITLE

    field(

      box,

      'Title',

      card,

      'title'

    );

    field(

      box,

      'Icon / Symbol',

      card,

      'icon'

    );


    // =========================================
    // INCENTIVE-SPECIFIC FIELDS
    // =========================================

    if (page === 'incentives') {

      field(

        box,

        'Category / Tag',

        card,

        'tag'

      );

      field(

        box,

        'Incentive Description',

        card,

        'description',

        'textarea'

      );

      field(

        box,

        'Terms and Restrictions',

        card,

        'terms',

        'textarea'

      );


      const dateGrid = el(

        'div',

        null,

        'grid'

      );

      field(

        dateGrid,

        'Start Date',

        card,

        'start',

        'date'

      );

      field(

        dateGrid,

        'Expiration Date',

        card,

        'end',

        'date'

      );

      box.append(dateGrid);


      check(

        box,

        'Automatically hide after expiration date (Central Time)',

        card,

        'autoHide'

      );


      field(

        box,

        'Optional additional resource link (not the detail page)',

        card,

        'url'

      );

      field(

        box,

        'Additional resource button text',

        card,

        'link'

      );

    }


    // =========================================
    // INCLUDED FEATURES EDITOR
    // =========================================

    else {

      if (!Array.isArray(card.items)) {

        card.items = String(

          card.items || ''

        )

          .split('\n')

          .filter(Boolean);

      }

      box.append(

        el('h4', 'Included Features')

      );


      card.items.forEach(

        (text, itemIndex) => {

          const row = el(

            'div',

            null,

            'item'

          );

          const input = el('input');

          input.value = text;

          input.placeholder =
            'Enter included feature';

          input.setAttribute(

            'aria-label',

            'Feature ' + (itemIndex + 1)

          );

          input.oninput = () => {

            card.items[itemIndex] =
              input.value;

            change();

          };

          row.append(input);


          // MOVE INDIVIDUAL FEATURE UP

          button(

            row,

            '↑',

            () => {

              if (itemIndex > 0) {

                [

                  card.items[itemIndex - 1],

                  card.items[itemIndex]

                ] = [

                  card.items[itemIndex],

                  card.items[itemIndex - 1]

                ];

                change();

                render();

              }

            }

          );


          // MOVE INDIVIDUAL FEATURE DOWN

          button(

            row,

            '↓',

            () => {

              if (

                itemIndex <

                card.items.length - 1

              ) {

                [

                  card.items[itemIndex + 1],

                  card.items[itemIndex]

                ] = [

                  card.items[itemIndex],

                  card.items[itemIndex + 1]

                ];

                change();

                render();

              }

            }

          );


          // REMOVE INDIVIDUAL FEATURE

          button(

            row,

            'Remove',

            () => {

              card.items.splice(

                itemIndex,

                1

              );

              change();

              render();

            },

            'danger'

          );

          box.append(row);

        }

      );


      // ADD INDIVIDUAL FEATURE

      button(

        box,

        '+ Add Included Feature',

        () => {

          card.items.push('');

          change();

          render();

        },

        'gold'

      );

    }

    root.append(box);

  });

  updateCount();

}


// =============================================
// VALIDATE CONTENT BEFORE PUBLISHING
// =============================================

function validate() {

  for (const card of draft.cards) {

    if (!card.visible) continue;


    if (!String(card.title || '').trim()) {

      throw new Error(

        'Each visible card needs a title.'

      );

    }


    if (

      card.image &&

      !safeUrl(card.image)

    ) {

      throw new Error(

        'Invalid image URL for ' +

        card.title

      );

    }


    if (page === 'incentives') {

      if (

        card.url &&

        !safeUrl(card.url)

      ) {

        throw new Error(

          'Invalid destination URL for ' +

          card.title

        );

      }

      if (

        card.start &&

        card.end &&

        card.start > card.end

      ) {

        throw new Error(

          'Start date is after expiration date for ' +

          card.title

        );

      }

    } else {

      if (

        !card.items?.some(

          item => String(item).trim()

        )

      ) {

        throw new Error(

          'Add at least one included feature for ' +

          card.title

        );

      }

    }

  }

}


// =============================================
// SAVE PRIVATE DRAFT OR PUBLISH
// =============================================

async function save(publish = false) {

  if (busy || !draft) return;

  try {

    if (publish) {

      validate();

      if (

        !confirm(

          'Publish these changes to the public website? ' +

          'Verify all incentive terms and included ' +

          'features before continuing.'

        )

      ) {

        return;

      }

    }

    lock(true);

    status(

      publish

        ? 'Publishing website content…'

        : 'Saving private draft…'

    );

    if (!await verifyAdmin()) {

      throw new Error(

        'Administrator authorization required.'

      );

    }

    const timestamp =
      new Date().toISOString();


    // SAVE PRIVATE DRAFT

    const result = await db

      .from('site_content_pages')

      .upsert({

        page_key: page,

        draft,

        updated_at: timestamp

      })

      .select('page_key')

      .single();

    if (result.error) {

      throw result.error;

    }

    dirty = false;


    // PUBLISH CONTENT

    if (publish) {

      const content =
        structuredClone(draft);

      content.cards = content.cards

        .filter(card => card.visible)

        .map(card => ({

          ...card,

          items: Array.isArray(card.items)

            ? card.items

              .map(item => item.trim())

              .filter(Boolean)

            : card.items

        }));


      const publication = await db

        .from('site_content_published')

        .upsert({

          page_key: page,

          content,

          updated_at: timestamp

        })

        .select('page_key')

        .single();


      if (publication.error) {

        throw new Error(

          'Draft saved, but publication failed: ' +

          publication.error.message

        );

      }

    }


    status(

      publish

        ? 'Published successfully. Open the ' +

          'public page and refresh to verify.'

        : 'Private draft saved successfully.'

    );

  } catch (error) {

    status(

      'Save failed: ' +

      error.message

    );

  } finally {

    lock(false);

  }

}


// =============================================
// SWITCH BETWEEN CONTENT MANAGERS
// =============================================

$('page').onchange = () => {

  if (

    dirty &&

    !confirm('Discard unsaved changes?')

  ) {

    $('page').value = page;

    return;

  }

  page = $('page').value;

  load();

};


// =============================================
// ADD NEW INCENTIVE OR FEATURE CATEGORY
// =============================================

$('add').onclick = () => {

  if (!draft || busy) return;

  draft.cards.push({

    title: '',

    visible: false,

    icon: '⌂',

    image: '',

    alt: '',

    ...(page === 'incentives'

      ? {

          id: crypto.randomUUID(),

          tag: '',

          description: '',

          terms: '',

          start: '',

          end: '',

          autoHide: true,

          url: '',

          link: ''

        }

      : {

          items: ['']

        }

    )

  });

  change();

  render();

};


// =============================================
// SAVE BUTTON
// =============================================

$('save').onclick = () => {

  save(false);

};


// =============================================
// PUBLISH BUTTON
// =============================================

$('publish').onclick = () => {

  save(true);

};


// =============================================
// RELOAD BUTTON
// =============================================

$('reload').onclick = () => {

  if (

    !dirty ||

    confirm('Discard unsaved changes?')

  ) {

    load();

  }

};


// =============================================
// UNSAVED CHANGES WARNING
// =============================================

window.addEventListener(

  'beforeunload',

  event => {

    if (dirty) {

      event.preventDefault();

      event.returnValue = '';

    }

  }

);


// =============================================
// INITIALIZE CONTENT MANAGEMENT STUDIO
// =============================================

load();
