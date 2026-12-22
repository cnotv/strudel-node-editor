---
sidebar_position: 1
---

# How the AI generator works

The **Compose** tab asks a language model for Strudel code. There is no server of ours in the
path: the browser talks to [OpenRouter](https://openrouter.ai) directly with your own key. This
page follows one request through `packages/strudel-editor/src/editor/ai`. How to use the tab is in
[Composing with AI](../guides/strudel-editor.md#composing-with-ai).

## The pieces

| File                    | Does                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `config.ts`             | The prompts, the four actions, the error messages, the default models and the token budget |
| `strudelComposer.ts`    | Builds the request, reads the answer                                                       |
| `openRouter.ts`         | Posts to OpenRouter, turns every failure into a readable message                           |
| `openRouterModels.ts`   | The model list, and the reasoning effort each model needs                                  |
| `useAiSettings.ts`      | The key and the two models, kept in local storage                                          |
| `useStrudelComposer.ts` | The tab's state, and applying an answer                                                    |

## 1. The request

`buildStrudelComposerRequest` makes a chat completion with two messages.

**The system message** teaches the model how a song is written in this editor: set the tempo with
`setcpm(bpm/4)`, one `$:` block per layer, pattern strings in double quotes (a single-quoted string
is plain JavaScript and has no pattern methods), the chord plan written once as a `const`, sections
with `arrange`, gain at most 1, and a comment naming each layer's instrument. It ends with the
instrument presets the editor has, read from the Synth tab, so the model can play them by name.

The prompt grows by one block depending on the **Instruments** checkbox: either permission to
design up to four new instruments, or an instruction to design none.

**The user message** has three parts: the action's instruction, your request, and the code
currently in the editor. The four actions differ only in that instruction:

| Action    | Told to                                                                      | Returns code |
| --------- | ---------------------------------------------------------------------------- | ------------ |
| Compose   | Write a new piece, using the current code only as a hint of taste            | Yes          |
| Revise    | Rewrite the current code as asked, keeping what the request does not mention | Yes          |
| Review    | Comment on the code and suggest changes                                      | No           |
| Fix error | Repair the code that failed with the given error, keeping the music          | Yes          |

For **Fix error** the request is the error the editor reported, not what is typed in the field.

## 2. A strict JSON answer

The request asks for `response_format: json_schema` with `strict: true`, so the model must answer
with exactly this object:

```json
{
  "explanation": "a few sentences on what was written or found",
  "code": "the whole program",
  "instruments": [{ "name": "grit", "kind": "bass-guitar", "description": "a dirty pick bass" }]
}
```

`kind` is limited by the schema to the kinds the editor can build. That is why the model list
only offers models that support strict JSON answers.

## 3. The call

`askOpenRouter` posts to `https://openrouter.ai/api/v1/chat/completions` with your key in the
`Authorization` header. The key goes to OpenRouter and nowhere else. It adds:

- `max_tokens` of 3500 for thinking and answer together, small enough for a low credit balance;
- a `reasoning.effort` where the model needs one. A model that can switch thinking off gets
  `none`, one that cannot gets its smallest effort, and a short list of known models is set by hand.

A failure becomes a message the tab shows as it is: no key, a key OpenRouter refuses (401, 403), no
credit (402), rate limiting (429), the network, a response that is not JSON, or an answer cut off
by `max_tokens`. When OpenRouter explains a refusal, its own reason is appended.

## 4. Reading the answer

`parseStrudelComposerAnswer` checks the JSON before anything touches the editor.

- A **review** keeps only the explanation.
- Compose, Revise and Fix must return code. The code has any Markdown fence the model added
  stripped, and an empty result is an error rather than a blank editor.
- Designed instruments are kept only when their `kind` exists, and only the first four. A **fix**
  designs none, and when **Instruments** is off the list is emptied even if the model sent some.

## 5. Applying it

The answer waits in the tab until **Apply**, or is applied at once with **Auto apply**. The store
that holds it is global, so an answer that arrives while another tab is open still lands.

`applyAnswer` does things in this order so the code never plays a sound that does not exist yet:

1. Refresh the list of sound names Strudel knows.
2. For each designed instrument, create a preset of that kind. The **Sound model** (a cheaper one,
   Claude Haiku 5.5 by default) turns the description into the kind's five knobs. A name that is
   already a preset, built in or yours, is kept as it is; a name Strudel already uses is refused;
   if only the Sound model fails, the preset keeps its starting knobs.
3. Write the code into the editor. A playing pattern picks it up as it would after typing, and
   Ctrl+Z brings the old code back.

## Settings and privacy

The **AI** section of the Settings tab holds the key, the **Compose model** (Claude Sonnet 5.5 by
default) and the **Sound model**. All three live in this browser's local storage under
`strudel-instruments-openrouter-key`, `strudel-ai-compose-model` and
`strudel-instruments-openrouter-model`. Your code and request are sent to OpenRouter and the model you
chose with each press, and nothing is sent until you press a button.

## Testing it

`strudelComposer.test.ts`, `openRouter.test.ts` and `useStrudelComposer.test.ts` pass a fake
`fetch` into `askOpenRouter`, so the request body, every error and the apply order are checked
without a key or network.
