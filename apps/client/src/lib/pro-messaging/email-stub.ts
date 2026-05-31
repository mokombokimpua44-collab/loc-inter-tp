/**
 * Stub envoi e-mail (MVP) — brancher Resend / autre plus tard.
 */
export function stubProMessagingEmail(opts: {
  toPartyId: string;
  subject: string;
  text: string;
}): void {
  if (process.env.NODE_ENV === "development") {
    // eslint-disable-next-line no-console -- stub explicite
    console.info("[pro-messaging email stub]", {
      to: opts.toPartyId,
      subject: opts.subject,
      preview: opts.text.slice(0, 280),
    });
  }
}
