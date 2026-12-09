import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getAgenda } from '../../api/agenda'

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
