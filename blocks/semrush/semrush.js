import { LIBS } from '../../scripts/scripts.js';

export default async function init(el) {
  const { createTag, loadScript } = await import(`${LIBS}/utils/utils.js`);
  el.replaceChildren(createTag('div', { id: 'semrush-website-traffic-checker', class: 'semrush-widget' }));
  await loadScript('https://static.semrush.com/free-tools-widgets/website-traffic-checker.js');
}
