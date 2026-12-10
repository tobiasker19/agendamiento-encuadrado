import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSettings } from '../../api/settings'
import { notify, notifyError } from '../../utils/toast'

const settingsKey = (centerId: number) => ['settings', centerId]

/** La configuración del centro. Se pide una vez y la comparten todas las secciones. */
export function useSettings(centerId: number) {
  return useQuery({ queryKey: settingsKey(centerId), queryFn: () => getSettings(centerId) })
}

type SaveOptions = {
  /** Otras consultas que cambian con lo guardado (ej. la sesión, si cambió el nombre del centro). */
  refresh?: string[][]
  /** Título de la notificación al guardar. */
  success?: string
}

/** Guarda algo de la configuración, la vuelve a pedir y avisa con una notificación si se guardó o falló. */
export function useSaveSettings<T>(
  centerId: number,
  save: (input: T) => Promise<unknown>,
  { refresh = [], success = 'Cambios guardados' }: SaveOptions = {},
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: () => {
      for (const key of [settingsKey(centerId), ...refresh]) queryClient.invalidateQueries({ queryKey: key })
      notify({ kind: 'success', title: success })
    },
    onError: (error) => notifyError(error),
  })
}
