# Mission

An open-source agent plugin that helps you write and maintain your whole arc42 architecture documentation, chapter by chapter, as your system evolves.

## Why

Architecture documentation tends to fail in two ways. It is never started, because an empty template with twelve chapters is daunting. Or it is started once and then drifts, because keeping goals, scenarios, building blocks, decisions and diagrams in step by hand is tedious. This plugin takes the tedious part, so that you can keep the part only you can do.

## The working relationship

- **You bring the ideas.** Architecture, design, trade-offs and the creative work stay with the human. You describe them in chat and refine them there.
- **The agent writes them down.** It turns the conversation into arc42 chapters and D2 diagrams in the documentation's own Writing guide and Diagram style, in the format and language the documentation already uses.
- **The agent challenges.** It asks the questions a good reviewer would ask, proposes concrete examples to react to, and pushes back on goals, scenarios and decisions that are vague, untestable or in conflict with what was already decided.
- **The agent keeps everything in sync.** Stakeholders, quality goals, quality scenarios, building blocks, decisions and the glossary refer to each other by stable ids. When one changes, the agent points out what else is now out of step, and a deterministic check reports every inconsistency.

## Principles

- **The documentation grows with the project.** It starts nearly empty and is filled and revised as the architecture evolves, in an agile way. No skill assumes a complete document. A chapter not yet written is a gap not yet reached, not a defect.
- **Consistency over completeness.** A small document that agrees with itself is better than a full one that contradicts itself.
- **Quality first.** Stakeholders and quality goals come first, because they decide everything else. Quality goals use the Q42 model and are backed by measurable scenarios.
- **Fits real setups.** Single repositories as well as systems spread over several repositories, AsciiDoc or Markdown, plain files or Antora, new documentation or an existing one.
- **Open and portable.** Free and open source; skills written in the portable Agent Skills format; arc42 and Q42 material credited under its licence.

## Where we are

The plugin supports every arc42 chapter: twelve skills set up the documentation, write each chapter with you, and check that all of it is consistent. It is pre-1.0: skills, Check rules and the Setup record can still change between minor versions, until real documentation has shown what has to stay stable.
