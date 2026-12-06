// animations.js: animation presets built on the Web Animations API (element.animate).
// A preset is a function (params) => keyframes. animate() applies one to an element.
const reduceMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const presets = {
  fadeIn:  () => [{ opacity: 0 }, { opacity: 1 }],
  fadeOut: () => [{ opacity: 1 }, { opacity: 0 }],
  slideIn: ({ distance = 24 } = {}) => [
    { opacity: 0, transform: `translateY(${distance}px)` },
    { opacity: 1, transform: 'translateY(0)' },
  ],
  expand: ({ from = 0.8 } = {}) => [
    { opacity: 0, transform: `scale(${from})` },
    { opacity: 1, transform: 'scale(1)' },
  ],
  bounce: ({ distance = 20 } = {}) => [
    { transform: 'translateY(0)' },
    { transform: `translateY(-${distance}px)`, offset: 0.4 },
    { transform: 'translateY(0)' },
  ],
};

/** Add your own: registerPreset('shake', ({ amount = 8 } = {}) => [...keyframes]) */
export function registerPreset(name, fn) {
  presets[name] = fn;
}

/**
 * animate(el, 'fadeIn', { duration: 400, easing: 'ease-out', delay: 0, ...presetParams })
 * Returns the Animation: await it with `.finished`, or call .cancel() / .reverse().
 * Honors prefers-reduced-motion by running instantly.
 */
export function animate(el, name, { duration = 300, easing = 'ease-out', delay = 0, ...params } = {}) {
  const make = presets[name];
  if (!make) throw new Error(`Unknown animation preset: ${name}`);
  const quiet = reduceMotion();
  return el.animate(make(params), {
    duration: quiet ? 0 : duration,
    delay: quiet ? 0 : delay,
    easing,
    fill: 'both',
  });
}
