const RECIPIENT = 'abodedecs@hotmail.com';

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
    if (!process.env.TURNSTILE_SECRET_KEY) {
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

    const emailResponse = await fetch('https://formsubmit.co/ajax/' + RECIPIENT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: 'https://www.abodedecs.com',
        Referer: 'https://www.abodedecs.com/contact.html',
      },
      body: JSON.stringify({
        _subject: 'Abode Decs project enquiry',
        _template: 'table',
        _captcha: 'false',
        name: String(name),
        email: String(email),
        postcode: String(postcode),
        phone: String(phone),
        enquiry: String(message),
      }),
    });
    const emailResult = await emailResponse.json().catch(() => ({}));
    if (!emailResponse.ok || emailResult.success === 'false' || emailResult.success === false) {
      return res.status(502).json({ error: 'The email service could not send the enquiry. Please try again.' });
    }
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Unable to send the enquiry right now.' });
  }
};
