/**
 * "Is the job ready for AI?": seven questions. The page on how we work asks them and answers with CSS alone, the moment the answer
 * is certain. The contact form writes them into the message, if the visitor takes them along: they travel behind the # of the
 * address, one digit a question (0: not answered), so no server sees them before the visitor presses Send.
 */
export const READY = [
  { id: 'often', ask: 'How often does the job come up?', say: ['Every day', 'Every week', 'A few times a month or less'] },
  { id: 'rule', ask: 'Does a fixed rule always give the right answer?', say: ['Yes, always', 'Often, with exceptions', 'No, it takes judgement'] },
  { id: 'comes', ask: 'How does the work arrive?', say: ['In the fields of a program', 'As emails, letters or scans', 'By phone'] },
  { id: 'stranger', ask: 'Would a careful stranger get it right, with your documents on the desk?', say: ['Yes', 'No, they would need months with us first'] },
  { id: 'cases', ask: 'Do you have old examples together with the right result?', say: ['Hundreds or more', 'Some dozens', 'No, or nobody knows where'] },
  { id: 'end', ask: 'What has to happen at the end?', say: ['Somebody gets an answer, or a sorted document', 'Something is done in our programs: entered, sent, booked'] },
  { id: 'cost', ask: 'What does a mistake cost?', say: ['It is noticed and put right the same day', 'It costs money, or a customer', 'It could harm a person'] },
];

export const CARRY = 'case=';
/** The answers as the message says them. */
export const inWords = (digits: string) => READY.flatMap((q, i) => (q.say[+digits[i] - 1] ? [`${q.ask} ${q.say[+digits[i] - 1]}.`] : []));
