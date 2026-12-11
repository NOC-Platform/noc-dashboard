// All email templates used by the Super Admin email builder.
// Each function returns { subject, html }.
// Templates use pure HTML/CSS — no external images, no emojis.

const wrapper = (primaryColor, logoUrl, companyName, bodyHtml, footerText = "") => `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
  <div style="background: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
    ${logoUrl
      ? `<div style="text-align: center; margin-bottom: 24px;"><img src="${logoUrl}" alt="${companyName}" style="max-height: 48px;" /></div>`
      : `<div style="text-align: center; margin-bottom: 24px;"><h2 style="color: ${primaryColor}; margin: 0; font-size: 22px; letter-spacing: 0.5px;">${companyName}</h2></div>`}
    ${bodyHtml}
    <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
      <p style="color: #94a3b8; font-size: 12px; margin: 0;">${footerText || `© ${new Date().getFullYear()} ${companyName}. All rights reserved.`}</p>
    </div>
  </div>
</div>`;

// ─── ONBOARDING TEMPLATES ───
export const templateOnboardingClassic = ({ companyName = "NOC Platform", primaryColor = "#2563EB", logoUrl = "" }) => ({
  subject: `Welcome to ${companyName} — Your Account is Ready`,
  html: wrapper(primaryColor, logoUrl, companyName, `
    <p style="color: #1e293b; font-size: 16px;">Hi [Admin Name],</p>
    <p style="color: #64748b; line-height: 1.6;">
      Your <strong>${companyName}</strong> workspace has been created on the NOC Platform.
      Your industry template has been automatically applied with customized colors, modules, and terminology.
    </p>

    <div style="background: #f1f5f9; border-left: 4px solid ${primaryColor}; padding: 20px; margin: 30px 0; border-radius: 4px;">
      <h3 style="margin: 0 0 15px; color: #1e293b; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Your Login Details</h3>
      <p style="margin: 8px 0; color: #334155;"><strong>Login URL:</strong> <a href="[Login URL]" style="color: ${primaryColor};">[Login URL]</a></p>
      <p style="margin: 8px 0; color: #334155;"><strong>Email:</strong> [Email]</p>
      <p style="margin: 8px 0; color: #334155;"><strong>Password:</strong> [Password]</p>
    </div>

    <p style="color: #64748b; font-size: 14px; line-height: 1.6;">
      Please change your password after your first login. If you have any questions, reply to this email.
    </p>
  `, `Welcome aboard,<br><strong>The ${companyName} Team</strong>`)
});

export const templateOnboardingModern = ({ companyName = "NOC Platform", primaryColor = "#6366F1", logoUrl = "" }) => ({
  subject: `${companyName} is ready for you`,
  html: wrapper(primaryColor, logoUrl, companyName, `
    <div style="text-align: center; margin-bottom: 30px;">
      <div style="display: inline-block; background: ${primaryColor}20; color: ${primaryColor}; padding: 8px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">Welcome Aboard</div>
    </div>
    <h1 style="color: #1e293b; font-size: 24px; text-align: center; margin-bottom: 20px;">Hello [Admin Name]</h1>
    <p style="color: #64748b; line-height: 1.6; text-align: center;">
      We've set everything up. Your <strong>${companyName}</strong> workspace is ready.
      Click the button below to log in and get started.
    </p>

    <div style="text-align: center; margin: 40px 0;">
      <a href="[Login URL]" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 15px;">Open My Dashboard</a>
    </div>

    <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin: 30px 0;">
      <p style="margin: 4px 0; color: #64748b; font-size: 13px;"><strong>Email:</strong> [Email]</p>
      <p style="margin: 4px 0; color: #64748b; font-size: 13px;"><strong>Password:</strong> [Password]</p>
    </div>

    <p style="color: #94a3b8; font-size: 12px; text-align: center;">For security, change your password after first login.</p>
  `)
});

// ─── PASSWORD RESET TEMPLATES ───
export const templatePasswordResetClassic = ({ companyName = "NOC Platform", primaryColor = "#2563EB", logoUrl = "" }) => ({
  subject: `Reset your ${companyName} password`,
  html: wrapper(primaryColor, logoUrl, companyName, `
    <p style="color: #1e293b; font-size: 16px;">Hi [Name],</p>
    <p style="color: #64748b; line-height: 1.6;">
      We received a request to reset your ${companyName} password. Click the button below to set a new password.
    </p>

    <div style="text-align: center; margin: 40px 0;">
      <a href="[Reset URL]" style="display: inline-block; background: ${primaryColor}; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">Reset My Password</a>
    </div>

    <div style="background: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 8px;">
      <p style="margin: 0; color: #92400e; font-size: 14px;"><strong>Note:</strong> This link expires in 30 minutes.</p>
    </div>

    <p style="color: #94a3b8; font-size: 13px; margin-top: 20px;">
      If you didn't request this, you can safely ignore this email.
    </p>
  `)
});

export const templatePasswordResetMinimal = ({ companyName = "NOC Platform", primaryColor = "#0ea5e9", logoUrl = "" }) => ({
  subject: `Password reset request`,
  html: wrapper(primaryColor, logoUrl, companyName, `
    <h2 style="color: #1e293b; font-size: 20px; margin-bottom: 20px;">Password Reset</h2>
    <p style="color: #64748b; line-height: 1.6;">Hi [Name], someone requested a password reset for your account.</p>
    <p style="margin: 30px 0;">
      <a href="[Reset URL]" style="color: ${primaryColor}; font-weight: bold; text-decoration: underline; font-size: 16px;">Set a new password</a>
    </p>
    <p style="color: #94a3b8; font-size: 13px;">This link expires in 30 minutes. If this wasn't you, no action is required.</p>
  `)
});

// ─── NEWSLETTER TEMPLATES ───
export const templateNewsletterFeature = ({ companyName = "NOC Platform", primaryColor = "#7c3aed", logoUrl = "" }) => ({
  subject: `New from ${companyName}`,
  html: wrapper(primaryColor, logoUrl, companyName, `
    <h1 style="color: #1e293b; font-size: 26px; margin-bottom: 8px;">What's New This Month</h1>
    <p style="color: #64748b; font-size: 15px; margin-bottom: 30px;">Here's what we've been building for you.</p>

    <div style="border-left: 4px solid ${primaryColor}; padding: 4px 20px; margin: 20px 0;">
      <h3 style="color: #1e293b; margin: 0 0 8px;">Feature One</h3>
      <p style="color: #64748b; line-height: 1.6; margin: 0;">Describe a new feature or improvement here.</p>
    </div>

    <div style="border-left: 4px solid ${primaryColor}; padding: 4px 20px; margin: 20px 0;">
      <h3 style="color: #1e293b; margin: 0 0 8px;">Feature Two</h3>
      <p style="color: #64748b; line-height: 1.6; margin: 0;">Another highlight or announcement goes here.</p>
    </div>

    <div style="border-left: 4px solid ${primaryColor}; padding: 4px 20px; margin: 20px 0;">
      <h3 style="color: #1e293b; margin: 0 0 8px;">Feature Three</h3>
      <p style="color: #64748b; line-height: 1.6; margin: 0;">One more update to share with your users.</p>
    </div>

    <div style="text-align: center; margin: 40px 0;">
      <a href="[Link URL]" style="display: inline-block; background: ${primaryColor}; color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: bold;">Learn More</a>
    </div>
  `)
});

export const templateNewsletterAnnouncement = ({ companyName = "NOC Platform", primaryColor = "#dc2626", logoUrl = "" }) => ({
  subject: `Important update from ${companyName}`,
  html: wrapper(primaryColor, logoUrl, companyName, `
    <div style="background: ${primaryColor}15; border: 2px solid ${primaryColor}; border-radius: 12px; padding: 20px; margin-bottom: 30px; text-align: center;">
      <h2 style="color: ${primaryColor}; margin: 0; font-size: 20px;">Important Announcement</h2>
    </div>

    <p style="color: #1e293b; font-size: 16px; font-weight: bold;">Hi [Name],</p>
    <p style="color: #64748b; line-height: 1.6;">
      We have an important update to share with you about your ${companyName} account.
    </p>

    <div style="background: #f8fafc; border-radius: 8px; padding: 24px; margin: 30px 0;">
      <p style="color: #334155; line-height: 1.6; margin: 0;">
        Replace this paragraph with your announcement body. You can write multiple paragraphs here.
      </p>
    </div>

    <p style="color: #64748b; font-size: 14px; line-height: 1.6;">
      If you have any questions, please don't hesitate to reach out to our team.
    </p>
  `)
});

export const templateNewsletterMinimal = ({ companyName = "NOC Platform", primaryColor = "#0f172a", logoUrl = "" }) => ({
  subject: `A note from ${companyName}`,
  html: wrapper(primaryColor, logoUrl, companyName, `
    <p style="color: #1e293b; font-size: 16px;">Hello,</p>
    <p style="color: #475569; line-height: 1.8; font-size: 15px;">
      Write your message here. Minimal, clean, and distraction-free.
    </p>
    <p style="color: #475569; line-height: 1.8; font-size: 15px;">
      You can add multiple paragraphs. Each one will render with comfortable spacing.
    </p>
    <p style="color: #1e293b; font-size: 15px; margin-top: 30px;">Best regards,<br><strong>The ${companyName} Team</strong></p>
  `)
});

// ─── REGISTRY ───
export const TEMPLATE_LIBRARY = [
  { id: "onboarding-classic", name: "Onboarding (Classic)", category: "Onboarding", fn: templateOnboardingClassic, previewColor: "#2563EB" },
  { id: "onboarding-modern", name: "Onboarding (Modern)", category: "Onboarding", fn: templateOnboardingModern, previewColor: "#6366F1" },
  { id: "reset-classic", name: "Password Reset (Classic)", category: "Password Reset", fn: templatePasswordResetClassic, previewColor: "#2563EB" },
  { id: "reset-minimal", name: "Password Reset (Minimal)", category: "Password Reset", fn: templatePasswordResetMinimal, previewColor: "#0ea5e9" },
  { id: "newsletter-feature", name: "Newsletter (Features)", category: "Newsletter", fn: templateNewsletterFeature, previewColor: "#7c3aed" },
  { id: "newsletter-announcement", name: "Newsletter (Announcement)", category: "Newsletter", fn: templateNewsletterAnnouncement, previewColor: "#dc2626" },
  { id: "newsletter-minimal", name: "Newsletter (Minimal)", category: "Newsletter", fn: templateNewsletterMinimal, previewColor: "#0f172a" },
];