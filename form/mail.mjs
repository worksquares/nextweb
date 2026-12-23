// Turns an enquiry into an email and gives it to the mail server named in the environment:
//   SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS   where to, and as whom
//   SMTP_TLS_NAME                                      the name in the server's certificate, when it isn't SMTP_HOST
//   MAIL_FROM, MAIL_TO                                 from whom, to whom
import nodemailer from 'nodemailer';

const text = (enquiry) => [
  'An enquiry from digisquares.com',
  '',
  `Name:     ${enquiry.name}`,
  `Email:    ${enquiry.email}`,
  `Company:  ${enquiry.company}`,
  `About:    ${enquiry.about}`,
  ...(enquiry.programs ? [`Programs: ${enquiry.programs}`] : []),
  '',
  enquiry.message,
  '',
  '--',
  `Received ${enquiry.at.slice(0, 16).replace('T', ' ')} UTC, number ${enquiry.id}`,
  'An answer to this email goes to the person who wrote.',
].join('\n');

/** The function that sends one enquiry, or null when there are no mail settings. */
export function mailer(env = process.env) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_TLS_NAME, MAIL_FROM, MAIL_TO } = env;
  if (!SMTP_HOST || !MAIL_TO) return null;
  const port = Number(SMTP_PORT || 587);
  const from = MAIL_FROM || SMTP_USER || MAIL_TO;
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    tls: SMTP_TLS_NAME ? { servername: SMTP_TLS_NAME } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  return async (enquiry) => {
    await transport.sendMail({
      from,
      to: MAIL_TO,
      replyTo: { name: enquiry.name, address: enquiry.email },
      subject: `Enquiry: ${enquiry.about}, ${enquiry.company}`,
      text: text(enquiry),
      date: new Date(enquiry.at),
      // The same number every time, so that a second copy of an email can be recognised.
      messageId: `<${enquiry.id}@digisquares.com>`,
    });
  };
}
