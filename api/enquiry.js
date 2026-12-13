const RECIPIENT = 'abodedecs@hotmail.com';
const DEFAULT_FROM = 'Abode Decs <website@abodedecs.com>';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { name, email, postcode, phone = '', message, website = '', turnstileToken } = body;

    if (website) return res.status(200).json({ ok: true });
    if (!name || !email || !postcode || !phone || !message || !turnstileToken) {
      return res.status(400).json({ error: 'Complete all required fields and the security check.' });
    }
    if (String(message).length > 8000 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return res.status(400).json({ error: 'Check the enquiry details and try again.' });
    }
    if (!process.env.TURNSTILE_SECRET_KEY || !process.env.RESEND_API_KEY) {
      return res.status(503).json({ error: 'The enquiry service is not configured yet.' });
    }

    const verification = new URLSearchParams({
      secret: process.env.TURNSTILE_SECRET_KEY,
      response: String(turnstileToken),
    });
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) verification.set('remoteip', String(forwarded).split(',')[0].trim());

    const turnstileResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: verification,
    });
    const turnstile = await turnstileResponse.json();
    if (!turnstile.success) {
      return res.status(403).json({ error: 'The security check was unsuccessful. Please try again.' });
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safePostcode = escapeHtml(postcode);
    const safePhone = escapeHtml(phone);
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br>');

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM,
        to: [RECIPIENT],
        reply_to: String(email),
        subject: `Abode Decs website enquiry - ${String(name)}`,
        text: String(message),
        html: `
          <h2>New Abode Decs website enquiry</h2>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Phone:</strong> ${safePhone}</p>
          <p><strong>Property postcode:</strong> ${safePostcode}</p>
          <hr>
          <p>${safeMessage}</p>
        `,
      }),
    });

    if (!emailResponse.ok) {
      return res.status(502).json({ error: 'The email service could not send the enquiry. Please try again.' });
    }

    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Unable to send the enquiry right now.' });
  }
};
