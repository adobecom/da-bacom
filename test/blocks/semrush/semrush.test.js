import { expect } from 'chai';
import sinon from 'sinon';
import { LIBS } from '../../../scripts/scripts.js';

const { getConfig } = await import(`${LIBS}/utils/utils.js`);
const {
  default: init,
  SEMRUSH_WIDGETS,
  AUTHORING_ERROR_TEXT,
} = await import('../../../blocks/semrush/semrush.js');

describe('Semrush Block', () => {
  const trafficChecker = SEMRUSH_WIDGETS['website-traffic-checker'];
  let loadedSrcs;
  let scriptEvent;
  let lanaLog;
  let ogLana;
  let ogEnv;

  beforeEach(() => {
    document.body.innerHTML = '';
    loadedSrcs = [];
    scriptEvent = 'load';
    lanaLog = sinon.stub();
    ogLana = window.lana;
    window.lana = { log: lanaLog };
    ogEnv = getConfig().env;

    sinon.stub(document.head, 'append').callsFake((node) => {
      if (node?.tagName === 'SCRIPT') {
        loadedSrcs.push(node.getAttribute('src'));
        setTimeout(() => node.dispatchEvent(new Event(scriptEvent)), 0);
        return;
      }
      document.head.append.wrappedMethod.call(document.head, node);
    });
  });

  afterEach(() => {
    delete SEMRUSH_WIDGETS['keyword-overview'];
    getConfig().env = ogEnv;
    window.lana = ogLana;
    sinon.restore();
  });

  it('loads the matching widget based on block class', async () => {
    document.body.innerHTML = '<div class="semrush website-traffic-checker"></div>';
    const el = document.querySelector('.semrush');

    await init(el);

    expect(el.querySelector('#semrush-website-traffic-checker.semrush-widget')).to.exist;
    expect(el.dataset.failed).to.be.undefined;
    expect(loadedSrcs).to.deep.equal([trafficChecker.src]);
    expect(lanaLog.called).to.be.false;
  });

  it('supports dynamically added widget sources by class', async () => {
    SEMRUSH_WIDGETS['keyword-overview'] = {
      id: 'semrush-keyword-overview',
      src: 'https://static.semrush.com/free-tools-widgets/keyword-overview.js',
    };
    document.body.innerHTML = '<div class="semrush keyword-overview"></div>';
    const el = document.querySelector('.semrush');

    await init(el);

    expect(el.querySelector('#semrush-keyword-overview.semrush-widget')).to.exist;
    expect(el.dataset.failed).to.be.undefined;
    expect(loadedSrcs).to.deep.equal([SEMRUSH_WIDGETS['keyword-overview'].src]);
    expect(lanaLog.called).to.be.false;
  });

  it('shows an error message in non-prod env when authored class is unknown', async () => {
    getConfig().env = { name: 'stage' };
    document.body.innerHTML = '<div class="semrush unknown-widget"></div>';
    const el = document.querySelector('.semrush');

    await init(el);

    expect(el.querySelector('.semrush-widget')?.textContent).to.equal(AUTHORING_ERROR_TEXT);
    expect(el.dataset.failed).to.equal('true');
    expect(loadedSrcs).to.deep.equal([]);
    expect(lanaLog.calledOnce).to.be.true;
    expect(lanaLog.firstCall.args[1]).to.deep.equal({ severity: 'warning', tags: 'semrush' });
  });

  it('renders an empty div silently in prod env when authored class is unknown', async () => {
    getConfig().env = { name: 'prod' };
    document.body.innerHTML = '<div class="semrush unknown-widget"></div>';
    const el = document.querySelector('.semrush');

    await init(el);

    const widget = el.querySelector('.semrush-widget');
    expect(widget).to.exist;
    expect(widget.textContent).to.equal('');
    expect(el.dataset.failed).to.equal('true');
    expect(loadedSrcs).to.deep.equal([]);
    expect(lanaLog.calledOnce).to.be.true;
    expect(lanaLog.firstCall.args[1]).to.deep.equal({ severity: 'warning', tags: 'semrush' });
  });

  it('catches script load failures and logs an error via lana', async () => {
    scriptEvent = 'error';
    document.body.innerHTML = '<div class="semrush website-traffic-checker"></div>';
    const el = document.querySelector('.semrush');

    await init(el);

    expect(loadedSrcs).to.deep.equal([trafficChecker.src]);
    expect(el.dataset.failed).to.equal('true');
    expect(lanaLog.calledOnce).to.be.true;
    expect(lanaLog.firstCall.args[0]).to.include('error loading script');
    expect(lanaLog.firstCall.args[1]).to.deep.equal({ severity: 'error', tags: 'semrush' });
  });
});
