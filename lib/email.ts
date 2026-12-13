import nodemailer, { type Transporter } from "nodemailer";

let transport: Transporter | null = null;
function tx() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transport;
}

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "";

/** Sends a short plain email with a link back to the site. Never throws. */
type Attachment = { filename: string; content: string; contentType: string };

export async function sendMail(to: string | null | undefined, subject: string, lines: string[], path = "/houses", attachments: Attachment[] = []) {
  if (!to) return;
  const t = tx();
  const text = [...lines, "", "Naš drugi dom", site() + path].join("\n");
  if (!t) {
    console.log("[mail skipped, no SMTP]", to, subject);
    return;
  }
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const html = `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.6;color:#1b2228;max-width:520px">
${lines.map((l) => `<p style="margin:0 0 12px">${esc(l)}</p>`).join("")}
<p style="margin:28px 0 4px;font-size:18px">Naš drugi dom</p>
<p style="margin:0"><a href="${esc(site() + path)}" style="color:#1f6f78">${esc(site().replace(/^https?:\/\//, "") + path)}</a></p></div>`;
  try {
    await t.sendMail({ from: process.env.MAIL_FROM || `"Naš drugi dom" <${process.env.SMTP_USER}>`, to, subject, text, html, attachments });
  } catch (e) {
    console.error("mail failed", e);
  }
}
