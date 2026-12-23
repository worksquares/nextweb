// The visitor's own sum: pieces a month x minutes each = hours; hours x the cost of an hour = money. It never leaves the page.
const show = (n, digits = 0) => n.toLocaleString(undefined, { maximumFractionDigits: digits });
/** "1,200", "1.200" and "1 200" are twelve hundred, "7,5" and "7.5" are seven and a half. */
export function read(words) {
  let s = words.replace(/[^\d.,]/g, '');
  const last = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (last >= 0) { const end = s.slice(last + 1), front = s.slice(0, last).replace(/[.,]/g, ''); s = end.length === 3 && front !== '' && front !== '0' ? front + end : `${front || 0}.${end}`; }
  return s === '' ? NaN : Number(s);
}
for (const box of document.querySelectorAll('[data-cost]')) {
  const [many, minutes, hour] = box.querySelectorAll('input'), out = box.querySelector('[data-out]'), words = out.textContent;
  const sum = () => {
    const [n, m, h] = [many, minutes, hour].map((i) => read(i.value)), hours = n * m / 60;
    if (!(hours > 0)) { out.textContent = words; return; }
    const time = document.createElement('b'), rest = [`${show(hours, hours < 20 ? 1 : 0)} hours a month`];
    if (h > 0) rest.push(`${show(hours * h)} a month`);
    time.textContent = rest.at(-1); out.replaceChildren(time, h > 0 ? `${rest[0]}, and ${show(hours * h * 12)} a year.` : 'Now add what an hour costs you.');
  };
  box.addEventListener('input', sum);
}
