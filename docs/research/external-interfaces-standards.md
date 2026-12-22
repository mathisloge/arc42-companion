# External interfaces across the context view and level 1: what the standards and authors say

Ticket: [#80](https://github.com/mathisloge/arc42-companion/issues/80). Background for the port and interface rules in [ADR 0023](../adr/0023-shared-elements-have-one-home.md); where they differ, the ADR holds.

Research date 2026-12-22. All quotes were read in the source unless marked. Page numbers are PDF pages when written "PDF p.".
Strength: **N** normative spec text; **A** author's or method owner's own text; **F** figure in such a source (read by eye); **S** secondary; **M** from memory, unverified.

## Bottom line

1. No source found defines a port per direction as a general rule. A port is a named interaction point, grouped by purpose or contract, and most notations let it carry both directions. Direction is an attribute of what is inside the port, or of the arrow.
2. "Direction" has two meanings and sources differ on which one to draw: who asks (UML, SoaML, Cockburn) or where data goes (structured analysis, SysML flow properties, arc42 tip 3-11 for the context only).
3. Every method read that states a cross-level rule asks for the same external interfaces or flows on both levels. They disagree on redrawing the partner. C4 always redraws; Yourdon's DFDs never do in the figures read; arc42 publishes both forms.
4. People are treated as external parties like systems. Where a source gives a person's interface a name, it is the kind of interface or its purpose/data (`gui`, `UIs`, `For admin`), rarely the person. Cockburn's 2005 examples are the exception.

## Q1 Granularity and direction

### Position A: one port = one purpose or contract, both directions allowed
- **UML 2.5.1.** Several ports exist "enabling different communications to be distinguished". One port has provided and required interfaces together. Figure 11.13: port `OnlineServices` provides `OrderEntry` and `Tracking`, requires `Payment`. UML gives no rule for when to split. Provided/required is about who makes the *request*, not where data flows.
- **SoaML 1.0.1 (OMG).** The most direct text on callbacks: a ServiceInterface "allows for bi-directional services, those where there are 'callbacks' from the provider to the consumer as part of a conversation between the parties", and it "is the type of a 'Service' port". So call plus callback = one port. The one-way "simple interface" is for a provider that "doesn't callback the consumer"; it still "may provide results to the caller", so request/reply is one-way in initiation.
- **OASIS SCA Assembly 1.1 (committee draft 03 read, not the final text).** "If a callback interface is specified, SCA refers to the interface as a whole as a bidirectional interface." Reason: peer relationships need "a two-way dependency at the service level".
- **SEI, TN-015.** "Interfaces are two way" (provides and requires). Split criterion: each interface "has a related logical purpose, or represents a role that the element could fill and that serves a different class of elements"; also different access rights and versions. "An element can interact with more than one actor through the same interface", so not per partner.
- **Cockburn 2005.** "A port identifies a purposeful conversation." Multiple adapters (technologies) per port. "What exactly a port is and isn't is largely a matter of taste"; he favours two to four. In the 2020 interview he calls "port per technology" a main error.

### Position B: ports separated by role or direction
- **Cockburn, second half.** Primary/driving versus secondary/driven ports; "The distinction between primary and secondary lies in who triggers or is in charge of the conversation." His co-author Garrido de Paz sorts *actors* by who triggers, "in an application-actor interaction". Inference (mine): a partner that both calls in and is called out to would touch one driving and one driven port. Neither text states the webhook case. This is the best support for splitting, and it splits by initiator, not by data flow.
- **AUTOSAR Classic R23-11.** Ports were provide or require. The combined `PRPortPrototype` "combines the ability to provide and require services or data in one entity". It was added because two ports for the same data item was "the problem of having to define multiple PortPrototypes as outlets for same piece of data item". So the default is split by role, and the split was found too rigid for same-data read/write.
- **arc42 Traffic Pursuit Unit example (figure).** Level-1 boundary ports are named after data (`GPS signal`, `video frames`, `camera control`, `pursuit files`), each with a one-way arrow. The camera has one port in and one port out. The user has separate ports for commands and for output. Per data flow, hence per direction in effect; the text gives no rule.
- **OpenAPI 3.1.** One API description, but separate `paths`, `callbacks`, `webhooks`. Webhooks are "requests initiated other than by an API call". Splits by initiator *inside* one contract document.

### Position C: per communication partner
- **Yourdon, Appendix F figure F.4 (read by eye).** One double-headed "xxx-dialogue" flow per terminator (`customer-dialogue`, `credit-dialogue`), packaging many flows. A footnote in ch. 9 allows consolidating "several different dataflows between a terminator and the single system bubble" into one. This is a flow, not a port.
- **arc42 tip 3-8** uses ports for "categories (or clusters)" of neighbours. The figure's ports are named after a business topic (`Payment`, `Rating`, `Accounting`, `UIs`), not a system.
- **DoD-style interface documents (PPI's IDD data item).** Each interface has a "project-unique identifier" and names its "interfacing entities (systems, configuration items, users, etc.)"; the description covers "one or both of the interfacing entities". One identified interface spans both sides; the text has no per-direction identifier. Whether a pair may have several interfaces is left open.

### Position D: per protocol
- **Starke, arc42 FAQ D-6.** "I (Gernot) often used ports to denote the transmission protocoll for a particular interface", with his own caveat: "This is _not_ what the original inventors of UML intented". Cockburn argues the opposite.

### In/out/inout in the systems languages
- **SysML 1.7.** Flow properties are in, out or inout; a port with mixed directions gets the `<>` symbol. One port may mix directions. Default flow direction is inout. The spec example has torque in and torque out as two flow properties on one block. Dedicated flow ports are deprecated.
- **SysML 2.0.** "A feature of a port may be directed, with one of the directions in, out, or inout". Direction belongs to the feature. A conjugated port is the same contract seen from the other end; that is not a second port.

### What "direction" means
| Source | Meaning |
|---|---|
| UML, SoaML | who makes the request (provided/required) |
| Cockburn, Garrido de Paz | who triggers the conversation |
| SysML 1.x/2 | where items flow (in/out), plus provided/required for services |
| Yourdon | data flow; default assumption that the sender initiates; a prompt is drawn only where essential |
| C4 | author's choice: "This is your choice"; label must match the arrow |
| arc42 tip 3-11 | data flow in the context, "by reversing the direction of the usual dependency"; marked as "controversial in some teams" |
| arc42 status example (figure) | arrows declared as "Dependency" in the legend, also in the context. Contradicts tip 3-11 |

### Request/reply and dialogue
- Yourdon: a dialogue flow is "a convenient packaging of two packets of data" on one flow. One or two arrows is "a matter of choice"; two flows are better "if one input could conceivably lead to several entirely different actions (and responses)". The one-flow form shows that input and output belong together and reduces clutter.
- C4: "Every line should represent a unidirectional relationship." That is about lines, not interfaces. C4 has no port concept in the pages read.

## Q2 Partners at level 1

### Redrawn
- **C4.** Container diagram, supporting elements: "People and software systems directly connected to the containers." Component diagram: the same plus sibling containers. No reason is stated on the page.
- **arc42 section 5 / tip 5-2 (figure).** Neighbour systems and the Administrator are repeated, greyed, outside the whitebox at level 1 and even level 2.
- **arc42 FAQ C-3-3.** "building-block level-1 already contains both internal structure of your system AND external systems".
- **arc42 FAQ C-5-10 (figure).** Same neighbour and same interface name `foo` at context, level 1 and level 2.
- **HtmlSC example (figure).** Author and build system redrawn; no ports.

### Ports only
- **arc42 tip 5-4 (figure), the tip about consistency.** Context: user and `Bla` outside, ports `gui` and `money`. Level 1: the same two ports, partners gone.
- **arc42 FAQ D-6 (figure), TPU and status.arc42.org examples (figures).** Partners in the context; only named ports at level 1.
- **Yourdon.** Figure 9.22(a) and 20.5: flows enter and leave Figure 0 with no terminator drawn. Rule in text: "the dataflows coming into and going out of a bubble at one level must correspond to the dataflows coming into and going out of an entire figure at the next lower level".
- **SEI TN-010, figure 8b.** Refinement "must show where data can enter and leave B". Whether neighbours are drawn is not regulated.

### Both
- **arc42 tip 3-6 (figure).** Level 1 has two ports *and* three redrawn people (Marketing, Controlling, Product owner), because the context's category "Reports"/"User" is split there. This figure also shows that names may be refined when the context used a declared category.

### Consistency rule
- arc42 tip 5-4: "Ensure that level-1 is always consistent (with respect to external interfaces)" to the context.
- Yourdon: balancing (above).
- SEI TN-010: decomposition "carries an obligation to maintain consistency with respect to the relation(s) native to that view".
- UML/SysML: a delegation connector links the boundary port to an inner part; for SysML 1.7 proxy ports the flow directions "shall be the same" outside and inside.
- AUTOSAR: DelegationSwConnector from inner port to outer port, checked for compatibility.
- Rozanski & Woods: the book has a section "Context and Functional View Consistency" (p. 427, seen in the contents list only; **text not read**). The free reference card lists external interfaces as a concern of both viewpoints.
- ISO/IEC/IEEE 42010: only the general mechanism (correspondences and correspondence rules, seen on the standard's companion website, standard not read). No drawing rule.

### Reasons given
- For ports: "they connect inside and outside: You can depict which internal blackbox communicates with which of the external neighbours" (tip 3-8); avoids "drawing too many boxes and lines" (FAQ C-3-5); an encapsulated element is defined "independently of its environment" (UML).
- For redrawing: no source read states an explicit reason. C4 says only that a diagram should "stand alone, and be (mostly) understood without a narrative"; applying that to partners is my inference.
- For one description place: arc42 FAQ C-5-10: name it in the context, describe it at the level where it is handled, reference it elsewhere.

## Q3 People

- **Treated as external parties.** UML actor: "a role played by a user or any other system". SEI: actors are "the other elements, users, or systems". Yourdon: "Typically, a terminator is a person or a group of people". C4, arc42 and Rozanski & Woods: people belong to the context.
- **Get a port or named interface:**
  - arc42 tip 5-4 figure: user connected to port `gui`, two-headed arrow, port kept at level 1.
  - arc42 tip 3-8 figures: one port `UIs` for the category User.
  - arc42 TPU figure: ports named after what is exchanged (`TPU commands, calibration commands`), two user roles sharing one port.
  - arc42 status figure: port `arc42 site statistics and status`, and `technical API` for the committer.
  - SYSMOD: "The stereotype «userInterface» marks an interface block that specifies an interaction point between the system and a human", kept distinct from technical interfaces.
  - ArchiMate: an application interface is where services are "made available to a user, another application component, or a node" (**S**, vendor rendering; the official site now needs a login).
  - DoD-style IDD: users are listed among interfacing entities. NASA: interface characteristics include "human".
- **Cockburn.** The port is the conversation; the GUI is an *adapter*, not a port: "a graphical user interface or GUI is an example of an adapter that maps the movements of a person to the API of the port." A person and a test script can use the same port. In 2005 he lists ports as "the administrator", "the notified subscribers", "one for the nurse" (named after the role). In 2023/2025 he names them "For_doing_something" (`For using`, `For admin`), i.e. after purpose. So he changed, or tightened, his naming.
- **No port for people:** C4 (no ports at all); arc42 building-block-hierarchy and HtmlSC figures (person connects straight to a block); SysML 1.7 HSUV context diagram (driver, passenger and maintainer connect to the system by plain lines); SysML 2 actors are parameters of use cases, which may be parts.
- **Constraint worth knowing.** A UML Actor specialises BehavioredClassifier, not EncapsulatedClassifier, so an actor cannot own a port; the *system* can. An actor may have associations to Components and Classes.
- **Role, not person.** Yourdon: for an individual "it is generally preferable to indicate the role". This is about the terminator's name, not the interface's.

## Contradictions inside arc42 (matters for a tool that writes arc42)
1. Level 1 with neighbours redrawn (tip 5-2, FAQ C-3-3, C-5-10) versus ports only (tip 5-4, D-6, TPU, status).
2. Context arrows as data flow (tip 3-11, TPU) versus dependency (status example, `<<use>>` in the big-context figure).
3. Port = business topic/category (3-8), = data item (TPU), = protocol (D-6), = kind of UI (5-4).
None of them conflicts with the one stated rule: external interfaces must match between context and level 1.

## Where sources are silent
- No architecture-documentation source read (arc42, C4, SEI, Rozanski & Woods card) says whether an outbound call plus a separate inbound webhook is one named interface or two. Only the service specs (SoaML, SCA: one; OpenAPI: one document, separate sections) address it.
- No source requires a port per direction, and none forbids it.
- No source says how to name two ports to the same partner.
- No source weighs redrawing partners against ports with evidence. No empirical study was searched for in depth.

## Could not read
- Clements et al. 2nd ed. chapters 6.3 and 7 (only front matter, contents and index), Rozanski & Woods chapter 16, DeMarco 1978, INCOSE handbook, ISO 15288 and 42010 texts, ArchiMate 3.x official text (login), SEI wiki pages (connection reset), Starke/Hruschka German books beyond samples. **M:** DeMarco's book holds the same balancing rule; Yourdon presents his notation as following DeMarco.

## Source table

| # | Source / URL | Place | Quote (verbatim) | Strength |
|---|---|---|---|---|
| 1 | UML 2.5.1, https://www.omg.org/spec/UML/2.5.1/PDF | 11.3.3.1, p.190 | "Multiple Ports can be defined for an EncapsulatedClassifier, enabling different communications to be distinguished based on the Port through which they occur." | N |
| 2 | same | 11.3.3.1, p.190 | "A Port may specify the services an EncapsulatedClassifier provides (offers) to its environment as well as the services that an EncapsulatedClassifier expects (requires) of its environment." | N |
| 3 | same | 11.6.3.1, p.209 | "The required and provided Interfaces may optionally be organized through Ports; these enable the definition of named sets of provided and required Interfaces" | N |
| 4 | same | 11.3.3.1, p.191 | "A delegation Connector is a Connector that links a Port to a role within the owning EncapsulatedClassifier." | N |
| 5 | same | 18.2.1 | "An Actor specifies a role played by a user or any other system that interacts with the subject." | N |
| 6 | SysML 1.7, https://www.omg.org/spec/SysML/1.7/PDF (1.6 has the same port definition) | 9.1.1, p.79 | "Ports are points at which external entities can connect to and interact with a block in different or more limited ways" | N |
| 7 | same | 9.3.1.6, p.85 | "Ports with types that have flow properties in different directions or flow properties that are all in both directions, including have two open arrow heads inside them" | N |
| 8 | same | 9.3.2.8, p.93 | "the flow property directions shall be the same on the proxy port and owning block or internal parts for items to flow" | N |
| 9 | SysML 2.0, https://www.omg.org/spec/SysML/2.0/Language/PDF | 7.12.1, PDF p.93 | "A feature of a port may be directed, with one of the directions in, out, or inout" | N |
| 10 | SoaML 1.0.1, https://www.omg.org/spec/SoaML/1.0.1/PDF | p.8 | "allows for bi-directional services, those where there are “callbacks” from the provider to the consumer as part of a conversation between the parties" | N |
| 11 | SCA Assembly 1.1 CD03, https://docs.oasis-open.org/opencsa/sca-assembly/sca-assembly-1.1-spec-cd03.html | 7.2 | "If a callback interface is specified, SCA refers to the interface as a whole as a bidirectional interface." | N (draft) |
| 12 | OpenAPI 3.1.0, https://spec.openapis.org/oas/v3.1.0.html | `webhooks` field | "requests initiated other than by an API call, for example by an out of band registration" | N |
| 13 | AUTOSAR R23-11 Software Component Template, https://www.autosar.org/fileadmin/standards/R23-11/CP/AUTOSAR_CP_TPS_SoftwareComponentTemplate.pdf | TPS_SWCT_01112, p.67; rationale 2.6, p.51-54 | "combines the ability to provide and require services or data in one entity" | N |
| 14 | SEI CMU/SEI-2002-TN-015, https://www.sei.cmu.edu/documents/1999/2002_004_001_13973.pdf | p.2-4 | "Interfaces are two way."; "either has a related logical purpose, or represents a role that the element could fill and that serves a different class of elements"; "An element’s actors are the other elements, users, or systems with which it interacts." | A |
| 15 | SEI CMU/SEI-2004-TR-008, https://www.sei.cmu.edu/documents/731/2004_005_001_14387.pdf | 4.2, p.24 | "Ports can be associated with multiple interfaces (provided and required) that completely characterize any interaction that may occur between the component and its environment at a port." | A |
| 16 | SEI CMU/SEI-2001-TN-010, https://www.sei.cmu.edu/documents/1972/2001_004_001_13811.pdf | 4.2, PDF p.21 | "must show where data can enter and leave B" | A |
| 17 | Cockburn 2005, https://alistair.cockburn.us/hexagonal-architecture/ | Nature of the Solution; Left-Right Asymmetry; How Many Ports? | "A port identifies a purposeful conversation."; "lies in who triggers or is in charge of the conversation"; "largely a matter of taste" | A |
| 18 | Cockburn talk Nov 2025, https://alistaircockburn.com/Talk%202025-11%20Hexagonal.pdf | slide 16 | "We name the ports for their purpose: “For_doing_something”." (words reassembled from a rotated text box) | A |
| 19 | Cockburn interview, https://jmgarridopaz.github.io/content/interviewalistair.html | answer on misconceptions | "the main error is usually using only one technology per port, or port per technology" | A |
| 20 | Garrido de Paz, https://jmgarridopaz.github.io/content/hexagonalarchitecture.html | 2.3 | "Each group of interactions with a given purpose/intention is a port." | A |
| 21 | Yourdon, Just Enough Structured Analysis (2006), archived at https://web.archive.org/web/2020/https://zimmer.fresnostate.edu/~sasanr/Teaching-Material/SAD/JESA.pdf | ch.9, PDF p.174; fig 9.22(a) p.176 | "the dataflows coming into and going out of a bubble at one level must correspond to the dataflows coming into and going out of an entire figure at the next lower level" | A |
| 22 | same | ch.9 note, PDF p.181 | "the use of one dialogue flow or separate input and output flows is a matter of choice" | A |
| 23 | same | ch.18, PDF p.364, 368; fig F.4 p.570 | "it is generally preferable to indicate the role that the person is playing"; "we model only the net flow of data" | A |
| 24 | C4, https://c4model.com/diagrams/container | Supporting elements | "People and software systems directly connected to the containers." | A |
| 25 | C4, https://c4model.com/diagrams/notation | Relationships | "Every line should represent a unidirectional relationship." | A |
| 26 | C4, https://c4model.com/diagrams/faq | dependencies or data flow | "This is your choice." | A |
| 27 | arc42, https://docs.arc42.org/tips/5-4/ | text + figure | "Ensure that level-1 is always consistent (with respect to external interfaces)" | A, F |
| 28 | arc42, https://docs.arc42.org/tips/5-2/ and /section-5/ | figure | neighbours and Administrator redrawn at levels 1 and 2 | F |
| 29 | arc42, https://docs.arc42.org/tips/3-8/ | text + figures | "Ports have the great advantage that they connect inside and outside" | A, F |
| 30 | arc42, https://docs.arc42.org/tips/3-6/ | figure | ports and people both shown at level 1 | F |
| 31 | arc42, https://docs.arc42.org/tips/3-11/ | text | "within the context, use data flows by reversing the direction of the usual dependency- or method-/service call arrows from UML" | A |
| 32 | arc42 FAQ, https://faq.arc42.org/questions/C-3-3/ | text | "building-block level-1 already contains both internal structure of your system AND external systems" | A |
| 33 | arc42 FAQ, https://faq.arc42.org/questions/C-5-10/ | text + figure | "Describe the interface in detail at the level where it is actually handled" | A, F |
| 34 | arc42 FAQ, https://faq.arc42.org/questions/D-6/ | text + figures | "represent an (optionally named) collection of interfaces" | A, F |
| 35 | arc42 examples, https://docs.arc42.org/examples/business-context-3/ , /examples/buildingblock-tpu-1/ , /examples/business-context-4/ , /examples/buildingblock-status/ , /examples/buildingblock-hsc/ | figures | see text | F |
| 36 | arc42 section 3, https://docs.arc42.org/section-3/ | Form | "the three columns contain the name of the communication partner, the inputs, and the outputs" | A |
| 37 | Rozanski & Woods reference card, https://gsort.ifba.edu.br/dl79 | Context viewpoint, p.4 | "Does the context diagram adequately illustrate all the interfaces from the system to its environment" | A |
| 38 | R&W sample pages, https://www.ciscopress.com/content/images/9780321718334/samplepages/032171833X.pdf | contents | "Context and Functional View Consistency 427" | title only |
| 39 | SYSMOD sample (Weilkiens), https://s3.amazonaws.com/samples.leanpub.com/sysmod-sample.pdf | 3.3, PDF p.23 | "marks an interface block that specifies an interaction point between the system and a hu-man" | A |
| 40 | PPI IDD data item, https://www.ppi-int.com/wp-content/uploads/2021/01/DID-Interface-Design-Description-IDD.pdf | 4.1, p.6 | "should state the project-unique identifier assigned to the interface and should identify the interfacing entities (systems, configuration items, users, etc.)" | S (derived from the DoD item) |
| 41 | NASA SE Handbook, https://www.nasa.gov/seh/6-3-interface-management | 6.3 | "Identify the characteristics of the interfaces (physical, electrical, mechanical, human, etc.)" | A |
| 42 | ArchiMate application interface via HOPEX, https://doc.mega.com/hopex-aquila-en/Concepts/F1_B845C9235A12527A.html | definition | "a point of access where application services are made available to a user, another application component, or a node" | S |
| 43 | ISO 42010 companion site, http://www.iso-architecture.org/ieee-1471/cm/ | Correspondences | "Correspondence Rules enforce relations within an Architecture Description or between Architecture Descriptions." | S |

arc42 text and figures were read from the site's public GitHub repositories (arc42/docs.arc42.org-site, arc42/faq.arc42.org-site); the URLs follow each page's permalink. Yourdon's chapters 9, 14 and 18 were also read as archived wiki pages.
