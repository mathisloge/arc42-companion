# Sketch intake

How to take the architect's sketch or description as the input of a view. The architect's picture comes first, never an agent draft. Drawing rules are in [`d2-practice.md`](d2-practice.md), the D2 version in [`d2-target.md`](d2-target.md).

## Forms

Any form works, and none is required:

- an image: a photo of a whiteboard or paper, a Miro or Excalidraw export;
- diagram text: Mermaid, PlantUML, D2, Excalidraw JSON;
- a sketch-tool connector the user already has: read it, never write to it, and never depend on it;
- prose.

## The ask

Ask once, at intake, naming the forms:

> Do you have a sketch, a photo or a short description? Any of them works.

For prose, give a light prompt: the parts, one line on each part's job, and who talks to whom in which direction.

## Transcribe before reasoning

1. Transcribe the input into D2 first, following [`d2-practice.md`](d2-practice.md). The transcription is the record of what the architect drew; reason about the architecture only after it is confirmed.
2. Read it back with the run command's `d2 read-back <page> --id <diagram-id>`, never from your own reading of the picture. Show the counts and one relation per line:

   ```
   2 shapes, 2 edges, 0 containers
   Shop [shop] → Payment provider [payment-provider]: requests card payment (REST)
   Payment provider [payment-provider] → Shop [shop]: (no label)
   ```

3. An unlabelled box or arrow is a question, never an invented label: "The arrow from Payment provider to Shop has no label. What does it do?" Ask about arrow directions too: reading arrows from an image is unreliable, so every edge of a transcription from an image is confirmed.

## Several views in one sketch

Name the views you see ("a context view and the blocks inside the shop"), ask which scope comes first, and transcribe one scope at a time.

## Large sketches

Go region by region. After each region, show its read-back with its counts and let the architect confirm it before the next.

## Afterwards

Discard the sketch. Nothing of it is committed: the inline D2 and the written Entries are the record. Never commit an image.
