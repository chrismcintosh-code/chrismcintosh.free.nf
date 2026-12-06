// page-head.js: one component that manages everything in <head>.
//
// <page-head title="My Site"
//            styles="/css/base.css, /css/theme.css"
//            scripts='["/js/app.js", { "src": "/js/x.js", "type": "module" }]'
//            meta='{ "viewport": "width=device-width, initial-scale=1", "og:title": "My Site" }'>
// </page-head>
//
// Properties: el.title, el.styles, el.scripts, el.meta (arrays/objects). Fires `head-ready` when
// everything it added has finished loading: detail = { failed: [urls] }.
import { BaseElement } from './BaseElement.js';

const parseList = (v) => {
  const s = (v ?? '').trim();
  if (!s) return [];
  if (s[0] === '[') {
    try { return JSON.parse(s); } catch { console.warn('<page-head>: invalid JSON list'); return []; }
  }
  return s.split(/[\s,]+/).filter(Boolean);
};
const parseObject = (v) => {
  try { return JSON.parse(v) ?? {}; } catch { console.warn('<page-head>: invalid JSON object'); return {}; }
};
const findInHead = (tag, attr, value) =>
  [...document.head.querySelectorAll(tag)].find((n) => n.getAttribute(attr) === value);

export class PageHead extends BaseElement {
  static get observedAttributes() { return ['title', 'styles', 'scripts', 'meta', 'baseDir']; }

  constructor() {
    super();
    this.state = { title: null, styles: [], scripts: [], meta: {}, baseDir: this.getAttribute('baseDir') };
    this._styleNodes = new Map();
    this._metaNodes = new Map();
  }

  // el.title is the native property; it reads and writes the title attribute.
  get styles() { return this.state.styles; }
  set styles(list) { this.setState({ styles: list }); }
  get scripts() { return this.state.scripts; }
  set scripts(list) { this.setState({ scripts: list }); }
  get meta() { return this.state.meta; }
  set meta(obj) { this.setState({ meta: obj }); }

  onMount() { this.addStyles(':host { display: none; }'); }

  onUnmount() {   // take back what we added (scripts can't be unloaded, so they stay)
    for (const node of this._styleNodes.values()) node.remove();
    for (const node of this._metaNodes.values()) node.remove();
    this._styleNodes.clear();
    this._metaNodes.clear();
  }

  onAttributeChange(name, oldValue, newValue) {   // base class refreshes right after
    if (name === 'title') this.state.title = newValue;
    else if (name === 'meta') this.state.meta = parseObject(newValue);
    else if (name === 'baseDir') this.state.baseDir = newValue;
    else this.state[name] = parseList(newValue);
  }

  onRefresh() { this.sync(); }

  sync() {
    const { title, styles, scripts, meta } = this.state;
    const pending = [];
    if (title != null) document.title = title;
    this.syncStyles(styles, pending);
    this.syncScripts(scripts, pending);
    this.syncMeta(meta);
    if (pending.length) {
      Promise.all(pending).then((results) => {
        this.emit('head-ready', { failed: results.filter((r) => !r.ok).map((r) => r.url) });
      });
    }
  }

  syncStyles(list, pending) {
    const wanted = new Map(list.map((s) => {
      const originalSpec = typeof s === 'string' ? { href: s } : s;
      const spec = { ...originalSpec, href: this.resolveAssetUrl(originalSpec.href) };
      return [spec.href, spec];
    }));
    for (const [href, node] of this._styleNodes) {
      if (!wanted.has(href)) { node.remove(); this._styleNodes.delete(href); }
    }
    for (const [href, spec] of wanted) {
      if (this._styleNodes.has(href) || findInHead('link', 'href', href)) continue;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      this.applyAttrs(link, spec);
      this._styleNodes.set(href, link);
      pending.push(this.track(link, href));
      document.head.append(link);
    }
  }

  syncScripts(list, pending) {
    for (const s of list) {
      const originalSpec = typeof s === 'string' ? { src: s } : s;
      const spec = { ...originalSpec, src: this.resolveAssetUrl(originalSpec.src) };
      if (findInHead('script', 'src', spec.src)) continue;
      const script = document.createElement('script');
      script.async = !!spec.async;   // false keeps list order for injected scripts
      this.applyAttrs(script, spec);
      pending.push(this.track(script, spec.src));
      document.head.append(script);
    }
  }

  resolveAssetUrl(url) {
    if (typeof url !== 'string') return url;
    const baseDir = (this.state.baseDir ?? '').replace(/\/+$/, '');
    if (!baseDir || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(url)) return url;
    return `${baseDir}/${url.replace(/^\/+/, '')}`;
  }

  syncMeta(meta) {
    for (const [name, node] of this._metaNodes) {
      if (!(name in meta)) { node.remove(); this._metaNodes.delete(name); }
    }
    for (const [name, content] of Object.entries(meta)) {
      let node = this._metaNodes.get(name);
      if (!node) {
        node = document.createElement('meta');
        node.setAttribute(name.startsWith('og:') ? 'property' : 'name', name);
        this._metaNodes.set(name, node);
        document.head.append(node);
      }
      node.setAttribute('content', content);
    }
  }

  applyAttrs(node, spec) {
    for (const [k, v] of Object.entries(spec)) {
      if (v === false || v == null) continue;
      node.setAttribute(k, v === true ? '' : v);
    }
  }

  track(node, url) {
    return new Promise((resolve) => {
      node.addEventListener('load', () => resolve({ ok: true, url }));
      node.addEventListener('error', () => resolve({ ok: false, url }));
    });
  }
}

PageHead.define('page-head');
