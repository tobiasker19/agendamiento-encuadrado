/** Función común para llamar al backend: maneja JSON y errores en un solo lugar. */

/** Error de la API con el formato del backend: { error: { code, message, fields? } }. */
export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })

  if (response.status === 204) return undefined as T

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const error = body?.error
    throw new ApiError(
      response.status,
      error?.code ?? 'unknown_error',
      error?.message ?? 'Algo salió mal. Intenta de nuevo.',
      error?.fields,
    )
  }
  return body as T
}

/** Opciones para enviar JSON: `request(url, json('PUT', datos))`. */
export const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

/** Errores por campo que devolvió el backend (ej. { name: "Escribe el nombre" }), para mostrarlos junto a cada campo. */
export function fieldErrors(error: Error | null): Record<string, string> {
  return error instanceof ApiError ? error.fields : {}
}

/**
 * La hora elegida ya no está libre: otra persona la tomó un instante antes (`slot_taken`) o dejó de estar
 * disponible mientras se llenaban los datos (`slot_unavailable`). Hay que volver a elegir hora.
 */
export function isSlotLost(error: Error | null): boolean {
  return error instanceof ApiError && (error.code === 'slot_taken' || error.code === 'slot_unavailable')
}

/** Mensaje general de un formulario. Si hay errores por campo, cada uno se muestra junto a su campo. */
export function formErrorMessage(error: Error | null): string {
  if (!error) return ''
  return hasFields(error) ? 'Revisa los datos marcados.' : error.message
}

function hasFields(error: Error): boolean {
  return Object.keys(fieldErrors(error)).length > 0
}
