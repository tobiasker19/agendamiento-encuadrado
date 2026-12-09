import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getAgenda } from '../../api/agenda'
import { ApiError } from '../../api/client'

const agendaKey = (centerId: number) => ['agenda', centerId]

export function useAgenda(centerId: number) {
  return useQuery({ queryKey: agendaKey(centerId), queryFn: () => getAgenda(centerId) })
}

/** Vuelve a pedir la agenda y las horas libres después de agendar, reagendar o cancelar. */
export function useRefreshAgenda(centerId: number) {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: agendaKey(centerId) })
    queryClient.invalidateQueries({ queryKey: ['platform-availability', centerId] })
  }
}

/** La hora ya no está libre (otra persona la tomó): hay que volver a elegir hora. */
export function isSlotLost(error: Error | null): boolean {
  return error instanceof ApiError && (error.status === 409 || (error.status === 400 && Object.keys(error.fields).length === 0))
}
