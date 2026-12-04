export type StaffInvitationEmail = {
  name: string;
  restaurant: string;
  panels: readonly string[];
  activationUrl: string;
};

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]!,
  );
}

/** Inline styles and table layout keep transactional mail readable in Outlook and Gmail. */
export function staffInvitationEmail(input: StaffInvitationEmail) {
  const url = new URL(input.activationUrl);
  if (!["https:", "http:"].includes(url.protocol)) throw new Error("Invalid activation URL.");
  const name = escapeHtml(input.name);
  const restaurant = escapeHtml(input.restaurant);
  const href = escapeHtml(url.href);
  const panels = input.panels.map(escapeHtml).join(" · ");
  return {
    subject: `Your staff access to ${input.restaurant}`.replace(/[\r\n]/g, " "),
    text: `Hello ${input.name},\n\nYou’ve been invited to ${input.restaurant} on Table Service.\nPanel access: ${input.panels.join(", ")}\n\nActivate your account: ${url.href}\n\nThis private link expires in 24 hours and works once. Opening the link lets you review and activate your account. Your username and password will appear after activation. Save them before continuing to your dashboard.\n\nIf you weren’t expecting this invitation, contact your restaurant owner.\nTable Service`,
    html: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>Your staff invitation</title></head>
<body style="margin:0;padding:0;background:#f7f2fa;color:#1d1b20;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">Your place at ${restaurant} is ready. Activate your staff account.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f2fa;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="560" cellspacing="0" cellpadding="0" style="width:100%;max-width:560px;">
<tr><td style="padding:0 12px 24px;font-size:20px;font-family:Georgia,serif;color:#493578;">Table Service</td></tr>
<tr><td style="padding:32px 24px;background:#ffffff;border-radius:28px;">
<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:#49454f;">Hello ${name},</p>
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:32px;font-weight:400;line-height:40px;">Welcome to<br>${restaurant}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:26px;color:#49454f;">Your restaurant owner has invited you to join the team.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:18px 20px;background:#eaddff;border-radius:18px;color:#4f378b;">
<p style="margin:0 0 6px;font-size:13px;line-height:20px;">Your panel access</p>
<p style="margin:0;font-size:16px;line-height:26px;font-weight:bold;">${panels}</p>
</td></tr></table>
<p style="margin:24px 0;font-size:16px;line-height:26px;color:#49454f;">Activate your account to receive your username and password, then head to your dashboard.</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#6750a4" style="border-radius:28px;mso-padding-alt:16px 28px;">
<a href="${href}" style="display:inline-block;padding:16px 28px;border-radius:28px;background:#6750a4;color:#ffffff;font-size:16px;font-weight:bold;line-height:24px;text-decoration:none;">Activate staff account</a>
</td></tr></table>
<p style="margin:20px 0 0;font-size:14px;line-height:22px;color:#49454f;">This private link expires in 24 hours and works once. Save your sign-in details when they appear.</p>
<div style="margin-top:28px;padding-top:20px;border-top:1px solid #e7e0ec;">
<p style="margin:0 0 8px;font-size:12px;line-height:20px;color:#625b71;">Button not opening? Copy this link into your browser.</p>
<a href="${href}" style="font-size:12px;line-height:20px;color:#6750a4;word-break:break-all;">${href}</a>
</div></td></tr>
<tr><td style="padding:24px 12px;font-size:13px;line-height:21px;color:#625b71;">If you weren’t expecting this invitation, contact your restaurant owner.<br>Table Service · Staff account invitation</td></tr>
</table></td></tr></table></body></html>`,
  };
}
