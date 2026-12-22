# Chapter 7 Deployment View

Where the system runs: the **environments**, and per environment the **Deployment nodes** (machines, clusters, devices, managed services the team deploys to), what runs on each, and why it runs there. The first environment written is the **reference**; every further environment says only how it differs. Load this file when chapter 7 is touched.

## 1. The form

Under the chapter heading (`label:chapter.7`, anchor `section-deployment-view`) stands the reference environment: a caption line naming it, its deployment diagram, its Notation line, and its node table. Each further environment follows under a heading of its own, one level below the chapter heading, named after the environment ("Staging").

**The deployment diagram** (diagram id `deployment-<subject key>` for the reference, `deployment-<environment key>` for a further environment whose structure differs):

- one container per node, key = the node's key, class `node`, labelled `"Name\nwhat it is"` (`"Shop cluster\nmanaged Kubernetes"`);
- inside each node, one shape per block that runs there, with the block's chapter 5 key, label and class, copied as they are. A block that runs on two nodes appears in both;
- a partner of chapter 3 a node exchanges something with, outside every node, with its chapter 3 key, label and class, only once chapter 3 holds its `cp-` row. While chapter 3 has no interface table, leave partners out and put the chapter 3 Sharpen into the hand-off;
- one edge per interface or exchange that crosses between two nodes or between a node and a partner, from node to node, from the side that starts the interaction, as in chapters 3 and 5. The label is a verb phrase and names a named interface after `via`, as its row writes it (CR-VIEW-16), then the channel: `"requests payment via Order payment (HTTPS, private network)"`. Nodes have no ports. A reply gets no edge. When the other side opens the connection, the label says so: `"delivers picking lists, fetched by the warehouse, via Fulfilment (SFTP)"`, the name always last before the parentheses. The channel goes on the edge only when the architect named it or confirmed it from evidence. At most one edge with class `key`, every other edge `flow`;
- nothing else: no inner part of a block, no shape that has no `node-`, `bb-` or `cp-` anchor in the unit (CR-VIEW-12), no size or replica count unless a scenario depends on it.

**The node table**, one per environment that has a diagram, one row per node of that diagram. Columns are Labels, all three strict:

| Column | Label | Holds |
|---|---|---|
| Node | `deployment.node` | the anchor `node-<key>` and the node's name; a later anchor in the cell is an alias |
| Runs | `deployment.runs` | links to the `bb-` entries of the blocks deployed there, comma-separated; nothing else (CR-VIEW-05) |
| Why | `deployment.why` | why these blocks run on this node, with the fact behind it (a constraint, a quality goal, a team, a cost) |

- Every level-1 block runs on some node, directly or through a block inside it (CR-VIEW-06). Runs links a deeper block only when it deploys apart from its siblings.
- A node's size and redundancy are written only where a runtime scenario or a quality scenario depends on them, as part of its Why.
- A node that runs no block (a database server, a message broker) is not a row: what it holds is one of three things: a block of chapter 5 ("Order store"), a partner of chapter 3, or an inner part of the one block whose data it holds, which is not drawn here. Ask which (step 2, item 2).
- A node already defined in this chapter keeps its row; a further environment's table links it (`[Shop cluster](#node-shop-cluster)`) instead of a second anchor. In a Subsystem documentation, a node two or more subsystems share has its home in the System documentation's chapter 7: link the home instead of an anchor.

**A further environment** without a structure of its own holds, under its heading, one line per difference, each starting with the node's link: a node added, removed, or sized differently where a scenario depends on it. An environment whose structure differs (nodes added, removed, merged onto one machine or split, blocks on other nodes) gets its own diagram and node table instead. Either way, the first line under the heading names why the environment is written: the criterion it was picked by. One sentence per line.

Markdown:

````markdown
<a id="section-deployment-view"></a>
## Deployment View

Production, the reference environment:

```d2
# arc42:style begin
…
# arc42:style end
shop-cluster: "Shop cluster\nmanaged Kubernetes" { class: node
  ordering: "Ordering\ntakes and tracks orders" { class: block }
}
payment-host: "Payment host\nhardened VM" { class: node
  payment: "Payment\ntakes card payments" { class: block }
}
customer: "Customer\nbuys goods" { class: actor }
payment-provider: "Payment provider\nsettles card payments" { class: external }
customer -> shop-cluster: "places and cancels orders via Storefront (HTTPS)" { class: flow }
shop-cluster -> payment-host: "requests payment via Order payment (HTTPS, private network)" { class: key }
payment-host -> payment-provider: "requests card payment via Card payment (REST over TLS)" { class: flow }
payment-provider -> payment-host: "reports a chargeback via Disputes (REST)" { class: flow }
```

Notation: [Documentation Conventions](01-introduction-and-goals.md#section-documentation-conventions)

| Node | Runs | Why |
|---|---|---|
| <a id="node-shop-cluster"></a>Shop cluster | [Ordering](05-building-block-view.md#bb-ordering) | One managed cluster, because the two-person operations team runs no machines of its own ([CON-02](02-architecture-constraints.md#con-02)). |
| <a id="node-payment-host"></a>Payment host | [Payment](05-building-block-view.md#bb-payment) | A host of its own, so that only it falls under the card-data audit ([Secure payment data](01-introduction-and-goals.md#qg-04)). |

### Staging

Written because the release test of [QS-03](10-quality-requirements.md#qs-03) runs here.

- [Shop cluster](#node-shop-cluster): shared with the other teams' staging services.
- [Payment host](#node-payment-host): talks to the provider's sandbox, not to the live provider.
````

AsciiDoc (plain: include the style file by its relative path; Antora: `include::partial$<style partial>[]`). The table carries the presentation roles `arc42-table arc42-node` on its attribute line; rows and cells carry none:

```asciidoc
[[section-deployment-view]]
== Deployment View

Production, the reference environment:

[d2,deployment-shop]
----
include::diagram-style.d2[]
shop-cluster: "Shop cluster\nmanaged Kubernetes" { class: node
  ordering: "Ordering\ntakes and tracks orders" { class: block }
}
…
----

Notation: xref:introduction-and-goals.adoc#section-documentation-conventions[Documentation Conventions]

[.arc42-table.arc42-node,cols="2,3,4", options="header"]
|===
| Node | Runs | Why
| [[node-shop-cluster,Shop cluster]]Shop cluster | xref:building-block-view.adoc#bb-ordering[Ordering] | One managed cluster, because the two-person operations team runs no machines of its own (xref:architecture-constraints.adoc#con-02[CON-02]).
|===

=== Staging

Written because the release test of xref:quality-requirements.adoc#qs-03[QS-03] runs here.

* <<node-shop-cluster,Shop cluster>>: shared with the other teams' staging services.
```

## 2. Structure round questions

Settled in the round: the environments, the reference environment's nodes, what runs on each, and their connections. Chapter 5 must hold the blocks first: when it holds no block entry, say so and settle its level 1 first (SKILL.md, a session may cross chapters), or write the nodes with an Open point in each Runs cell.

1. **Transcribe** (SKILL.md step 2.1) the reference environment. Use the node, block and partner keys the View chapters already hold. A box the architect drew without saying what runs in it is a question; a block placed on no node is a question, never a guess.
2. **The whole:**
   1. What is missing? A level-1 block that runs on no node (CR-VIEW-06), a partner of chapter 3 that no node talks to.
   2. Is a box really a node? A database, a broker or a bucket that runs no block is a block of chapter 5 that holds the system's data, a partner of chapter 3, or an inner part of the one block whose data it holds (not drawn). Ask which; a new block goes through chapter 5's Structure round (add) before it is linked here.
3. **Selection of environments:** the candidates, each with its source (the architect's words, CI deploy jobs, IaC folders or overlays such as `deploy/staging/`, compose files). Propose production as the reference. The architect picks which further environments are written, by a named criterion: one a scenario or a quality goal depends on, or one whose structure differs. Every other environment is left out; none is written "for completeness".
4. **Brownfield differences** (from the sweep's IaC and deployment files): each difference with its evidence and the question which state is intended. A deployment unit no block matches, a block no deployment unit ships, a node the files show that the architect did not draw:

   > `deploy/k8s/export-worker.yaml` (a CronJob, image `shop/export`) runs no block of your structure. Is the export part of Ordering, its own block, or about to go?

   Never add a node or a block from the files, never drop one because the files lack it.
5. **Write the structure** (SKILL.md step 2.5, its one Write review): the caption line, the reference diagram, its Notation line, and the node table with one row per node: Node cell with its `node-<key>` anchor and name, Runs and Why empty. Under each picked further environment, its heading only. Keep every anchor already there. CR-VIEW-06 on the level-1 blocks is expected until the Runs stages are written.

## 3. The Entry and its Refinement order

One Deployment node is one Entry. Its stages, one per message, after the structure is written:

1. **Runs**: the blocks deployed on the node, proposed from the confirmed diagram, as links to their `bb-` entries. A deployed thing that has no block entry is a chapter 5 question, never plain text in the cell. Question: "What runs on <node>?"
2. **Why**: why these blocks run on this node, with the fact that decided it: a constraint (CON id), a quality goal (QG), a team, a cost, a regulation. A size or redundancy only where a scenario depends on it. A choice that is hard to reverse (cloud provider, own hardware, one shared database) goes into the hand-off for `arc42-decisions` as a draft ADR title. Question: "Why does <block list> run on <node>?"
3. **Environment differences**, after the last node of the reference, one message per picked further environment: how it differs from the reference, node by node, proposed from the evidence or the architect's words. When the answer changes the structure (nodes added, removed, merged or split, blocks on other nodes), that environment gets its own short Structure round (transcribe, write its diagram and node table), and its new nodes go through Runs and Why. Question: "How does <node> differ in <environment>?"

**Generic answers.** "For scalability", "for flexibility" or "best practice" fit any node: challenge once (SKILL.md step 3): "That reason would fit any node of any system. What forced Payment onto a host of its own? I propose: 'A host of its own, so that only it falls under the card-data audit.'" Without a fact, the Why becomes an Open point in its cell (`| <!-- arc42:todo --> Open point: why Payment runs apart is not decided |`; in AsciiDoc `// arc42:todo` on the line above the row).

**Anti-pattern:** a table that copies the IaC files (image tags, ports, replica counts, resource limits). The files are the source; the table says what runs where and why.

**Done when** every node of the reference has Runs linked and Why written (text or an Open point); every picked further environment has its differences written, or its own diagram and table; every deployment diagram passes `d2` with its Notation line; and the check shows on chapter 7 no CR-VIEW-05, CR-VIEW-06, CR-VIEW-12 or CR-VIEW-16, and no CR-SET-06 for chapter 7.
