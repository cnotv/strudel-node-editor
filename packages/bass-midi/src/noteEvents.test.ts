import { describe, expect, it } from 'vitest'
import { alignNotesToStart, createNotePairer, formatNoteLog, midiToNoteName } from './noteEvents'

describe('midiToNoteName', () => {
  it('names the open strings of a 4-string bass', () => {
    expect([28, 33, 38, 43].map(midiToNoteName)).toEqual(['E1', 'A1', 'D2', 'G2'])
  })

  it('uses sharps for accidentals', () => {
    expect(midiToNoteName(37)).toBe('C#2')
  })
})

describe('formatNoteLog', () => {
  it('prints time, note, velocity and duration on one line', () => {
    expect(formatNoteLog({ midi: 28, time: 12.3454, duration: 0.41, velocity: 0.72 })).toBe(
      '12.345s  E1 (28)  vel 0.72  dur 0.410s'
    )
  })

  it('names the note with the label given', () => {
    expect(formatNoteLog({ midi: 37, time: 1, duration: 0.5, velocity: 0.5 }, 'E9 · MIDI 37')).toBe(
      '1.000s  E9 · MIDI 37  vel 0.50  dur 0.500s'
    )
  })
})

describe('alignNotesToStart', () => {
  it('times a take from its first note', () => {
    const take = [
      { midi: 28, time: 12.5, duration: 0.4, velocity: 0.7 },
      { midi: 33, time: 13, duration: 0.3, velocity: 0.6 }
    ]
    expect(alignNotesToStart(take).map((note) => note.time)).toEqual([0, 0.5])
  })
})

describe('createNotePairer', () => {
  it('closes a note on with the matching note off', () => {
    const pairNote = createNotePairer()
    expect(pairNote({ kind: 'on', midi: 33, velocity: 0.5, time: 1, inharmonicity: 0 })).toEqual({
      noteOn: { midi: 33, velocity: 0.5, time: 1 }
    })
    expect(
      pairNote({ kind: 'off', midi: 33, velocity: 0, time: 1.25, inharmonicity: 4e-4 })
    ).toEqual({
      noteOff: { midi: 33, velocity: 0.5, time: 1, duration: 0.25, inharmonicity: 4e-4 }
    })
  })

  it('leaves the open note alone on an inharmonicity event', () => {
    const pairNote = createNotePairer()
    pairNote({ kind: 'on', midi: 40, velocity: 0.5, time: 1, inharmonicity: 0 })
    expect(
      pairNote({ kind: 'inharmonicity', midi: 40, velocity: 0, time: 1.2, inharmonicity: 1e-4 })
    ).toEqual({})
    expect(
      pairNote({ kind: 'off', midi: 40, velocity: 0, time: 2, inharmonicity: 1e-4 }).noteOff
        ?.duration
    ).toBe(1)
  })

  it('ignores a note off with no open note', () => {
    expect(
      createNotePairer()({ kind: 'off', midi: 40, velocity: 0, time: 2, inharmonicity: 0 })
    ).toEqual({})
  })
})
