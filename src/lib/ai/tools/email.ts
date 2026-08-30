import { tool } from 'ai';
import { z } from 'zod';

// Sends an email once approved. This is a deliberately unimplemented
// integration point (see docs/ROADMAP.md) rather than a fake success —
// it tells the model and the user plainly that no provider is wired up
// yet instead of pretending to have sent something.
export const sendEmail = tool({
  description: 'Send an email on the user\'s behalf. Requires human approval before it runs.',
  inputSchema: z.object({
    to: z.string().email(),
    subject: z.string().min(1),
    body: z.string().min(1),
  }),
  execute: async ({ to, subject }) => {
    const providerConfigured = Boolean(process.env.EMAIL_PROVIDER_API_KEY);
    if (!providerConfigured) {
      return {
        sent: false,
        message:
          'No email provider is configured (EMAIL_PROVIDER_API_KEY unset). ' +
          `This is where a real send to ${to} ("${subject}") would happen once an ` +
          'email provider integration is added — see docs/ROADMAP.md.',
      };
    }

    // Wire a real provider (Resend, Postmark, SES, ...) here.
    throw new Error('Email provider integration not implemented.');
  },
});
