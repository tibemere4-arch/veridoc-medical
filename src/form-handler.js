export default {
  async fetch(request, env, ctx) {
    // Only handle POST to /api/contact
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/api/contact') {
      return env.ASSETS.fetch(request); // Pass through to static assets
    }

    try {
      const formData = await request.formData();
      const data = Object.fromEntries(formData);

      // Validate required fields
      if (!data.name || !data.email || !data.area || !data.message) {
        return new Response('Missing required fields', { status: 400 });
      }

      // Build email content
      const emailBody = `
New Inquiry from Veridoc Site
------------------------------
Name: ${data.name}
Email: ${data.email}
Therapeutic Area: ${data.area}
Scope: ${data.message}
NDA Required: ${data.nda ? 'Yes' : 'No'}
Submitted: ${new Date().toISOString()}
      `.trim();

      // Send email via SendGrid (free 100/day)
      if (env.SENDGRID_API_KEY) {
        await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.SENDGRID_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: env.TO_EMAIL || 'projects@veridocmedical.com' }] }],
            from: { email: 'noreply@veridocmedical.com', name: 'Veridoc Website' },
            subject: 'New Medical Writing Inquiry',
            content: [{ type: 'text/plain', value: emailBody }],
          }),
        });
      }

      // Log for debugging (redacted PII)
      console.log('Form submission received', {
        name: data.name ? '[REDACTED]' : 'missing',
        email: data.email ? '[REDACTED]' : 'missing',
        area: data.area,
        hasMessage: !!data.message,
        nda: !!data.nda,
        timestamp: new Date().toISOString()
      });

      // Redirect to thanks page
      return Response.redirect('https://veridocmedical.com/thanks', 302);
    } catch (err) {
      console.error('Form handler error:', err);
      return new Response('Server error', { status: 500 });
    }
  },
};