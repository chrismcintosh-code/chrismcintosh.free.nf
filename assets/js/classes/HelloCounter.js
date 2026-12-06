import { BaseElement } from './BaseElement.js';

export class HelloCounter extends BaseElement {
  static get observedAttributes() { return ['label']; }

  constructor() {
    super();
    this.state = { count: 0 };
  }

  onMount() {
    // inline-block so transforms (scale, translate) apply to the host too
    this.addStyles(':host { display: inline-block; } button { padding: 0.5rem 1rem; font: inherit; cursor: pointer; }');
    this.on('click', '[data-inc]', () => this.setState((s) => ({ count: s.count + 1 })));
  }

  onLoad() {
    // once, after the first render. (onRefresh would replay it on every click.)
    this.play('bounce', { duration: 600 }, 'button');
  }

  render() {
    const label = this.getAttribute('label') || 'Clicks';
    const count = this.state.count;
    const mydiv = this.makeTag('div', {'id': 'mydiv'}, [], `<span>Count is ${count}</span>`);
    //return `${mydiv}`;
    return this.makeTag('button', { 'data-inc': true }, [], `${this.text(label)}: ${this.state.count} ${mydiv}`);
  }
}

HelloCounter.define('hello-counter');
