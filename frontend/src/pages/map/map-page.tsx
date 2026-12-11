import { Map } from 'lucide-react'
import { PlaceholderPage } from '../placeholder-page'

export function MapPage() {
  return (
    <PlaceholderPage
      title="Mapa de incidencias"
      phase="Fase 5"
      icon={Map}
      description="Pantalla geográfica con Leaflet y OpenStreetMap: marcadores por prioridad, colores por estado, agrupación, filtros y ventanas emergentes con el detalle de cada incidencia."
    />
  )
}
