# Survey: external interfaces in published architecture documentation

Ticket: [#80](https://github.com/mathisloge/arc42-companion/issues/80). Background for the port and interface rules in [ADR 0023](../adr/0023-shared-elements-have-one-home.md); where they differ, the ADR holds.

Date: 2026-12-22. 38 public documents that have both a context view and a first decomposition level.

## 1. Method and limits

- **Sources**: the arc42 examples site (all systems with a context diagram), GitHub code search for arc42 chapter 3 and 5 file names, GitHub Structurizr DSL workspaces, and web search for UML/SysML documents.
- **"Level 1"** means the first diagram that opens the system: arc42 level 1, C4 container view, SysML internal block diagram of the system.
- **How seen**:
  - `IMG` = I viewed the published or rendered image.
  - `SRC` = I read the diagram source (PlantUML, Mermaid, Structurizr DSL), not a rendering. For Structurizr, what a view shows is derived from the DSL and the documented `include *` rule ("people and software systems that are directly connected to those containers", https://docs.structurizr.com/dsl/language), with implied relationships assumed on (the default as I remember it; the page does not state it).
  - 20 documents seen as images, 18 as source (3 of those partly rendered). No row rests on prose alone.
- **Coding**: one coder, one pass, no second reader. Borderline cases are marked `~`.
- Counts describe this sample. They are not estimates for "architects in general".

### Selection bias

1. 12 of 38 come from one curated site (examples.arc42.org), and DokChess is by another arc42 author. Several are by arc42's own circle: Gernot Starke (HtmlSC, MaMa, status, M&M), Reimesch/Hruschka (TPU), Zörner (DokChess). They write for teaching, so they over-represent ports and tidy naming.
2. Two (XS2A, XS2A Sandbox) share a company.
3. Many GitHub documents from 2025/26 look partly LLM-written. They show what a tool produces as much as what an architect chose. This is my impression, not verified.
4. Public documents favour open source, small systems and demos. Industrial documents with many partners are mostly not public.
5. Abandoned templates were dropped, which hides the most common real outcome: an unfinished chapter 3 or 5.
6. Only three non-arc42 UML/SysML documents. One (TMT APS) is legible only in structure, not in names.

### Looked at and excluded

| Document | Why |
|---|---|
| NFDI4Earth (arc42 examples site) | Chapter 3 has no diagram and no interface list |
| Träwelling (Traewelling/traewelling) | Good context with 11 partners; chapter 5 is an empty template. Splits Mastodon into two arrows by direction, but draws users and API clients with one two-headed arrow |
| LAPIS (GenSpectrum/LAPIS) | Context in prose only |
| Sumatra, everything-as-code, dqualizer | Chapter 3 is "TBD", empty, or an example from another system |
| sva-studio | Context is prose lists |
| camunda-security-library | A library shown inside several host systems, no single system boundary |
| SEI "Adventure Builder" | Host reset the connection; search results say its context diagrams are marked N/A |
| EULYNX system definition | Direct download returned a web page or 404, so not coded. By search summary it names every external interface (SCI-, SDI-, SMI-) |

## 2. Main table

Legend, Q1 (context): **IF** = interface is a named element or named noun, **data** = edge labelled with a data noun, **verb** = edge labelled with an activity, **chan** = only protocol/channel, **none** = unlabelled. "Sym" = ports or lollipops drawn: C in context, L at level 1.
Q3: **box** = partners redrawn, **port** = only interfaces on the boundary, **neither**.

### 2a. arc42

| # | Document | Seen | Q1 context / symbols | Q2 both directions | Q3 level 1, match | Q4 people | Q5 |
|---|---|---|---|---|---|---|---|
| 1 | [HtmlSanityCheck](https://examples.arc42.org/systems/htmlsc/) | IMG | verb ("checks"), some unlabelled / none | none | box; partial: "user" becomes "docu-author"; "local images" and "local html file(s)" become "local file system" | Drawn at L1. Only a building block ("HSC Graphical UI", planned) | 5 |
| 2 | [biking2](https://examples.arc42.org/systems/biking/) | IMG | verb ("Collects biking pictures"); a table has a "Business interface" column / Sym L | none drawn | port; partial: L1 has 12 lollipops and sockets ("bikes Api", "oEmbed", "RSS Feed reader", "Real time location updates"...), context has 4 edges. GPSBabel is missing at L1; the location source is missing in the context | Not at L1. SPA is a building block | 4 |
| 3 | [MaMa-CRM](https://examples.arc42.org/systems/mama/) | IMG | **IF**, nouns: "client master data", "final result", "admin" / Sym C+L | **Split by data flow**. Mandator: "client master data", "clarification request", "status report", "final result". Partner: "client data", "preliminary result", "processing report" | port; **full**, 8 of 8 names | Not at L1. Named in context and L1: "admin" lollipop | 3 |
| 4 | [Traffic Pursuit Unit](https://examples.arc42.org/systems/tpu/) | IMG | **IF**. Business: data ("speedometer pulses"). Technical: named ports ("keyboard", "USB", "frontcam control") / Sym C+L | **Split by flow**. Cameras: "camera control" out, "video frames" in. Officer: "TPU-commands" in, "videoclips", "system information", "pursuit protocol" out | port; **full**, 11 of 11 flows (two pairs merged) | Not at L1. Devices named as ports in the technical context (keyboard, screen, printer); flow-named ports at L1 | 8 |
| 5 | [status.arc42.org](https://examples.arc42.org/systems/status.arc42.org/) | IMG | data ("bug & issue count") / Sym L | One edge each, arrow means dependency | port; partial: flows carry over, but "notification" becomes "Slack", "technical information" becomes "technical API", "uptime stats" is new, and "server region" is also a stray label. cron-job.org is in the table and in neither diagram | Not at L1. Port "arc42 site statistics and status" with a URL | 7 |
| 6 | [M&M data migration](https://examples.arc42.org/systems/fin-mig/) | IMG | data ("person data"); table has an "Interface" column / none | none; one partner has four inbound edges by data kind | box; partial: user and "reports, statistics" missing, admitted in the text ("not shown in the diagram") | Not at L1, no interface | 3 |
| 7 | [UBA-SNS](https://examples.arc42.org/systems/UBA-SNS/) | IMG | verb ("Informationen abrufen") / Sym L | none | port; **full**, 4 of 4. Ports are named after the partner; edge labels differ between views | Not drawn, but the port carries the person's name: "Besucher (Browser)" | 4 |
| 8 | [FotoMaX](https://examples.arc42.org/systems/fotomax/) | IMG | data ("Order Placement"); technical: «WPF», «USB» / Sym L | One undirected line each | port, plus the Portal redrawn; partial: L1 opens only the Wizard, one of two systems | Not at L1. First named there: "Workflow GUI", "Maintenance GUI" | 5 |
| 9 | [Heldenhelfer](https://examples.arc42.org/systems/heldenhelfer/) (Structurizr) | IMG | verb ("Uses") / none | Only L1 splits: "Publish Club Events", "Subscribe Club Events"; context shows only "Publish" | box; partial: all systems of the system context view present; five persons merged into "Authenticated Users" and "Everyone" | Drawn at L1. Building block "Hero Portal Web UI" | 10 |
| 10 | [WirSchiffenDas](https://examples.arc42.org/systems/wirschiffendas/) | IMG | **IF**: "IConfig", "IAnalysis", "ISimulationProxy", "IStream" / Sym C+L | **Split by contract** (4 for the UI); IStream is the server push | box; partial: 4 of 4 interfaces match; the three domain neighbours (Manufacturing, SAP ERP, CRM) missing at L1 | Engineer not at L1. The UI is an external neighbour | 5 |
| 11 | [docToolchain v4](https://examples.arc42.org/systems/doctoolchain-v4/) (C4) | IMG | verb ("Publishes pages") / none | One edge: "Reads/writes doc sources" | box; partial: DevOps engineer and reader missing, AsciiDoctor and a diagram backend new. The text says three partners are left out, the diagram shows them | Author drawn. Building block "Wrapper Layer" (CLI) | 9 |
| 12 | [RGCAT](https://examples.arc42.org/systems/rgcat/) | SRC | data ("run request and results") / none | One two-headed edge. In the technical context the filesystem has a two-headed edge and an extra outgoing one | neither; none | Not at L1; the text says the CLI is not modelled | 6 |
| 13 | [DokChess](https://www.dokchess.de/en/) ([source](https://github.com/DokChess/website_de)) | IMG | Business: none. Technical: chan ("XBoard", "File") / Sym L | One port for both: "Standard In / Out" | port; partial: "XBoard" becomes "Standard In / Out"; the endgame partner was dropped and the text says so | Not at L1, port "Standard In / Out" | 4 |
| 14 | [OpenWMS](https://github.com/openwms/org.openwms/tree/master/doc) | IMG | Business: none. Technical: chan ("RFC", "webservice"); the table names the relationships / Sym C | **Split by mechanism**. ERP: "RFC", "webservice", "transfer tables". UI: "REST", "Events" | box; partial: only ERP; MES, PLC, printing, UIs missing | Not at L1. "Operational UI", "Administration UI" are external neighbours | 6 |
| 15 | [adorsys XS2A](https://github.com/adorsys/xs2a/tree/develop/doc/architecture) | IMG | verb ("access ASPSP") / Sym L | **Split by initiator, only at L1**: "process request" out; "CMS ASPSP API", "CMS PSU API" in | box; partial: PSU missing, gateway new; arrow XS2A to ASPSP Auth is reversed at L1 | Not at L1, no interface | 4 |
| 16 | [XS2A Sandbox](https://github.com/adorsys/XS2A-Sandbox/tree/develop/docs/arc42) | IMG | verb ("Use", "Configure") / Sym L ("API") | none | box; partial: Bank CMS and one of the bank roles missing | Drawn. Building blocks: "TPP UI", "ADMIN UI" | 4 |
| 17 | [jQAssistant](https://github.com/jQAssistant/jqassistant/tree/master/arc42) | SRC, L1 rendered | data, mixed ("artifacts", "rule violations"); a table lists 10 named interfaces ("Command line", "Reports") / none | One edge, table says "in / out" | box, but other ones: Neo4j and external plugins; no context partner appears | Not at L1. Building block "Command Line Utility" | 9 |
| 18 | [ERPione](https://github.com/gematik/ERPione/tree/main/adocs) | SRC, context rendered | **IF**: "REST API", "UI", "Resource", "Auth" / Sym C (L: one inside the package) | none | neither; no partner carried over, "REST API" recurs | No person drawn; "UI" lollipop exists | ~3 |
| 19 | [Pitstop](https://github.com/EdwinVW/pitstop/tree/main/docs/arc42) | IMG | verb ("Sends invoices") / none | none | box; partial: employee and PrestoPrint missing, MailDev in a package "Tools" as if internal | Not at L1. Building block "WebApp" | 3 |
| 20 | [KoliBri](https://github.com/public-ui/kolibri/tree/develop/docs/arc42) | SRC | verb ("runs in") / none | Split: "runs in" and "renders" for the browser | neither; none | Not at L1. In the context, persons point at inner parts (CLI, docs) | 9 |
| 21 | [Kafka Cost Control](https://github.com/spoud/kafka-cost-control/tree/master/docs/architecture) (C4 context, UML L1) | SRC, L1 rendered | verb, mixed ("raw usage metrics") / none | Only L1 splits: "consume raw metrics", "produce aggregated metrics" | box; partial: only Kafka; three persons and the analytics tool missing | Not at L1, no interface | 5 |
| 22 | [Spryker B2B marketplace](https://github.com/spryker-shop/b2b-demo-marketplace/tree/master/architecture) | SRC | verb and data mixed / none | ERP **split**: "New Orders", "Stock, Order Updates, Customer-Specific Prices". Payment one two-headed edge, which L1 splits: "Process payment [REST]", "Payment status [Webhook]" | box; **full** for direct partners | Drawn. Building blocks: Yves, BackOffice, Merchant Portal | 9 |
| 23 | [Vulnlog](https://github.com/vulnlog/vulnlog/tree/main/devdoc) | IMG | verb ("generates VEX Files") / none | **Split**: "scans the software project's dependencies", "generates suppression files" | box; partial: partners replaced by files ("Reports", "VEX") | Engineer drawn. Building block "cli-app" | 5 |
| 24 | [Admitto](https://github.com/amolenk/Admitto/tree/main/docs/arc42) | SRC | Business: none. Technical: **IF** as boxes: "Admin UI", "Partner API", "Public API", "E-mail" / none | One two-headed edge | box; partial: "Partner API" and "Public API" collapse into "API host"; two persons merged | Drawn. "Admin UI" named in the context | 4 |
| 25 | [AIS.chat](https://github.com/FWU-DE/ais-chat/tree/main/docs) | SRC | verb ("uses web app") / none | none stated | neither; none | Not at L1. Building blocks "apps/admin", "apps/chat-bot" | 12 |
| 26 | [Thymian](https://github.com/thymianofficial/thymian/tree/main/docs/arc42) (C4) | SRC | verb / none, but at L1 ports are boxes: "For User Interaction", "For Reporting" | none | box; **full**, 3 of 3 | Drawn. "For User Interaction", first at L1 | 3 |
| 27 | [Amanzi](https://github.com/Vitens/amanzi/tree/main/architecture) (C4) | SRC | none (a table below explains each edge) / none | none | box; partial: only Designer and PHREEQC; 4 of 6 missing | Designer drawn. Building block "VueSPA" | 6 |
| 28 | [The Perfect Greenfield](https://github.com/buschmais/The-Perfect-Greenfield/tree/main/documentation) (C4) | SRC | verb / none | none | box; **full**, 3 of 3, but the edges end at the system frame, not at a container | Drawn. Building block "SPA" | 3 |

### 2b. C4 / Structurizr

| # | Document | Seen | Q1 | Q2 | Q3 | Q4 | Q5 |
|---|---|---|---|---|---|---|---|
| 29 | [Big Bank plc](https://github.com/bitsmuggler/arc42-c4-software-architecture-documentation-example/blob/master/documentation/bank.dsl) (the reference C4 example) | SRC | verb | **One edge**: "Gets account information from, and makes payments using" | box; **full**, 3 of 3 | Drawn. Building blocks: Single-Page Application, Mobile App, Web Application | 3 |
| 30 | [NASA PO.DAAC Hydrocron](https://github.com/podaac/hydrocron/blob/develop/docs/architecture.dsl) | SRC | verb | **Split** into request and answer: "Requests SWOT timeseries (GET /timeseries) with API key", "Returns timeseries as CSV, JSON, or GeoJSON" | box; **full**, 5 of 5 | Drawn. Building block "API Gateway" | 5 |
| 31 | [DaSCH DSP-API](https://github.com/dasch-swiss/dsp-api/blob/main/docs/architecture/workspace.dsl) | SRC | none | none | **neither**: relationships exist only at system level, so all four partners drop out of the container view | No person connects to it directly | 4 |
| 32 | [Nolus](https://github.com/nolus-protocol/nolus-core/blob/main/doc/workspace.dsl) | SRC | verb | **Split**: "Relays-in", "Relays-out" | box; partial: the split partner (IBC relay) drops out, same cause | Drawn. Building block "Web App" | 5 |
| 33 | [FRSCA](https://github.com/buildsec/frsca/blob/main/docs/diagrams/workspace.dsl) | SRC | verb | **One edge**: "Pushes artefacts to/Pulls dependencies from" | box; partial: the developer drops out, same cause | Not at L1, no interface | 4 |
| 34 | [Walrus Sites](https://github.com/MystenLabs/walrus-sites/blob/main/c4/workspace.dsl) | SRC | verb | **Split** by use: "Uploads (writes) sites to", "Serves (reads) site resources to" | box; **full**, 1 of 1 | Drawn. Building blocks "site-builder", "Portals" | 1 |
| 35 | [OpenChat](https://github.com/open-chat-labs/open-chat/blob/master/architecture/workspace.dsl) | SRC | verb | **One edge**: "Reads balances and sends tokens" | box; **full**, 8 of 8 | Drawn. Building block "Web app" | 8 |

### 2c. UML / SysML outside arc42

| # | Document | Seen | Q1 | Q2 | Q3 | Q4 | Q5 |
|---|---|---|---|---|---|---|---|
| 36 | [openETCS D3.5.3](https://github.com/openETCS/modeling/tree/master/openETCS%20ArchitectureAndDesign/D3.5.3) (SysML, figures 2 and 3) | IMG | **IF**: numbered E1 to E10, each described; named ports / Sym C+L | **One interface per partner, two ports by direction**: E5 = "Input and output interface between the Driver and the ETCS OBU", ports "DriverOut", "DriverIn". The RBC's incoming radio messages arrive by another interface (E6) | port; partial: only "RBCBTMIn" and "OdometryIn" reach the frame. "DriverOut/In", "RBCOut/IN", "TrainIn/Out" become single "DriverInOut", "RBCInOut", "TrainInOut" on inner parts. "Configuration" (E9) is missing | Driver not at L1. E5, and block "DMI Controller" | 6 |
| 37 | [TMT Alignment and Phasing System](https://www.omg.org/sysml/The_OpenSE_Cookbook-SPIE-2018-Karban-et-al.pdf) (SysML, figures 5 and 6) | IMG, names illegible | **IF**: named ports / Sym C+L | Mostly port pairs per partner; direction not readable | port; match not determinable | Operator is an external part with a port, treated like a system; not at L1 | 5 |
| 38 | [SRCNet software architecture](https://confluence.skatelescope.org/download/attachments/296945850/SRC-0000001-02_Signed.pdf?api=v2) (4+1/UML, figures 1, 6, 7) | IMG | **IF** partly: "SRCNet Public API", "SRCNet Management API", "User Interface" on edges; otherwise data ("OLDPs") / none | **Split by direction**: "facility data" / "data request"; "proposals, data archive policies" / "multi messenger feedback" | neither: partners gone, but the named APIs come back as packages in figure 7 | Not at L1. "User Interface" named in the context, then a package | 7 |

## 3. Counts

### Q1. Named interfaces in the context (n = 38, best context diagram of each document)

| Practice | Count | Which |
|---|---|---|
| Interface named as a noun in the diagram | 8 | 3, 4, 10, 18, 24, 36, 37, 38 (only some edges) |
| Data noun on the edge | 5 | 5, 6, 8, 12, 17 |
| Activity or mixed phrase on the edge | 21 | 1, 2, 7, 9, 11, 15, 16, 19 to 23, 25, 26, 28 to 30, 32 to 35 |
| Protocol or channel only | 2 | 13, 14 |
| Unlabelled | 2 | 27, 31 |

- Interface names only in a table or list beside the diagram: 4 more (2, 6, 14, 17).
- Ports or lollipops in the **context**: 7 of 38 (3, 4, 10, 14, 18, 36, 37).
- Ports or lollipops at the **level 1** boundary: 12 of 38 (2, 3, 4, 5, 7, 8, 10, 13, 15, 16, 36, 37). ERPione draws one inside its package.
- In at least one of the two: 14 of 38. In both: 5 of 38 (3, 4, 10, 36, 37).
- Of the 15 that use C4 notation (9, 11, 19, 21, 22, 26 to 35): 0 draw ports or lollipops. Thymian models ports as containers.
- **Six documents introduce named interfaces only at level 1** (2, 5, 7, 8, 13, 15), plus the "API" of 16. The more usual order in this sample is therefore: phrase in the context, interface at level 1.

### Q2. Partner with traffic in both directions (n = 25 documents that have one)

| Practice | Count | Which |
|---|---|---|
| One edge or interface for both | 9 | 8, 11, 12, 13, 17, 24, 29, 33, 35 |
| Several, split by direction or data flow | 9 | 3, 4, 20, 22, 23, 30, 32, 34, 38 |
| Several, split by contract, mechanism or initiator | 3 | 10, 14, 15 |
| Split only at level 1 | 2 | 9, 21 |
| One named interface with a port per direction | 1 | 36 |
| Not readable | 1 | 37 |

- No majority. "One" and "split by flow" are equal.
- Those who split name each part by **what flows** ("camera control", "video frames"). Only openETCS and Nolus use the partner or verb plus in/out ("DriverIn", "Relays-out").
- Splitting is not strictly one per direction: MaMa has one inbound and three outbound flows for the mandator; WirSchiffenDas has four contracts for one partner.
- Same document, both practices: Spryker, RGCAT (technical context).

### Q3. Level 1 (n = 38)

| Practice | Count | Which |
|---|---|---|
| Partners redrawn | 23 | 1, 6, 9 to 11, 14 to 17, 19, 21 to 24, 26 to 30, 32 to 35 |
| Interfaces on the boundary, no partner boxes | 9 | 2 to 5, 7, 8 (plus one box), 13, 36, 37 |
| Neither | 6 | 12, 18, 20, 25, 31, 38 |

| Match with the context | Count | Which |
|---|---|---|
| Every partner or interface found again | 10 | 3, 4, 7, 22, 26, 28, 29, 30, 34, 35 |
| Partly (missing, renamed or merged) | 20 | 1, 2, 5, 6, 8 to 11, 13 to 16, 19, 21, 23, 24, 27, 32, 33, 36 |
| No context partner found again | 7 | 12, 17, 18, 20, 25, 31, 38 |
| Not determinable | 1 | 37 |

- Full match by style: 3 of 9 with ports only, 7 of 23 with partners redrawn. **Neither notation secures consistency by itself.** Small numbers.
- Of the 10 full matches, 6 have at most 4 partners (3, 7, 26, 28, 29, 34). The other four are TPU (8), Spryker (9), Hydrocron (5) and OpenChat (8); the last two generate both views from one Structurizr model.
- A shared model does not secure it either: 31, 32 and 33 lose partners because the relationship is declared only at system level.

### Q4. People (n = 36 documents with a person in the context; not 18 and 31)

| At level 1 | Count | Which |
|---|---|---|
| Person drawn | 15 | 1, 9, 11, 16, 22 to 24, 26 to 30, 32, 34, 35 |
| Person not drawn | 21 | the others |

| Interface for people | Count | Which |
|---|---|---|
| Named as an interface in the context | 5 | 3 ("admin"), 4 (keyboard, screen, printer), 24 ("Admin UI"), 36 (E5), 38 ("User Interface") |
| Port in the context, name illegible | 1 | 37 |
| UI drawn as an external neighbour | 2 | 10, 14 |
| First named at level 1, as a port | 5 | 5, 7, 8, 13, 26 |
| Only a building block | 18 | 1, 2, 9, 11, 16, 17, 19, 20, 22, 23, 25, 27 to 30, 32, 34, 35 |
| None | 5 | 6, 12, 15, 21, 33 |

- So 11 of 36 give people an interface of the same kind as systems get, somewhere. The most common practice is that the web UI or CLI is a building block and the person points at it.
- Where ports are used at the boundary, the person almost never appears at level 1. XS2A Sandbox is the exception: its "TPP developer" is drawn beside the "API" circle.

### Q5. Partners in the context

Median 5, range 1 to 12. 24 of 38 have 5 or fewer, 8 have 8 or more (persons counted, approximate). Little here tests a design with 15 or more partners.

## 4. Examples that read well

1. **Traffic Pursuit Unit** (4). Every flow name of the business context is a port label at level 1, in a frame with no partner boxes. The technical context shows the same flows once more with device and protocol («rs232C», «DVI»). A reader can follow "video frames" from camera to codec across three diagrams. Cost: port names differ (device names in the technical context, flow names at level 1), front and rear camera ports are merged at level 1, and partner names are gone there, so "pursuit files" to the police station has to be looked up.
2. **MaMa-CRM** (3). Eight nouns, same words in both views, people included ("admin"). Direction is split by what flows, not by a suffix.
3. **Big Bank** (29) as the counter-style. No interface names, no ports, one sentence per edge, partners redrawn. Easy for a newcomer because each edge reads as a sentence. It works because there are three partners.
4. FotoMaX (8) is the clearest for people: "Workflow GUI" and "Maintenance GUI" are lollipops like any other interface. But the names appear only at level 1.

## 5. Failures that a practice caused

| Practice | What went wrong |
|---|---|
| Split per direction in one view, merged in the next | openETCS: "DriverOut" + "DriverIn" in figure 2, "DriverInOut" in figure 3. Same for RBC and Train. No name matches across the two figures for these three partners |
| Numbered interfaces | openETCS: another drawing of the same architecture in the same repository numbers odometry E7, configuration E8, train E9; the document has E8, E9, E10. The extra RBC interface (E7) shifted the rest |
| Partner split over two interfaces | openETCS has to explain in E7 that "the ETCS OBU receives radio messages via interface E6" |
| Interfaces first named at level 1 | biking2: level 1 has an MQTT interface for "Real time location updates"; the context has no partner that sends locations.. The two views share no interface names that would show the gap (my reading) |
| Ports named after data only | status.arc42.org: "results, runtime info" is the Turso database; level 1 does not say so. One label ("server region") appears twice, once without a port |
| Mixed naming rule | status.arc42.org: most ports are named after data, one after the partner ("Slack") |
| Partners redrawn by hand | docToolchain: the text says Enterprise Architect, Git and Structurizr are left out of level 1, the diagram shows them. Pitstop: PrestoPrint is lost. XS2A: one arrow is reversed between the views |
| Relationship only at system level in a model | DSP-API, Nolus, FRSCA: partner disappears from the container view without any warning |
| Lollipop direction against data direction | MaMa: the partner that sends "client master data" owns the ball, and the arrow points at the sender. Correct UML, but opposite to the informal data flow diagram on the same page |
| Interface names collapsed into a host | Admitto: "Partner API" and "Public API" in chapter 3, one "API host" in chapter 5 |
| Named after an implementation | DokChess: the protocol "XBoard" becomes "Standard In / Out" at level 1 |

## 6. Confidence

- Q1, Q3 and Q5 counts: high for this sample (diagrams or their source were read). Perhaps ±2 per cell from borderline coding.
- Q2 and Q4: medium. "Has two-way traffic" and "only a building block" need judgement; perhaps ±3.
- Causes in section 5: medium. The mismatch is a fact; that the practice caused it is my reading.
- Transfer to industrial documents: low.

Commits read: arc42 examples site 2f495e4d, DokChess 06dda3e2, openETCS b1b6dc66, OpenWMS 9d263bf6, XS2A 2603384e, XS2A Sandbox a847ac28, jQAssistant 6a9b42b5, ERPione 862558ed, Pitstop 625b4abb, KoliBri 1b48869a, Kafka Cost Control 8efe0e0b, Spryker 5a3d49da, Vulnlog 8638ba8f, Admitto 5c4e36c0, AIS.chat a2315655, Thymian 3af1e2a8, Amanzi dc4bc1b2, Perfect Greenfield 152767c9, Big Bank b662f2f1, Hydrocron 3cf094d6, DSP-API 556adcd2, Nolus 4a38bf7b, FRSCA ad834b16, Walrus d90bb5ab, OpenChat 8e43c675. Branch names in the links were not all checked.
