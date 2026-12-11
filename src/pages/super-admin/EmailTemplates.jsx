// ─── TEMPLATE WRAPPER ───
const wrapper = (primaryColor, bodyHtml, footerText = "") => `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
  <div style="background: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
    ${bodyHtml}
    <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
      <p style="color: #94a3b8; font-size: 12px; margin: 0;">${footerText || `© ${new Date().getFullYear()} NOC Platform. All rights reserved.`}</p>
    </div>
  </div>
</div>`;

// ─── GLOBAL TEMPLATES (9 Total) ───
export const templateGlobal1 = ({ primaryColor }) => ({
  subject: `Important Update from NOC Platform`,
  html: wrapper(primaryColor, `
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: ${primaryColor}; font-size: 24px; margin: 0;">Important Update</h1>
    </div>
    <p style="color: #334155; font-size: 16px; line-height: 1.6;">Hi [Admin Name],</p>
    <p style="color: #64748b; line-height: 1.6;">We have an important update to share with you about your account.</p>
    <div style="background: #f1f5f9; border-left: 4px solid ${primaryColor}; padding: 20px; margin: 30px 0; border-radius: 4px;">
      <p style="margin: 0; color: #334155;">Replace this text with your update details. Use bullet points or short paragraphs.</p>
    </div>
    <p style="color: #64748b; font-size: 14px;">If you have questions, reply to this email.</p>
  `)
});

export const templateGlobal2 = ({ primaryColor }) => ({
  subject: `New Feature Available`,
  html: wrapper(primaryColor, `
    <h2 style="color: #1e293b; font-size: 22px; margin-bottom: 8px;">What's New</h2>
    <p style="color: #64748b; font-size: 15px; margin-bottom: 30px;">We've been hard at work adding new features.</p>
    <div style="border-left: 4px solid ${primaryColor}; padding: 4px 20px; margin: 20px 0;">
      <h3 style="color: #1e293b; margin: 0 0 8px;">Feature One</h3>
      <p style="color: #64748b; margin: 0;">Describe the feature here.</p>
    </div>
    <div style="border-left: 4px solid ${primaryColor}; padding: 4px 20px; margin: 20px 0;">
      <h3 style="color: #1e293b; margin: 0 0 8px;">Feature Two</h3>
      <p style="color: #64748b; margin: 0;">Describe the feature here.</p>
    </div>
    <div style="text-align: center; margin: 40px 0;">
      <a href="#" style="display: inline-block; background: ${primaryColor}; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold;">Learn More</a>
    </div>
  `)
});

export const templateGlobal3 = ({ primaryColor }) => ({
  subject: `System Maintenance Scheduled`,
  html: wrapper(primaryColor, `
    <div style="background: #fef2f2; border: 2px solid #ef4444; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 30px;">
      <h2 style="color: #b91c1c; margin: 0; font-size: 20px;">Scheduled Maintenance</h2>
    </div>
    <p style="color: #334155; line-height: 1.6;">Please be advised that we will be performing scheduled maintenance on <strong>[Date]</strong> from <strong>[Start Time]</strong> to <strong>[End Time]</strong>.</p>
    <p style="color: #64748b; line-height: 1.6;">During this time, the platform may be temporarily unavailable.</p>
  `)
});

export const templateGlobal4 = ({ primaryColor }) => ({
  subject: `Quarterly Newsletter`,
  html: wrapper(primaryColor, `
    <h1 style="color: #1e293b; font-size: 26px; text-align: center; margin-bottom: 20px;">Quarterly Newsletter</h1>
    <p style="color: #64748b; line-height: 1.6;">Here is a recap of what happened this quarter and what's coming next.</p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
    <h3 style="color: #1e293b;">Highlights</h3>
    <ul style="color: #64748b; line-height: 1.8; padding-left: 20px;">
      <li>Milestone one</li>
      <li>Milestone two</li>
      <li>Milestone three</li>
    </ul>
  `)
});

export const templateGlobal5 = ({ primaryColor }) => ({
  subject: `A Message from Our CEO`,
  html: wrapper(primaryColor, `
    <p style="color: #334155; font-size: 16px;">Hello,</p>
    <p style="color: #475569; line-height: 1.8; font-size: 15px;">I wanted to personally thank you for being a valued part of the NOC Platform community.</p>
    <p style="color: #475569; line-height: 1.8; font-size: 15px;">This year has been incredible, and we couldn't have done it without you.</p>
    <p style="color: #1e293b; margin-top: 30px;">Sincerely,<br/><strong>The CEO</strong></p>
  `)
});

export const templateGlobal6 = ({ primaryColor }) => ({
  subject: `Security Update`,
  html: wrapper(primaryColor, `
    <h2 style="color: #1e293b;">Security Update</h2>
    <p style="color: #64748b; line-height: 1.6;">We recently rolled out new security enhancements to keep your data safe.</p>
    <div style="background: #f0fdf4; border: 1px solid #22c55e; padding: 15px; border-radius: 8px; margin-top: 20px;">
      <p style="color: #166534; margin: 0; font-size: 14px;"><strong>Action Required:</strong> Please review your account settings.</p>
    </div>
  `)
});

export const templateGlobal7 = ({ primaryColor }) => ({
  subject: `Holiday Greetings`,
  html: wrapper(primaryColor, `
    <div style="text-align: center; padding: 20px 0;">
      <h1 style="color: ${primaryColor}; font-size: 28px;">Happy Holidays</h1>
      <p style="color: #64748b; line-height: 1.6; margin-top: 20px;">Wishing you a wonderful holiday season from all of us at NOC Platform.</p>
    </div>
  `)
});

export const templateGlobal8 = ({ primaryColor }) => ({
  subject: `New Integration Released`,
  html: wrapper(primaryColor, `
    <h2 style="color: #1e293b;">New Integration</h2>
    <p style="color: #64748b; line-height: 1.6;">We've just released a new integration that connects your platform to popular tools.</p>
    <p style="margin: 30px 0; text-align: center;">
      <a href="#" style="color: ${primaryColor}; font-weight: bold; text-decoration: underline;">View Integration Docs</a>
    </p>
  `)
});

export const templateGlobal9 = ({ primaryColor }) => ({
  subject: `Community Update`,
  html: wrapper(primaryColor, `
    <h1 style="color: #1e293b; font-size: 24px;">Community Update</h1>
    <p style="color: #64748b; line-height: 1.6;">Our community is growing! Here's what's happening.</p>
    <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin-top: 20px;">
      <p style="margin: 0; color: #334155;">Share your story or feedback by replying to this email.</p>
    </div>
  `)
});

// ─── TENANT TEMPLATES (3 Total) ───
export const templateTenant1 = ({ companyName, primaryColor }) => ({
  subject: `Welcome to ${companyName}`,
  html: wrapper(primaryColor, `
    <p style="color: #334155; font-size: 16px;">Hi [Admin Name],</p>
    <p style="color: #64748b; line-height: 1.6;">Your <strong>${companyName}</strong> workspace is ready. Click below to log in.</p>
    <div style="text-align: center; margin: 40px 0;">
      <a href="[Login URL]" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">Open Dashboard</a>
    </div>
  `)
});

export const templateTenant2 = ({ companyName, primaryColor }) => ({
  subject: `Password Reset for ${companyName}`,
  html: wrapper(primaryColor, `
    <p style="color: #334155;">Hi [Name],</p>
    <p style="color: #64748b;">We received a request to reset your password.</p>
    <div style="text-align: center; margin: 40px 0;">
      <a href="[Reset URL]" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">Reset Password</a>
    </div>
  `)
});

export const templateTenant3 = ({ companyName, primaryColor }) => ({
  subject: `Custom Message for ${companyName}`,
  html: wrapper(primaryColor, `
    <p style="color: #334155;">Hello,</p>
    <p style="color: #64748b;">Write your custom message here.</p>
  `)
});


// ─── REGISTRIES ───
export const GLOBAL_TEMPLATES = [
  { id: "global-1", name: "Important Update", category: "Announcement", fn: templateGlobal1, previewColor: "#2563EB" },
  { id: "global-2", name: "New Feature", category: "Newsletter", fn: templateGlobal2, previewColor: "#7c3aed" },
  { id: "global-3", name: "Maintenance Alert", category: "Alert", fn: templateGlobal3, previewColor: "#ef4444" },
  { id: "global-4", name: "Quarterly Recap", category: "Newsletter", fn: templateGlobal4, previewColor: "#0ea5e9" },
  { id: "global-5", name: "CEO Message", category: "Newsletter", fn: templateGlobal5, previewColor: "#0f172a" },
  { id: "global-6", name: "Security Update", category: "Alert", fn: templateGlobal6, previewColor: "#10b981" },
  { id: "global-7", name: "Holiday Greeting", category: "Greeting", fn: templateGlobal7, previewColor: "#f59e0b" },
  { id: "global-8", name: "Integration Release", category: "Product", fn: templateGlobal8, previewColor: "#06b6d4" },
  { id: "global-9", name: "Community Note", category: "Community", fn: templateGlobal9, previewColor: "#8b5cf6" },
];

export const TENANT_TEMPLATES = [
  { id: "tenant-1", name: "Onboarding", category: "Onboarding", fn: templateTenant1, previewColor: "#2563EB" },
  { id: "tenant-2", name: "Password Reset", category: "Security", fn: templateTenant2, previewColor: "#f59e0b" },
  { id: "tenant-3", name: "Custom Message", category: "Custom", fn: templateTenant3, previewColor: "#10b981" },
];