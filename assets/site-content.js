
import { createClient }
from 'https://esm.sh/@supabase/supabase-js@2.49.4';

// =============================================
// THE SPEIGHTS EXPERIENCE
// SHARED CONTENT MANAGEMENT CONFIGURATION
// =============================================

export const SUPABASE_URL =
  'https://yyrynwzgtdopoqfognns.supabase.co';

export const SUPABASE_PUBLIC_KEY =
  'sb_publishable_3oyKdqHlHa_x65KULEZBPQ_w_DHMvXA';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLIC_KEY
);

export const db = supabase;

export const CONTENT_BUCKET =
  'site-content-images';

export const DRAFT_TABLE =
  'site_content_pages';

export const PUBLISHED_TABLE =
  'site_content_published';

export const PAGE_URLS = {

  incentives: '/incentives/index.html',

  features: '/riceland-70-included-features.html'

};


// =============================================
// VERIFY ADMINISTRATOR ACCESS
// =============================================

export async function verifyAdmin() {

  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const {
    data: access,
    error: accessError
  } = await supabase
    .from('inventory_admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (accessError) {
    throw accessError;
  }

  if (!access) {
    return null;
  }

  return user;

}


// =============================================
// SAFE URL VALIDATION
// =============================================

export function safeUrl(value) {

  if (
    typeof value !== 'string' ||
    !value.trim()
  ) {
    return '';
  }

  try {

    const url = new URL(
      value,
      window.location.origin
    );

    if (url.protocol === 'https:') {
      return url.href;
    }

    if (
      url.protocol === 'http:' &&
      url.origin === window.location.origin
    ) {
      return url.href;
    }

    return '';

  } catch {

    return '';

  }

}


// =============================================
// SAFE HTML ELEMENT CREATION
// =============================================

export function el(
  tag,
  text = null,
  className = ''
) {

  const element =
    document.createElement(tag);

  if (text !== null) {
    element.textContent = text;
  }

  if (className) {
    element.className = className;
  }

  return element;

}


// =============================================
// IMAGE UPLOAD
// =============================================

export async function uploadContentImage(
  file,
  page
) {

  const user = await verifyAdmin();

  if (!user) {
    throw new Error(
      'Administrator authorization required.'
    );
  }

  if (!['incentives', 'features'].includes(page)) {
    throw new Error('Invalid content page.');
  }

  if (!file) {
    throw new Error('Please select an image.');
  }

  const allowedTypes = {

    'image/jpeg': 'jpg',

    'image/png': 'png',

    'image/webp': 'webp'

  };

  if (!allowedTypes[file.type]) {

    throw new Error(
      'Please select a JPEG, PNG or WebP image.'
    );

  }

  if (file.size > 10 * 1024 * 1024) {

    throw new Error(
      'Images must be smaller than 10 MB.'
    );

  }

  const extension =
    allowedTypes[file.type];

  const filePath =
    page + '/' +
    crypto.randomUUID() +
    '.' + extension;

  const { error } = await supabase.storage
    .from(CONTENT_BUCKET)
    .upload(filePath, file, {

      contentType: file.type,

      upsert: false

    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage
    .from(CONTENT_BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;

}


// =============================================
// CENTRAL TIME DATE
// =============================================

export function centralDate() {

  const parts = new Intl.DateTimeFormat(
    'en-US',
    {
      timeZone: 'America/Chicago',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }
  ).formatToParts(new Date());

  const get = type =>
    parts.find(p => p.type === type)?.value;

  return (
    get('year') + '-' +
    get('month') + '-' +
    get('day')
  );

}
