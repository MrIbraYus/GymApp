import { useMemo } from 'react'
import { useCatalogue } from './exercises'
import { mergeRoutines } from './planner'
import { usePlans } from '../store/plans'

/** Built-in routines from the catalogue plus the user's own. */
export function useRoutines() {
  const cat = useCatalogue(); const custom = usePlans((s) => s.custom)
  const routines = useMemo(() => mergeRoutines(cat.routines, custom), [cat.routines, custom])
  return { ...cat, routines, custom }
}
