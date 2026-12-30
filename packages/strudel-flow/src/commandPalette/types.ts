export type PaletteCommand = {
  id: string
  title: string
  /** A short second line, such as the kind of node. */
  detail?: string
  /** The heading the command is listed under, such as Nodes or Panels. */
  group: string
  /** Extra words that find the command without being shown. */
  keywords?: string[]
  run: () => void
}

export type PaletteCommandSource = () => PaletteCommand[]
