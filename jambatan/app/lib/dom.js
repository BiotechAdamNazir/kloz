/** Create an HTML element with attributes, event handlers, and text or node children. */
export function h(tag, props = {}, children = []) {
  const element = document.createElement(tag);
  const nodes = [children].flat(Infinity).filter(child => child != null && child !== false);
  element.append(...nodes);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value == null) continue;
    const name = key === 'className' ? 'class' : key;
    if (name.startsWith('on')) {
      if (typeof value === 'function') element.addEventListener(name.slice(2).toLowerCase(), value);
    } else if (name === 'style' && typeof value === 'object') {
      Object.assign(element.style, value);
    } else if (name === 'value' && 'value' in element) {
      element.value = value;
    } else if (typeof value === 'boolean' && !/^(aria|data)-/.test(name)) {
      element.toggleAttribute(name, value);
    } else {
      element.setAttribute(name, String(value));
    }
  }
  return element;
}

/** Attach an orange ripple to a button or link. Call the returned function to detach it. */
export function tapRipple(element) {
  const view = element.ownerDocument.defaultView;
  let ripple;
  let previousPosition;

  function show(event) {
    if (event.type === 'click' && event.detail !== 0) return; // Pointer taps start on pointerdown.
    if (event.button > 0 || event.isPrimary === false || element.disabled) return;
    if (!element.animate || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (view.getComputedStyle(element).position === 'static') {
      previousPosition = element.style.position;
      element.style.position = 'relative';
    }
    ripple?.remove();
    const keyboard = event.type === 'click';
    const x = keyboard ? rect.width / 2 : event.clientX - rect.left;
    const y = keyboard ? rect.height / 2 : event.clientY - rect.top;
    const center = `at ${x}px ${y}px`;
    const radius = Math.hypot(rect.width, rect.height);
    const layer = h('span', {
      'aria-hidden': true,
      style: {
        position: 'absolute', inset: '0', borderRadius: 'inherit',
        pointerEvents: 'none', backgroundColor: '#FF8A1F',
      },
    });
    element.append(layer);
    ripple = layer;
    const animation = layer.animate([
      { clipPath: `circle(0px ${center})`, opacity: 0.32 },
      { clipPath: `circle(${radius}px ${center})`, opacity: 0 },
    ], { duration: 350, easing: 'ease-out' });
    animation.onfinish = animation.oncancel = () => layer.remove();
  }

  element.addEventListener('pointerdown', show);
  element.addEventListener('click', show);
  return () => {
    element.removeEventListener('pointerdown', show);
    element.removeEventListener('click', show);
    ripple?.remove();
    if (previousPosition !== undefined && element.style.position === 'relative') {
      element.style.position = previousPosition;
    }
  };
}
