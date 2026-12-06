import useBaseUrl from '@docusaurus/useBaseUrl'

interface Props {
  name: string
  label: string
}

/** A rendered clip of one example, with its Strudel source beside it so the pattern can be pasted into the editor. */
export default function AudioExample({ name, label }: Props) {
  const audioUrl = useBaseUrl(`/audio/composing/${name}.mp3`)
  const sourceUrl = useBaseUrl(`/audio/composing/${name}.strudel`)
  return (
    <figure style={{ margin: '1rem 0' }}>
      <figcaption>
        {label} (<a href={sourceUrl}>pattern source</a>)
      </figcaption>
      <audio controls preload="none" src={audioUrl} style={{ width: '100%' }} />
    </figure>
  )
}
