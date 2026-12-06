// base-element.class.js: class-syntax BaseElement (ES module).
import { animate } from '../modules/animations.js';
const VOID_TAGS = new Set(['area','base','br','col','embed','hr','img','input','link','meta','source','track','wbr']);
const CAPTURE_TYPES = new Set(['focus', 'blur', 'mouseenter', 'mouseleave']);

export const escapeHTML = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class BaseElement extends HTMLElement {
  static define(tagName) {
    if (!customElements.get(tagName)) customElements.define(tagName, this);
    return this;
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.state = {};
    this._listeners = [];
    this._css = new Map();
    this._loaded = false;
    this._root = document.createElement('div');   // render() output lives here
    this._root.style.display = 'contents';
    this.shadowRoot.append(this._root);
  }

  // connect: onMount > render > onLoad (first time). Every render: onRefresh. Disconnect: onUnmount.
  connectedCallback() {
    this.onMount();
    this.refresh();
    if (!this._loaded) { this._loaded = true; this.onLoad(); }
  }
  disconnectedCallback() { this.onUnmount(); this.removeAllListeners(); }
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    this.onAttributeChange(name, oldValue, newValue);
    if (this.isConnected) this.refresh();
  }

  onMount() {} onLoad() {} onRefresh() {} onUnmount() {} onAttributeChange() {}
  render() { return ''; }
  refresh() { this._root.innerHTML = this.render(); this.onRefresh(); }
  setState(patch) {
    const next = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = { ...this.state, ...next };
    if (this.isConnected) this.refresh();
  }

  $(s) { return this._root.querySelector(s); }
  $$(s) { return [...this._root.querySelectorAll(s)]; }
  _resolve(t) { return typeof t === 'string' ? this.$(t) : t; }

  addStyles(css) {
    if (this._css.has(css)) return this._css.get(css);
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    this.shadowRoot.adoptedStyleSheets = [...this.shadowRoot.adoptedStyleSheets, sheet];
    this._css.set(css, sheet);
    return sheet;
  }
  loadStylesheet(href) {
    const existing = this.shadowRoot.querySelector(`link[href="${href}"]`);
    if (existing) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = () => resolve(link);
      link.onerror = () => reject(new Error('Failed to load stylesheet: ' + href));
      this.shadowRoot.insertBefore(link, this._root);
    });
  }
  addClass(c, t = this) { this._resolve(t)?.classList.add(...String(c).split(/\s+/).filter(Boolean)); }
  removeClass(c, t = this) { this._resolve(t)?.classList.remove(...String(c).split(/\s+/).filter(Boolean)); }
  toggleClass(c, force, t = this) { this._resolve(t)?.classList.toggle(c, force); }
  setVar(name, value, t = this) { this._resolve(t)?.style.setProperty(name.startsWith('--') ? name : '--' + name, value); }
  getVar(name, t = this) {
    const el = this._resolve(t);
    return el ? getComputedStyle(el).getPropertyValue(name.startsWith('--') ? name : '--' + name).trim() : '';
  }

  // play('fadeIn', { duration: 400 }, target = this): runs a preset from animations.js.
  // target: the host (default), an element, or a selector inside the render container.
  // Returns the Animation (await .finished) or null when the target isn't found.
  play(name, options = {}, target = this) {
    const el = this._resolve(target);
    return el ? animate(el, name, options) : null;
  }

  // makeTag('a', { href: '/x', disabled: true }, ['btn', cond && 'on'], 'Click')
  makeTag(tag, attribs = {}, classes = [], inner = '') {
    const classList = [...[].concat(attribs.class ?? []), ...[].concat(classes)]
      .flatMap((c) => String(c || '').split(/\s+/)).filter(Boolean);
    let attrs = '';
    for (const [k, v] of Object.entries(attribs)) {
      if (k === 'class' || v === false || v == null) continue;
      attrs += v === true ? ' ' + k : ` ${k}="${escapeHTML(v)}"`;
    }
    if (classList.length) attrs += ` class="${escapeHTML(classList.join(' '))}"`;
    if (VOID_TAGS.has(tag)) return `<${tag}${attrs}>`;
    return `<${tag}${attrs}>${[].concat(inner).flat(Infinity).join('')}</${tag}>`;
  }
  text(v) { return escapeHTML(v); }
  list(items, fn) { return items.map(fn).join(''); }

  // on('click', '[data-x]', fn) is delegated in the shadow root; on('keydown', document, fn) is direct.
  on(type, target, funcRef, options) {
    let node, handler;
    if (typeof target === 'string') {
      node = this.shadowRoot;
      handler = (e) => {
        const m = e.target.closest?.(target);
        if (m && this._root.contains(m)) funcRef.call(this, e, m);
      };
      options = options ?? (CAPTURE_TYPES.has(type) ? true : undefined);
    } else {
      node = target;
      handler = (e) => funcRef.call(this, e);
    }
    node.addEventListener(type, handler, options);
    const rec = { node, type, handler, options };
    this._listeners.push(rec);
    return () => {
      node.removeEventListener(type, handler, options);
      this._listeners = this._listeners.filter((r) => r !== rec);
    };
  }
  removeAllListeners() {
    for (const { node, type, handler, options } of this._listeners) node.removeEventListener(type, handler, options);
    this._listeners = [];
  }
  emit(name, detail = {}, { cancelable = false } = {}) {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }));
  }
}
