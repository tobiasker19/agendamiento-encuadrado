/**
 * Efectos de las notificaciones: confeti, hoja de calendario que cae y temblor de gelatina.
 * Usan la Web Animations API. Si el sistema pide reducir movimiento, no se anima nada.
 */

const COLORS = ['var(--color-primary)', 'var(--color-brand)', '#2a9d8f', '#e9b949', '#c77dff', '#5b8def']

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const random = (min: number, max: number) => min + Math.random() * (max - min)

/** Un elemento flotante sobre la página, en (x, y), que se borra al terminar su animación. */
function floating(x: number, y: number, style: Partial<CSSStyleDeclaration>): HTMLElement {
  const element = document.createElement('div')
  Object.assign(element.style, { position: 'fixed', left: `${x}px`, top: `${y}px`, pointerEvents: 'none', zIndex: '1000', ...style })
  element.setAttribute('aria-hidden', 'true')
  document.body.append(element)
  return element
}

function center(element: HTMLElement): [number, number] {
  const rect = element.getBoundingClientRect()
  return [rect.left + rect.width / 2, rect.top + rect.height / 2]
}

/** Confeti que sale disparado hacia arriba desde el elemento y cae con gravedad. */
export function confetti(origin: HTMLElement, count = 34): void {
  if (prefersReducedMotion()) return
  const [x, y] = center(origin)
  for (let i = 0; i < count; i++) {
    const angle = random(0, Math.PI * 2)
    const distance = random(60, 150)
    const dx = Math.cos(angle) * distance
    const dy = Math.sin(angle) * distance - 70
    const size = random(5, 10)
    const piece = floating(x, y, {
      width: `${size}px`,
      height: `${i % 3 === 1 ? size : size / 2}px`,
      borderRadius: i % 3 === 1 ? '50%' : '2px',
      background: COLORS[i % COLORS.length],
    })
    piece
      .animate(
        [
          { transform: 'translate(-50%, -50%) rotate(0)', opacity: 1 },
          { transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) rotate(${random(-200, 200)}deg)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${dx}px, ${dy + 80}px) rotate(${random(-400, 400)}deg)`, opacity: 0 },
        ],
        { duration: random(800, 1300), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' },
      )
      .finished.then(() => piece.remove())
  }
}

/** La hoja del día se arranca del calendario y cae balanceándose, como una hoja de árbol. */
export function fallingSheet(origin: HTMLElement, weekday: string, day: string): void {
  if (prefersReducedMotion()) return
  const [x, y] = center(origin)
  const sheet = floating(x - 30, y - 34, {
    width: '60px',
    height: '68px',
    display: 'grid',
    gridTemplateRows: '20px 1fr',
    overflow: 'hidden',
    borderRadius: '8px',
    background: 'var(--color-surface)',
    boxShadow: '0 6px 16px rgb(15 23 42 / 0.18)',
    textAlign: 'center',
    fontWeight: '800',
  })
  sheet.innerHTML = `<span style="background:var(--color-brand);color:#fff;font-size:.65rem;line-height:20px;letter-spacing:.08em">${weekday.toUpperCase()}</span><span style="align-self:center;font-size:1.5rem;color:var(--color-text)">${day}</span>`

  const fall: Keyframe[] = [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.08) rotate(-4deg)', opacity: 1, offset: 0.15 }, { transform: 'rotate(3deg)', offset: 0.25 }, { transform: 'rotate(-14deg) translateY(4px)', offset: 0.33 }]
  for (let i = 1; i <= 8; i++) {
    const sway = Math.sin(i * 1.3)
    fall.push({ transform: `translate(${sway * 40}px, ${i * 45}px) rotate(${-14 + sway * 35}deg)`, opacity: 1 - i / 8, offset: 0.33 + (i / 8) * 0.67 })
  }
  sheet.animate(fall, { duration: 2200, easing: 'ease-in', fill: 'forwards' }).finished.then(() => sheet.remove())
}

/** Cómo entra cada tipo de notificación: rebote, balanceo suave o temblor de gelatina. */
export const ENTER: Record<'success' | 'cancel' | 'error', Keyframe[]> = {
  success: [
    { transform: 'translateY(-40px) scale(.85)', opacity: 0 },
    { transform: 'translateY(6px) scale(1.02)', opacity: 1, offset: 0.6 },
    { transform: 'none' },
  ],
  cancel: [
    { transform: 'translateY(-12px)', opacity: 0 },
    { transform: 'rotate(1.5deg)', opacity: 1, offset: 0.5 },
    { transform: 'rotate(-1deg)', offset: 0.75 },
    { transform: 'none' },
  ],
  error: [
    { transform: 'scale(.9)', opacity: 0 },
    { transform: 'scale(1.04, .96)', opacity: 1, offset: 0.25 },
    { transform: 'translateX(-10px) skewX(6deg)', offset: 0.4 },
    { transform: 'translateX(8px) skewX(-5deg)', offset: 0.55 },
    { transform: 'translateX(-5px) skewX(3deg)', offset: 0.7 },
    { transform: 'translateX(3px)', offset: 0.85 },
    { transform: 'none' },
  ],
}
