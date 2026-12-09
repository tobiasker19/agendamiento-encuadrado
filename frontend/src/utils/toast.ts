/**
 * Notificaciones flotantes ("guardado", "cita cancelada", errores). Es un store mínimo, sin contexto de React:
 * `notify()` se puede llamar desde cualquier lado, incluso desde los callbacks de una mutación.
 * El componente Toaster las muestra.
 */

export type ToastKind = 'success' | 'cancel' | 'error'

export type Toast = {
  id: number
  kind: ToastKind
  title: string
  text?: string
  /** "2026-12-15": al cancelar, se arranca la hoja de ese día del calendario. */
  date?: string
}

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()

function emit(next: Toast[]) {
  toasts = next
  listeners.forEach((listener) => listener())
}

export function notify(toast: Omit<Toast, 'id'>): void {
  emit([{ ...toast, id: nextId++ }, ...toasts])
}

/** Error de una acción: el mensaje del backend ya viene escrito para mostrarlo. */
export function notifyError(error: Error, title = 'No se pudo guardar'): void {
  notify({ kind: 'error', title, text: error.message })
}

export function dismiss(id: number): void {
  emit(toasts.filter((t) => t.id !== id))
}

/** Para useSyncExternalStore. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getToasts = () => toasts
