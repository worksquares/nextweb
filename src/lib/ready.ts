/**
 * "Is your case ready?": seven questions with two answers each. The page on how we work asks them and answers with CSS alone;
 * the contact form writes them into the message, if the visitor takes them along. They travel behind the # of the address,
 * as seven digits, so they never reach a server before the visitor presses Send.
 */
export const READY = [
  { id: 'often', ask: 'How often does the job come up?', say: ['Every day', 'Now and then'] },
  { id: 'comes', ask: 'What comes in?', say: ['Papers or emails that look different every time', 'Always the same file or form'] },
  { id: 'does', ask: 'What should come out?', say: ['An answer or a proposal', 'Something done in our programs'] },
  { id: 'stands', ask: 'Where does the knowledge stand that the job needs?', say: ['In documents, or in a program', 'In the heads of our people'] },
  { id: 'kept', ask: 'Did you keep past cases: what came in, and what your people made of it?', say: ['Yes, both', 'Hardly'] },
  { id: 'agree', ask: 'Would two of your people give the same answer?', say: ['Yes', 'Not always'] },
  { id: 'seen', ask: 'Would somebody see a mistake before it costs money?', say: ['Yes', 'No'] },
] as const;

export const CARRY = 'case=';
