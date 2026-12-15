/*
  EMAIL TEMPLATES
  ───────────────────────────────────────────────────────────────────────────
  • Every template is plain HTML with inline styles (what email clients need) and is
    fully editable in the builder: click any text to edit, click an image to replace
    it, click a button/link to change where it goes.
  • BRAND below is the one place to change your default logo / company name for ALL
    templates. Swap BRAND.logoUrl for the real, publicly hosted URL of your logo.
  • Images use placehold.co placeholders until you replace them. Use publicly hosted
    https:// image URLs for real sends (Gmail/Outlook don't reliably show embedded images).
  • Text in [square brackets] is a placeholder for you to fill in before sending.
*/

const YEAR = new Date().getFullYear();
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export const ph = (w, h, text = 'Image', bg = 'e2e8f0', fg = '475569') =>
  `https://placehold.co/${w}x${h}/${bg}/${fg}/png?text=${encodeURIComponent(text).replace(/%20/g, '+')}`;

export const PLACEHOLDER_IMAGE = ph(520, 240, 'Click to change image');

export const BRAND = {
  name: 'NOC Platform',
  logoUrl: ph(180, 48, 'Your Logo', 'f1f5f9', '1e293b'),
  website: 'www.yourwebsite.com',
};

/* ────────────────────────── building blocks ────────────────────────── */

const img = (src, alt, w = 520, extra = '') =>
  `<img src="${src}" alt="${alt}" width="${w}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;border-radius:8px;${extra}" />`;

const heading = (text, { tag = 'h2', size = 24, color = '#0f172a', align = 'left', mb = 12, extra = '' } = {}) =>
  `<${tag} style="margin:0 0 ${mb}px;font-size:${size}px;line-height:1.25;font-weight:700;color:${color};text-align:${align};${extra}">${text}</${tag}>`;

const para = (text, extra = '') =>
  `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#475569;${extra}">${text}</p>`;

const eyebrow = (text, color) =>
  `<p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${color};">${text}</p>`;

const button = (color, label, href = '#') =>
  `<a href="${href}" style="display:inline-block;background:${color};color:#ffffff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;">${label}</a>`;

const center = (html, mt = 28) => `<div style="text-align:center;margin:${mt}px 0;">${html}</div>`;
const rule = (m = 28) => `<hr style="border:none;border-top:1px solid #e2e8f0;margin:${m}px 0;" />`;

const bullets = (items) =>
  `<ul style="margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.8;color:#475569;">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;

const callout = (accent, bg, title, text) =>
  `<div style="background:${bg};border-left:4px solid ${accent};border-radius:6px;padding:16px 20px;margin:24px 0;"><p style="margin:0 0 4px;font-size:15px;font-weight:700;color:#0f172a;">${title}</p><p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">${text}</p></div>`;

const facts = (rows) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;border:1px solid #e2e8f0;border-radius:8px;border-collapse:separate;">${rows
    .map(([k, v], i) => {
      const top = i ? 'border-top:1px solid #e2e8f0;' : '';
      return `<tr><td width="35%" valign="top" style="padding:12px 16px;font-size:13px;font-weight:700;color:#64748b;${top}">${k}</td><td valign="top" style="padding:12px 16px;font-size:14px;color:#0f172a;${top}">${v}</td></tr>`;
    })
    .join('')}</table>`;

const steps = (c, items) =>
  items
    .map(
      ([t, d], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;"><tr>
<td width="44" valign="top"><div style="width:32px;height:32px;line-height:32px;border-radius:50%;background:${c};color:#ffffff;text-align:center;font-weight:700;font-size:14px;">${i + 1}</div></td>
<td valign="top"><p style="margin:0 0 2px;font-size:15px;font-weight:700;color:#0f172a;">${t}</p><p style="margin:0;font-size:14px;line-height:1.6;color:#64748b;">${d}</p></td>
</tr></table>`
    )
    .join('');

const columns = (left, right) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="50%" valign="top" style="padding-right:10px;">${left}</td>
<td width="50%" valign="top" style="padding-left:10px;">${right}</td>
</tr></table>`;

const card = (src, title, text) =>
  `${img(src, title, 240)}<h3 style="margin:14px 0 6px;font-size:17px;line-height:1.3;color:#0f172a;">${title}</h3><p style="margin:0;font-size:14px;line-height:1.6;color:#64748b;">${text}</p>`;

const media = (src, title, text) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr>
<td width="150" valign="top">${img(src, title, 150)}</td>
<td valign="top" style="padding-left:18px;"><h3 style="margin:0 0 6px;font-size:17px;line-height:1.3;color:#0f172a;">${title}</h3><p style="margin:0;font-size:14px;line-height:1.6;color:#64748b;">${text}</p></td>
</tr></table>`;

const logo = (w = 180, align = 'left') =>
  `<img src="${BRAND.logoUrl}" alt="${BRAND.name} logo" width="${w}" style="display:block;width:${w}px;max-width:100%;height:auto;border:0;${align === 'center' ? 'margin:0 auto;' : ''}" />`;

const barHeader = (c, accent = '#f59e0b') =>
  `<tr><td style="background:${c};padding:26px 40px;border-bottom:4px solid ${accent};">${logo(180)}</td></tr>`;

const logoHeader = () => `<tr><td style="padding:28px 40px 0;text-align:center;">${logo(180, 'center')}</td></tr>`;

const shell = ({ header = '', body, footer }) => `
<div style="background:#f1f5f9;padding:32px 12px;font-family:${FONT};">
  <table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;border-collapse:separate;overflow:hidden;">
    ${header}
    <tr><td style="padding:36px 40px;">${body}</td></tr>
    <tr><td style="padding:20px 40px 28px;border-top:1px solid #e2e8f0;text-align:center;">
      <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">${footer || `© ${YEAR} ${BRAND.name}. All rights reserved.`}</p>
    </td></tr>
  </table>
</div>`;

const DEFAULT = '#2563EB';

/* ───────────────────── GLOBAL TEMPLATES ───────────────────── */

const global1 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Important announcement from NOC Platform',
  html: shell({
    header: barHeader(c),
    body: `
${img(ph(520, 240, 'Announcement image'), 'Announcement', 520, 'margin-bottom:24px;')}
${eyebrow('Announcement', c)}
${heading('Your headline goes here')}
${para('Hello,')}
${para('Share the key message in two or three short sentences. Keep it clear and to the point so readers know what has changed.')}
${callout(c, '#f1f5f9', 'What this means for you', 'Explain the impact and anything readers need to do.')}
${center(button(c, 'Read more', '[Link URL]'))}
${para('Thank you for being part of the platform.', 'margin-bottom:0;')}`,
  }),
});

const global2 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: '[Headline of your news release]',
  html: shell({
    header: barHeader(c, '#c9a227'),
    body: `
${heading('HEADLINE OF YOUR NEWS RELEASE IN CAPITAL LETTERS', { tag: 'h1', size: 22, align: 'center', mb: 24 })}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;"><tr>
<td valign="middle" style="font-size:15px;font-weight:700;color:${c};">[Day Month Year]</td>
<td align="right" valign="middle">${button(c, 'Full News Release', '[Link URL]')}</td>
</tr></table>
<h3 style="margin:0 0 16px;padding-bottom:8px;border-bottom:2px solid ${c};font-size:16px;letter-spacing:1px;color:#0f172a;">HIGHLIGHTS</h3>
${bullets([
      'First key highlight, written as one clear sentence with the most important detail up front.',
      'Second highlight covering progress, a milestone, or a result worth sharing.',
      'Third highlight with a figure, date, or outcome readers can remember.',
      'Fourth highlight describing what comes next.',
    ])}
${rule(24)}
${para('<strong>About us:</strong> Add a short boilerplate paragraph describing your organisation.', 'font-size:13px;margin-bottom:0;')}`,
  }),
});

const global3 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'What’s new on NOC Platform',
  html: shell({
    header: barHeader(c),
    body: `
${img(ph(520, 220, 'What’s new banner'), 'What’s new', 520, 'margin-bottom:24px;')}
${heading('What’s new this month')}
${para('We’ve been busy. Here are the latest improvements, built from your feedback.')}
<div style="height:8px;line-height:8px;">&nbsp;</div>
${columns(
      card(ph(240, 160, 'Feature one'), 'Feature one', 'A short description of what it does and why it helps.'),
      card(ph(240, 160, 'Feature two'), 'Feature two', 'A short description of what it does and why it helps.')
    )}
${center(button(c, 'See all updates', '[Link URL]'), 32)}`,
  }),
});

const global4 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Scheduled maintenance on [Date]',
  html: shell({
    header: barHeader(c),
    body: `
${callout('#dc2626', '#fef2f2', 'Scheduled maintenance', 'The platform may be briefly unavailable during the window below.')}
${heading('We’re making improvements', { size: 22 })}
${para('Hello,')}
${para('To keep the platform fast and reliable, we’ll be carrying out planned maintenance.')}
${facts([
      ['Date', '[Date]'],
      ['Start', '[Start time] GMT'],
      ['End', '[End time] GMT'],
      ['Expected impact', '[Brief downtime / read-only mode / none]'],
    ])}
${heading('What to expect', { tag: 'h3', size: 17 })}
${bullets(['Save any work in progress before the start time.', 'Scheduled jobs resume automatically afterwards.', 'We’ll confirm once everything is back to normal.'])}
${center(button(c, 'View system status', '[Status page URL]'))}`,
  }),
});

const global5 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: '[Month Year] newsletter',
  html: shell({
    header: logoHeader(),
    body: `
${eyebrow('[Month Year]', c)}
${heading('Monthly newsletter', { tag: 'h1', size: 28 })}
${para('A quick roundup of what happened this month and what’s coming up next.')}
${img(ph(520, 220, 'Newsletter hero image'), 'Newsletter hero', 520, 'margin:8px 0 8px;')}
${rule()}
${heading('Top stories', { tag: 'h3', size: 18, mb: 18 })}
${media(ph(150, 110, 'Story 1'), 'Story headline one', 'Two lines summarising the story and why readers should care.')}
${media(ph(150, 110, 'Story 2'), 'Story headline two', 'Two lines summarising the story and why readers should care.')}
${center(button(c, 'Read more on our blog', '[Blog URL]'), 20)}`,
  }),
});

const global6 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Quick tip: [one useful idea]',
  html: shell({
    body: `
${para('Hello,', 'color:#0f172a;')}
${eyebrow('This week: quick tip', c)}
${heading('One idea that saves you time', { size: 22 })}
${para('Describe the tip in two or three sentences. Be specific about the steps and the benefit so it’s easy to act on.')}
${para('Teams completed <strong>[number]</strong> tasks this way in the last 30 days.', 'color:#94a3b8;')}
<p style="margin:24px 0;">${button(c, 'Try it now →', '[Link URL]')}</p>`,
  }),
});

const global7 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Security update: action required',
  html: shell({
    header: barHeader(c),
    body: `
${callout('#dc2626', '#fef2f2', 'Action required', 'Please complete the steps below by [Date].')}
${heading('Keep your account secure', { size: 22 })}
${para('We’ve strengthened security across the platform. A few quick steps will make sure your account is fully protected.')}
${steps(c, [
      ['Review account activity', 'Check recent sign-ins and remove anything you don’t recognise.'],
      ['Turn on two-factor authentication', 'Add a second step to protect against stolen passwords.'],
      ['Update your password', 'Choose a unique password you don’t use anywhere else.'],
    ])}
${center(button(c, 'Review security settings', '[Link URL]'))}
${para('If you didn’t expect this email, contact support straight away.', 'font-size:13px;color:#94a3b8;margin-bottom:0;')}`,
  }),
});

const global8 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'You’re invited: [Event name]',
  html: shell({
    body: `
${img(ph(520, 240, 'Event banner'), 'Event banner', 520, 'margin-bottom:24px;')}
${eyebrow('You’re invited', c)}
${heading('[Event name]')}
${para('Join us for a live session on [topic]. Bring your questions — there will be time for Q&amp;A.')}
${facts([
      ['Date', '[Date]'],
      ['Time', '[Time] GMT'],
      ['Where', '[Online link / Venue]'],
      ['Host', '[Host name]'],
    ])}
${heading('What you’ll learn', { tag: 'h3', size: 17 })}
${bullets(['First key takeaway', 'Second key takeaway', 'Third key takeaway'])}
${center(button(c, 'Reserve your seat', '[Registration URL]'))}`,
  }),
});

const letter = (subject, opening) => ({ primaryColor: c = DEFAULT } = {}) => ({
  subject,
  html: shell({
    body: `
${para('Hello,', 'color:#0f172a;')}
${para(opening, 'color:#0f172a;')}
${para('Add a second paragraph with the detail, the reason, or the next step.', 'color:#0f172a;')}
${para('Thank you again for your time and for being part of our community.', 'color:#0f172a;')}
${para('Best regards,<br/>[Your name]<br/>[Job title]', 'color:#0f172a;margin-bottom:20px;')}
${logo(160)}
<p style="margin:16px 0 0;font-size:14px;line-height:1.7;color:#0f172a;">${BRAND.name}<br/><a href="https://${BRAND.website}" style="color:${c};">${BRAND.website}</a></p>`,
  }),
});

const global9 = letter('A message from [Name], [Job title]', 'I wanted to personally thank you for being a valued part of the NOC Platform community.');

const global10 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Season’s greetings from NOC Platform',
  html: shell({
    body: `
${img(ph(520, 300, 'Seasonal greeting image'), 'Seasonal greeting', 520, 'margin-bottom:28px;')}
${heading('Season’s greetings', { tag: 'h1', size: 28, align: 'center' })}
${para('Wishing you and your team a wonderful season. Thank you for being with us this year.', 'text-align:center;')}
${rule()}
${para('<strong>Support hours:</strong> [Dates and hours during the holidays]', 'text-align:center;font-size:14px;')}
${center(button(c, 'Contact support', '[Support URL]'), 16)}`,
  }),
});

/* ───────────────── TENANT TEMPLATES ───────────────── */

const tenant1 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Welcome aboard — your workspace is ready',
  html: shell({
    header: barHeader(c),
    body: `
${img(ph(520, 220, 'Welcome image'), 'Welcome', 520, 'margin-bottom:24px;')}
${heading('Welcome aboard')}
${para('Hello, your workspace is ready. Here’s how to get up and running quickly.')}
${heading('Get started in three steps', { tag: 'h3', size: 17, mb: 18 })}
${steps(c, [
      ['Sign in', 'Use the button below and sign in with your admin account.'],
      ['Set up your team', 'Invite colleagues and assign their roles.'],
      ['Explore the dashboard', 'Check live status, alerts, and reports in one place.'],
    ])}
${center(button(c, 'Open your dashboard', '[Login URL]'))}`,
  }),
});

const tenant2 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Update to your account',
  html: shell({
    header: logoHeader(),
    body: `
${eyebrow('Account update', c)}
${heading('We’ve made a change to your account', { size: 22 })}
${para('Hello, we’re writing to let you know about an update that affects your account.')}
${facts([
      ['What changed', '[Describe the change]'],
      ['Effective date', '[Date]'],
      ['Action needed', '[None / describe what to do]'],
    ])}
${para('If you have any questions, simply reply to this email and we’ll help.')}
${center(button(c, 'Review your account', '[Account URL]'))}`,
  }),
});

const tenant3 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Industry insight: [topic]',
  html: shell({
    header: barHeader(c),
    body: `
${img(ph(520, 220, 'Industry insight image'), 'Industry insight', 520, 'margin-bottom:24px;')}
${eyebrow('Industry insight', c)}
${heading('[What’s changing in your industry]')}
${para('Hello, we’ve put together a short briefing on what this means for teams like yours.')}
${heading('Key takeaways', { tag: 'h3', size: 17 })}
${bullets(['First takeaway for this industry', 'Second takeaway for this industry', 'Third takeaway for this industry'])}
${callout(c, '#f1f5f9', 'Recommended next step', 'Explain the one thing you’d like readers to do next.')}
${center(button(c, 'Read the full insight', '[Link URL]'))}`,
  }),
});

const tenant4 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Get more from [Feature name]',
  html: shell({
    header: logoHeader(),
    body: `
${eyebrow('Feature spotlight', c)}
${heading('Get more from [Feature name]', { size: 24 })}
${para('Hello, here are two ways your team can make better use of this feature.')}
<div style="height:8px;line-height:8px;">&nbsp;</div>
${media(ph(150, 110, 'Tip 1'), 'Use case one', 'Explain the first use case and the result it delivers.')}
${media(ph(150, 110, 'Tip 2'), 'Use case two', 'Explain the second use case and the result it delivers.')}
${center(button(c, 'Try it now', '[Link URL]'), 20)}`,
  }),
});

const tenant5 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Training session: [Session title]',
  html: shell({
    body: `
${img(ph(520, 220, 'Training banner'), 'Training session', 520, 'margin-bottom:24px;')}
${eyebrow('Training session', c)}
${heading('[Session title]')}
${para('Hello, we’re running a hands-on session to help your team get the most from the platform.')}
${facts([
      ['Date', '[Date]'],
      ['Time', '[Time] GMT'],
      ['Format', '[Online / On-site]'],
      ['Trainer', '[Name]'],
    ])}
${heading('Agenda', { tag: 'h3', size: 17 })}
${bullets(['Introduction and goals', 'Live walkthrough', 'Questions and next steps'])}
${center(button(c, 'Register now', '[Registration URL]'))}`,
  }),
});

const tenant6 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Service notice: [Service name]',
  html: shell({
    header: barHeader(c),
    body: `
${callout('#d97706', '#fffbeb', 'Service disruption', 'We’re aware of an issue affecting some customers and are working on it.')}
${heading('Service status update', { size: 22 })}
${para('Hello, here is the latest on the issue affecting your account.')}
${facts([
      ['Status', '[Investigating / Identified / Resolved]'],
      ['Affected services', '[Service names]'],
      ['Started', '[Time] GMT'],
      ['Next update', '[Time] GMT'],
    ])}
${para('We apologise for the inconvenience and will keep you updated.')}
${center(button(c, 'View live status', '[Status page URL]'))}`,
  }),
});

const tenant7 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Your subscription renews on [Date]',
  html: shell({
    header: logoHeader(),
    body: `
${heading('Your subscription renews soon', { size: 24 })}
${para('Hello, this is a reminder that your subscription is due to renew.')}
${facts([
      ['Plan', '[Plan name]'],
      ['Renewal date', '[Date]'],
      ['Amount', '[Amount]'],
    ])}
${center(button(c, 'Manage subscription', '[Billing URL]'))}
${para('Need to make changes? Reply to this email and we’ll take care of it.', 'font-size:13px;color:#94a3b8;margin-bottom:0;')}`,
  }),
});

const tenant8 = ({ primaryColor: c = DEFAULT } = {}) => ({
  subject: 'Help us improve — 2-minute survey',
  html: shell({
    body: `
${img(ph(520, 160, 'Survey banner'), 'Survey', 520, 'margin-bottom:24px;')}
${heading('Help us improve', { align: 'center' })}
${para('Hello, your feedback shapes what we build next. It takes about two minutes.', 'text-align:center;')}
${center(button(c, 'Take the survey', '[Survey URL]'))}
${para('Your answers go straight to our product team.', 'text-align:center;font-size:13px;color:#94a3b8;margin-bottom:0;')}`,
  }),
});

const tenant9 = letter('A message for your team', 'Write your custom message here. Keep it personal and focused on one clear point.');

/* ───────────────── WELCOME TEMPLATE (used by welcome_email.py) ───────────────── */

const tenantWelcome = ({ primaryColor: c = DEFAULT, variables = {} } = {}) => {
  const companyName = variables.company_name || '[Company Name]';
  const adminName = variables.admin_full_name || '[Admin Name]';
  const email = variables.admin_email || '[Admin Email]';
  const tempPassword = variables.temporary_password || '[Temporary Password]';
  const loginUrl = variables.login_url || '[Login URL]';
  const tier = (variables.subscription_tier || 'starter').toLowerCase();
  const tierLabel = tier.charAt(0).toUpperCase() + tier.slice(1);

  return {
    subject: `Welcome to NOC Platform — your ${tierLabel} workspace is ready`,
    html: shell({
      header: barHeader(c),
      body: `
${img(ph(520, 220, 'Welcome'), 'Welcome', 520, 'margin-bottom:24px;')}
${eyebrow('Welcome aboard', c)}
${heading(`Welcome to ${companyName}`, { size: 24 })}
${para(`Hi <strong>${adminName}</strong>,`)}
${para('Your NOC Platform workspace is ready. Below are your account details to get you started.')}

${facts([
      ['Company', companyName],
      ['Plan', tierLabel],
      ['Email', `<span style="font-family:monospace;">${email}</span>`],
      ['Temporary Password', `<span style="font-family:monospace;font-weight:700;">${tempPassword}</span>`],
    ])}

${center(button(c, 'Sign in to your workspace →', loginUrl))}

${callout(c, '#f1f5f9', 'First-time login', 'Click the button above — we\'ll pre-fill your email address. Enter the temporary password shown above, then you\'ll be asked to set a new, secure password.')}

${para('If you didn\'t request this account, please contact support immediately.', 'font-size:13px;color:#94a3b8;')}`,
    }),
  };
};

/* ───────────────── REGISTRIES ───────────────── */

export const GLOBAL_TEMPLATES = [
  { id: 'global-1', name: 'Announcement', category: 'Announcement', fn: global1, previewColor: '#2563EB' },
  { id: 'global-2', name: 'News Release', category: 'Press', fn: global2, previewColor: '#c9a227' },
  { id: 'global-3', name: 'What’s New', category: 'Product', fn: global3, previewColor: '#7c3aed' },
  { id: 'global-4', name: 'Maintenance Notice', category: 'Alert', fn: global4, previewColor: '#ef4444' },
  { id: 'global-5', name: 'Monthly Newsletter', category: 'Newsletter', fn: global5, previewColor: '#0ea5e9' },
  { id: 'global-6', name: 'Quick Tip', category: 'Education', fn: global6, previewColor: '#10b981' },
  { id: 'global-7', name: 'Security Update', category: 'Alert', fn: global7, previewColor: '#dc2626' },
  { id: 'global-8', name: 'Event Invitation', category: 'Event', fn: global8, previewColor: '#f59e0b' },
  { id: 'global-9', name: 'Personal Letter', category: 'Letter', fn: global9, previewColor: '#0f172a' },
  { id: 'global-10', name: 'Seasonal Greeting', category: 'Greeting', fn: global10, previewColor: '#8b5cf6' },
];

export const TENANT_TEMPLATES = [
  { id: 'tenant-welcome', name: 'Welcome (Auto-sends)', category: 'Onboarding', fn: tenantWelcome, previewColor: '#2563EB', isSystem: true },
  { id: 'tenant-1', name: 'Welcome (Simple)', category: 'Onboarding', fn: tenant1, previewColor: '#2563EB' },
  { id: 'tenant-2', name: 'Account Update', category: 'Account', fn: tenant2, previewColor: '#6366f1' },
  { id: 'tenant-3', name: 'Industry Insight', category: 'Industry', fn: tenant3, previewColor: '#0ea5e9' },
  { id: 'tenant-4', name: 'Feature Spotlight', category: 'Product', fn: tenant4, previewColor: '#7c3aed' },
  { id: 'tenant-5', name: 'Training Invitation', category: 'Event', fn: tenant5, previewColor: '#f59e0b' },
  { id: 'tenant-6', name: 'Service Notice', category: 'Alert', fn: tenant6, previewColor: '#d97706' },
  { id: 'tenant-7', name: 'Subscription Reminder', category: 'Billing', fn: tenant7, previewColor: '#10b981' },
  { id: 'tenant-8', name: 'Feedback Survey', category: 'Feedback', fn: tenant8, previewColor: '#ec4899' },
  { id: 'tenant-9', name: 'Personal Message', category: 'Letter', fn: tenant9, previewColor: '#0f172a' },
];