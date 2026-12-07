import { expect } from '@esm-bundle/chai';

const asModule = (source) => `data:text/javascript,${encodeURIComponent(source)}`;
const classicBlocks = ['event-agenda', 'events-form'];
const c2Blocks = ['session-video-player', 'session-video-playlist', 'event-session-details'];
const classicLib = { base: '/event-libs/v1', blocks: classicBlocks };
const c2Lib = { base: '/event-libs/v1/c2', blocks: c2Blocks };
const c2Style = `${c2Lib.base}/styles/c2-global.css`;
const eventLifecycle = ['import', 'configure:DA', 'decorate:page', 'milo', 'decorate:area', 'delayed'];

const miloMock = asModule(`
  export const MILO_EVENTS = {};
  export const getMetadata = (name) => document.head.querySelector('meta[name="' + name + '"]')?.content;
  export const getLocale = () => ({ ietf: 'en-US' });
  export const setConfig = (config) => { window.miloConfig = config; };
  export const loadLana = () => { window.lana = { log: (...args) => window.logs.push(args) }; };
  export const loadStyle = (path) => window.styles.push(path);
  export const loadArea = () => {
    window.calls.push('milo');
    window.miloConfig.decorateArea(document.createElement('main'));
  };
`);

describe('event-libs page bootstrap', () => {
  let frame;

  async function bootstrap(metadata, { fail = false } = {}) {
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
    const tags = Object.entries(metadata).map(([name, value]) => `<meta name="${name}" content="${value}">`).join('');

    frame = document.createElement('iframe');
    frame.hidden = true;
    frame.srcdoc = `<!doctype html><head>${tags}
      <script type="importmap">${importMap}</script>
      <script>
        window.calls = [];
        window.logs = [];
        window.styles = [];
        window.ready = new Promise((resolve) => {
          window.PerformanceObserver = class { observe() { resolve(); } };
        });
        window.bootstrap = import('/scripts/scripts.js');
      </script></head><body></body>`;
    const loaded = new Promise((resolve) => {
      frame.addEventListener('load', resolve, { once: true });
    });
    document.body.append(frame);
    await loaded;
    const win = frame.contentWindow;
    await win.bootstrap;
    await win.ready;
    return win;
  }

  afterEach(() => frame?.remove());

  ['', 'true'].forEach((optIn) => {
    it(`uses C2 blocks and preserves the event-ID lifecycle ${optIn ? 'with' : 'without'} opt-in`, async () => {
      const win = await bootstrap({ 'event-id': 'existing-event', foundation: 'c2', 'with-event-libs': optIn });

      expect(win.miloConfig.externalLibs).to.deep.equal([c2Lib]);
      expect(win.styles).to.deep.equal([c2Style]);
      expect(win.calls).to.deep.equal(eventLifecycle);
    });
  });

  it('registers C2 blocks and styles without running the event-ID lifecycle on opt-in-only pages', async () => {
    const win = await bootstrap({ foundation: 'c2', 'with-event-libs': 'true' });

    expect(win.miloConfig.externalLibs).to.deep.equal([c2Lib]);
    expect(win.styles).to.deep.equal([c2Style]);
    expect(win.calls).to.deep.equal(['import', 'milo']);
  });

  it('preserves the classic registry and lifecycle on classic event pages', async () => {
    const win = await bootstrap({ 'event-id': 'existing-event' });

    expect(win.miloConfig.externalLibs).to.deep.equal([classicLib]);
    expect(win.styles).to.be.empty;
    expect(win.calls).to.deep.equal(eventLifecycle);
  });

  it('registers classic blocks on classic opt-in-only pages', async () => {
    const win = await bootstrap({ 'with-event-libs': 'true' });

    expect(win.miloConfig.externalLibs).to.deep.equal([classicLib]);
    expect(win.styles).to.be.empty;
    expect(win.calls).to.deep.equal(['import', 'milo']);
  });

  [{}, { 'with-event-libs': 'TRUE' }].forEach((metadata) => {
    it(`does not activate event-libs on a C2 page ${metadata['with-event-libs'] ? 'with a non-true flag' : 'without either signal'}`, async () => {
      const win = await bootstrap({ foundation: 'c2', ...metadata });

      expect(win.miloConfig.externalLibs).to.be.undefined;
      expect(win.styles).to.be.empty;
      expect(win.calls).to.deep.equal(['milo']);
    });
  });

  it('logs an import failure and still runs Milo without event config', async () => {
    const win = await bootstrap({ foundation: 'c2', 'with-event-libs': 'true' }, { fail: true });

    expect(win.miloConfig.externalLibs).to.be.undefined;
    expect(win.styles).to.be.empty;
    expect(win.calls).to.deep.equal(['import', 'milo']);
    expect(win.logs).to.deep.equal([
      ['Could not import event-libs. Error: test import failure', { tags: 'event-libs', severity: 'error' }],
    ]);
  });
});
