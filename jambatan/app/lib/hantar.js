import { h, tapRipple } from './dom.js';

function singleLine(value) {
  return String(value ?? '').replace(/[\t ]*[\n\r\v\f\u0085\u2028\u2029]+[\t ]*/gu, ' ');
}

export function buildHantar({ aktiviti, masa, status, answers = [] }) {
  return [
    '#HANTAR v1',
    `AKTIVITI: ${singleLine(aktiviti)}`,
    `MASA: ${singleLine(masa)}`,
    `STATUS: ${singleLine(status)}`,
    ...answers.map(({ label, value }) => `${singleLine(label)}: ${singleLine(value)}`),
    '#TAMAT',
  ].join('\n');
}

export function renderHantarButton(rootEl, getPayload, ctx) {
  const button = h('button', {
    type: 'button',
    className: 'hantar-copy',
    style: {
      backgroundColor: '#000', color: '#EDEAE4', border: '1px solid #FF8A1F',
      borderRadius: '1em', minHeight: '44px', padding: '.5em 1em', font: 'inherit', cursor: 'pointer',
    },
  }, 'Salin #HANTAR');
  const feedback = h('span', {
    className: 'hantar-feedback',
    role: 'status',
    style: { display: 'inline-block', marginInlineStart: '.5em' },
  });
  rootEl.append(button, feedback);
  tapRipple(button);

  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true;
    feedback.textContent = '';
    try {
      const copied = await ctx.copyToClipboard(buildHantar(getPayload()));
      if (copied === false) throw new Error('Clipboard unavailable');
      feedback.textContent = 'Disalin ✓';
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        feedback.animate?.(
          [{ opacity: 0, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 200, easing: 'ease-out' },
        );
      }
    } catch {
      feedback.textContent = 'Gagal menyalin. Cuba lagi.';
    } finally {
      button.disabled = false;
    }
  });
  return button;
}
