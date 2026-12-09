import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSettings } from '../../api/settings'

const settingsKey = (centerId: number) => ['settings', centerId]

/** La configuración del centro. Se pide una vez y la comparten todas las secciones. */
export function useSettings(centerId: number) {
  return useQuery({ queryKey: settingsKey(centerId), queryFn: () => getSettings(centerId) })
}

/** Guarda algo de la configuración y, si sale bien, la vuelve a pedir para mostrar lo que quedó en el servidor. */
export function useSaveSettings<T>(centerId: number, save: (input: T) => Promise<unknown>, alsoRefresh: string[][] = []) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: () => {
      for (const key of [settingsKey(centerId), ...alsoRefresh]) queryClient.invalidateQueries({ queryKey: key })
    },
  })
}
