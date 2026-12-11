export interface StyleDef {
  fill?: string
  stroke?: string
  /** Stroke width in screen pixels — strokes do not scale with zoom. */
  width?: number
  /** SVG stroke-dasharray, in screen pixels. Rail lines want one. */
  dash?: string
  /** Furrow lines over the fill: colour, spacing in metres, and bearing. */
  stripe?: { colour: string; spacing: number; angle: number; width?: number }
}

export interface Theme {
  name: string
  background: string
  grain?: boolean
  labels: {
    colour: string
    halo: string
    family: string
    districtColour: string
    /** River and brook names. */
    waterColour?: string
    /** Forest and other area names. */
    areaColour?: string
  }
  styles: Record<string, StyleDef>
}
