// Starts the service behind the contact form. Settings, all from the environment:
//   ENQUIRIES_DIR  the folder the enquiries are kept in   (/var/lib/enquiries)
//   FORM_PORT      the port on this machine only          (3000)
//   FORM_USER      the user to become when started by root
//   and the mail settings of mail.mjs
import { Enquiries } from './enquiries.mjs';
import { mailer } from './mail.mjs';
import { contactServer } from './server.mjs';

const log = (words) => console.log(`form: ${words}`);
const { ENQUIRIES_DIR = '/var/lib/enquiries', FORM_PORT = '3000', FORM_USER, FORM_FIRST_WAIT_MS } = process.env;

if (FORM_USER && process.getuid?.() === 0) {
  process.initgroups(FORM_USER, FORM_USER);
  process.setgid(FORM_USER);
  process.setuid(FORM_USER);
}

const enquiries = new Enquiries({
  dir: ENQUIRIES_DIR,
  send: mailer(),
  log,
  ...(FORM_FIRST_WAIT_MS ? { firstWait: Number(FORM_FIRST_WAIT_MS) } : {}),
});
// With a folder that can't be read the service still answers: an enquiry it can't keep, it sends at once.
await enquiries.start().catch((error) => log(`the folder ${ENQUIRIES_DIR} cannot be used (${error.code ?? error.name})`));

const server = contactServer({ enquiries, log });
server.listen(Number(FORM_PORT), '127.0.0.1', () => log(`ready on port ${server.address().port}, ${enquiries.sends ? 'sends by email' : 'keeps only'}`));

let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    server.close();
    server.closeIdleConnections();
    // What is not sent by then is on the disk and goes out after the next start.
    setTimeout(() => process.exit(0), 8000).unref();
    enquiries.stop().then(() => process.exit(0));
  });
}
