import { expect } from '@esm-bundle/chai';

const asModule = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
const classicBlocks = ['event-agenda', 'events-form'];
const c2Blocks = ['event-carousel', 'upcoming-sessions'];

const miloMock = asModule(`
  export const MILO_EVENTS = {};
  export const getMetadata = (name) => document.head.querySelector('meta[name="' + name + '"]')?.content;
  export const getLocale = () => ({ ietf: 'en-US' });
  export const setConfig = (config) => { window.miloConfig = config; };
  export const loadLana = () => { window.lana = { log: (...args) => window.logs.push(args) }; };
  export const loadArea = () => {
    window.calls.push('milo');
    window.miloConfig.decorateArea(document.createElement('main'));
  };
`);

function setMetadata(frame, name, content) {
  const doc = frame.contentDocument;
  let meta = doc.head.querySelector(`meta[name="${name}"]`);
  if (!meta) {
    meta = doc.createElement('meta');
    meta.name = name;
    doc.head.append(meta);
  }
  meta.content = content;
  return meta;
}

describe('event-libs page bootstrap', () => {
  let frame;

  async function bootstrap({ fail = false } = {}) {
    const eventMock = asModule(`
      window.calls.push('import');
      ${fail ? "throw new Error('test import failure');" : ''}
      export const EVENT_BLOCKS = ${JSON.stringify(classicBlocks)};
      export const EVENT_BLOCKS_C2 = ${JSON.stringify(c2Blocks)};
      export const setEventConfig = ({ cmsType }) => window.calls.push('configure:' + cmsType);
      export const decorateEvent = (area) => window.calls.push(area === document ? 'decorate:page' : 'decorate:area');
      export const eventsDelayedActions = () => window.calls.push('delayed');
    `);
    const importMap = JSON.stringify({ imports: { '/libs/utils/utils.js': miloMock, '/event-libs/v1/libs.js': eventMock } });

    frame = document.createElement('iframe');
    frame.hidden = true;
    frame.srcdoc = `<!doctype html>
      <script type="importmap">${importMap}</script>
      <script>
        window.calls = [];
        window.logs = [];
        window.ready = new Promise((resolve) => {
          window.PerformanceObserver = class { observe() { resolve(); } };
        });
        window.bootstrap = import('/scripts/scripts.js');
      </script>`;
    const loaded = new Promise((resolve) => {
      frame.addEventListener('load', resolve, { once: true });
    });
    document.body.append(frame);
    await loaded;
    const win = frame.contentWindow;
    const { loadPage } = await win.bootstrap;
    await win.ready;
    return { win, loadPage };
  }

  afterEach(() => frame?.remove());

  it('requires exact opt-in to register C2 event blocks without the event-page lifecycle', async () => {
    const { win, loadPage } = await bootstrap();
    expect(win.calls).to.deep.equal(['milo']);
    expect(win.miloConfig.externalLibs).to.be.undefined;

    setMetadata(frame, 'event-id', '');
    setMetadata(frame, 'foundation', 'c2');
    const flag = setMetadata(frame, 'with-event-libs', 'off');
    await loadPage();
    flag.content = 'TRUE';
    await loadPage();
    expect(win.calls.splice(0)).to.deep.equal(['milo', 'milo', 'milo']);
    expect(win.miloConfig.externalLibs).to.be.undefined;

    flag.content = 'true';
    await loadPage();
    expect(win.calls).to.deep.equal(['import', 'milo']);
    expect(win.miloConfig.externalLibs).to.deep.equal([{ base: '/event-libs/v1/c2', blocks: c2Blocks }]);
  });

  it('registers the classic event blocks on an opted-in page without C2 or an event ID', async () => {
    const { win, loadPage } = await bootstrap();
    setMetadata(frame, 'with-event-libs', 'true');
    win.calls.length = 0;
    await loadPage();

    expect(win.calls).to.deep.equal(['import', 'milo']);
    expect(win.miloConfig.externalLibs).to.deep.equal([{ base: '/event-libs/v1', blocks: classicBlocks }]);
  });

  [false, true].forEach((optIn) => {
    it(`keeps the existing event-ID lifecycle ${optIn ? 'with' : 'without'} opt-in`, async () => {
      const { win, loadPage } = await bootstrap();
      if (optIn) setMetadata(frame, 'with-event-libs', 'true');
      setMetadata(frame, 'event-id', 'existing-event');
      setMetadata(frame, 'foundation', 'c2');
      win.calls.length = 0;
      await loadPage();

      expect(win.calls).to.deep.equal(['import', 'configure:DA', 'decorate:page', 'milo', 'decorate:area', 'delayed']);
      expect(win.miloConfig.externalLibs).to.deep.equal([{ base: '/event-libs/v1', blocks: classicBlocks }]);
    });
  });

  it('logs a failed opt-in import and still runs Milo without event config', async () => {
    const { win, loadPage } = await bootstrap({ fail: true });
    setMetadata(frame, 'with-event-libs', 'true');
    setMetadata(frame, 'foundation', 'c2');
    win.calls.length = 0;
    await loadPage();

    expect(win.calls).to.deep.equal(['import', 'milo']);
    expect(win.miloConfig.externalLibs).to.be.undefined;
    expect(win.logs).to.deep.equal([
      ['Could not import event-libs. Error: test import failure', { tags: 'event-libs', severity: 'error' }],
    ]);
  });
});
