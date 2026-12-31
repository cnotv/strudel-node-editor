import { describe, expect, it } from 'vitest'
import {
  inlineStrudelFlowPatternVariables,
  readStrudelFlowVariables,
  splitStrudelFlowArrangeSection
} from './patternVariables'

describe('inlineStrudelFlowPatternVariables', () => {
  it.each([
    ['a string constant', ['const riffs = "<c3 e3>"'], 'note(riffs)', 'note("<c3 e3>")'],
    ['a constant naming another', ['const a = "c3"', 'const b = a'], 'note(b)', 'note("c3")'],
    [
      'an arrangement of chords and silence',
      ['const drone = arrange([2, silence], [1, "D5"], [1, "C5"])'],
      'chord(drone)',
      'chord("<~!2 D5 C5>")'
    ],
    [
      'an arrangement whose sections are sequences',
      ['const riff = arrange([2, "<c d>"], [1, "a b"])'],
      'note(riff)',
      'note("<c d [a b]>")'
    ],
    [
      'a section that continues where it stopped on the next pass',
      ['const riff = arrange([3, "<a b>"], [1, "c"])'],
      'note(riff)',
      'note("<a b a c b a b c>")'
    ],
    [
      'an arrangement nested in another',
      [
        'const verse = arrange([1, "a"], [1, "b"])',
        'const song = arrange([2, verse], [1, silence])'
      ],
      'note(song)',
      'note("<a b ~>")'
    ],
    [
      'a call to an arrow function the song defines',
      [
        'const head = (changes, end) => arrange([1, changes], [1, end])',
        'const bass = arrange([2, head("<a b>", "c")])'
      ],
      'note(bass)',
      'note("<a c b c>")'
    ],
    [
      'a call whose arguments are constants',
      [
        'const head = (changes, end) => arrange([1, changes], [1, end])',
        'const line = "<a b>"',
        'const turn = "c"',
        'const bass = arrange([2, head(line, turn)])'
      ],
      'note(bass)',
      'note("<a c b c>")'
    ],
    [
      'the root notes of a chord progression',
      ['const plan = "<Em F Em Bb>"', 'const roots = plan.rootNotes(2)'],
      'note(roots)',
      'note("<e2 f2 e2 bb2>")'
    ],
    [
      'root notes of chords inside a bar, in another octave',
      ['const roots = "<[Bb^7 G7] [Cm7 F#7] ~>".rootNotes(3)'],
      'note(roots)',
      'note("<[bb3 g3] [c3 f#3] ~>")'
    ],
    [
      'a variable chained into a call',
      ['const fifth = "0,7"'],
      'note("c").add(note(fifth))',
      'note("c").add(note("0,7"))'
    ]
  ])('inlines %s', (_name, setup, expression, expected) => {
    // Arrange
    const variables = readStrudelFlowVariables(setup)

    // Act
    const inlined = inlineStrudelFlowPatternVariables(expression, variables)

    // Assert
    expect(inlined).toBe(expected)
  })

  it.each([
    ['a value built by a function of the song', ['const lead = plan("<a>")'], 'note(lead)'],
    ['an item that lasts several cycles', ['const x = arrange([2, "<a@2>"])'], 'note(x)'],
    ['an alternation inside a step', ['const x = arrange([2, "[<a b> c]"])'], 'note(x)'],
    ['a chord called as a method', ['const changes = "<Am F>"'], 'n("0").chord(changes)'],
    [
      'a call with the wrong number of arguments',
      ['const head = (changes, end) => arrange([1, changes], [1, end])', 'const bass = head("a")'],
      'note(bass)'
    ],
    [
      'root notes of something that is not chord symbols',
      ['const roots = lead.rootNotes(2)'],
      'note(roots)'
    ],
    ['an undeclared name', [], 'note(riff)'],
    ['a constant that names itself', ['const a = a'], 'note(a)']
  ])('leaves %s as written', (_name, setup, expression) => {
    // Arrange
    const variables = readStrudelFlowVariables(setup)

    // Act
    const inlined = inlineStrudelFlowPatternVariables(expression, variables)

    // Assert
    expect(inlined).toBe(expression)
  })
})

describe('splitStrudelFlowArrangeSection', () => {
  const variables = readStrudelFlowVariables([
    'const kick = s("bd*4").gain(.9)',
    'const pad = chord(plan).s("pad")',
    'const intro = stack(kick, pad.lpf(300))',
    'const drop = stack(kick, stack(pad, kick).mask("<1!4 0!4>")).gain(.5)'
  ])

  it('splits a named stack into the parts it is made of, each with its own calls', () => {
    // Arrange / Act
    const parts = splitStrudelFlowArrangeSection('intro', variables)

    // Assert
    expect(parts).toEqual([
      { pattern: 's("bd*4").gain(.9)', calls: '', name: 'kick' },
      { pattern: 'chord(plan).s("pad")', calls: '.lpf(300)', name: 'pad' }
    ])
  })

  it('hands the calls chained after a stack to every part inside it', () => {
    // Arrange / Act
    const parts = splitStrudelFlowArrangeSection('drop', variables)

    // Assert
    expect(parts).toEqual([
      { pattern: 's("bd*4").gain(.9)', calls: '.gain(.5)', name: 'kick' },
      { pattern: 'chord(plan).s("pad")', calls: '.mask("<1!4 0!4>").gain(.5)', name: 'pad' },
      { pattern: 's("bd*4").gain(.9)', calls: '.mask("<1!4 0!4>").gain(.5)', name: 'kick' }
    ])
  })

  it('keeps a section that is not a name or a stack whole', () => {
    // Arrange / Act
    const parts = splitStrudelFlowArrangeSection('note("g a").lpf(800)', variables)

    // Assert
    expect(parts).toEqual([{ pattern: 'note("g a").lpf(800)', calls: '' }])
  })
})
