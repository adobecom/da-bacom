import { LIBS } from '../../scripts/scripts.js';

const { createTag, loadScript, getConfig } = await import(`${LIBS}/utils/utils.js`);

export const SEMRUSH_WIDGETS = {
  'website-traffic-checker': {
    id: 'semrush-website-traffic-checker',
    src: 'https://static.semrush.com/free-tools-widgets/website-traffic-checker.js',
  },
};

export const AUTHORING_ERROR_TEXT = 'Failed loading semrush block: Could not find tool based on authored class';

const markFailed = (el) => {
  el.dataset.failed = 'true';
};

export function getWidgetConfig(el, widgets = SEMRUSH_WIDGETS) {
  const key = Object.keys(widgets).find((name) => el.classList.contains(name));
  return widgets[key] || null;
}

export default async function init(el) {
  const widget = getWidgetConfig(el);
  if (!widget?.id || !widget?.src) {
    window.lana?.log(`Semrush block: unable to resolve widget config for "${el.className}"`, {
      severity: 'warning',
      tags: 'semrush',
    });
    markFailed(el);
    const message = getConfig().env?.name === 'prod' ? '' : AUTHORING_ERROR_TEXT;
    el.replaceChildren(createTag('div', { class: 'semrush-widget' }, message));
    return;
  }

  try {
    el.replaceChildren(createTag('div', { id: widget.id, class: 'semrush-widget' }));
    await loadScript(widget.src);
  } catch (err) {
    markFailed(el);
    window.lana?.log(
      `Semrush block: failed to load "${widget.id}" from ${widget.src}: ${err?.message || err}`,
      { severity: 'error', tags: 'semrush' },
    );
  }
}
