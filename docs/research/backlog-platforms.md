# Research: backlog platforms (links, work-item hierarchy, read APIs)

Ticket: #55 of the wayfinder map #52 ("req42 joins arc42 in the companion").
Researched 2026-12-17 against primary sources: docs.github.com and the GitHub changelog, docs.gitlab.com and the GitLab source docs, support.atlassian.com, developer.atlassian.com and docs.atlassian.com, learn.microsoft.com and the microsoft/azure-devops-mcp repository, openproject.org/docs and the `opf/openproject` source.
Claims marked **[source]** come from reading a platform's source code because its docs say nothing. Claims marked **unconfirmed** could not be confirmed in a primary source.
Terms follow `GLOSSARY.md`. "The spec" means `docs/spec/documentation-structure.md` (the Setup record's `trackers`, the *Work items* field) and CR-LNK-10 in `docs/spec/check-rules.md`.

## TL;DR

- **One prefix-to-URL map cannot model the five platforms.**
  - Four of them use `#N`: GitHub, GitLab, Azure DevOps and OpenProject.
  - On GitHub and GitLab, `#N` resolves against the repository or group the text sits in. Other forms name their scope themselves: `owner/repo#N` and `group/project#N`.
  - Jira keys carry their own project (`SHOP-12`, `PAY-7`), and a Jira site has many projects.
  - Azure DevOps ids are unique per organization, so the project segment is optional.
  - OpenProject ids are global per instance and, since 17.5, optionally `PROJ-42`.
- **Every platform needs a configured base URL.** A host does not tell you the platform:
  - GitHub Enterprise Server and GHE.com have their own hosts.
  - GitLab can be self-managed under a relative URL root.
  - Jira can be Data Center or Cloud with a custom domain.
  - Azure DevOps Server runs on its own host.
  - OpenProject is self-hosted.
- **Short references do not link in committed GitHub files.** GitHub autolinks `#N`, `owner/repo#N` and custom autolinks only "within conversations", not in repository files. GitLab does render its references in repository Markdown. A short reference in a GitHub-hosted arc42 page is therefore dead text unless the companion writes the link itself.
- **Some short ids change; every platform has a stable id.**
  - A Jira key changes when the item moves. The API still resolves the old key and returns the new one.
  - An OpenProject semantic id changes when the item moves. Old ids still resolve.
  - A transferred GitHub issue returns 301.
- **Hierarchy varies widely:**
  - **Jira:** numeric levels (Epic 1, Story 0, Sub-task -1), custom levels above Epic on Premium.
  - **Azure DevOps:** fixed per process (Epic > Feature > User Story / PBI / Requirement / Issue > Task), up to five portfolio levels.
  - **GitHub:** sub-issues (8 levels deep, 100 per parent) plus org issue types (default Task, Bug, Feature). No native epic.
  - **GitLab:** typed work items with fixed parent rules (Epic > Epic > Issue > Task). Epics need Premium; multi-level epics need Ultimate.
  - **OpenProject:** any non-milestone type can be a parent, one parent each. The default seed has Epic, Feature, User story, Task.
  - No two platforms share a type vocabulary, so a companion-side mapping to levels is needed.
- **Every platform can be read with a token and has an official CLI or MCP server.** "Read" means title, type, status and parent:

  | Platform | REST | CLI | MCP |
  |---|---|---|---|
  | GitHub | yes | `gh` | official server |
  | GitLab | GraphQL `workItemsByReference` | `glab` | official server, GA 19.5 |
  | Jira | `GET /rest/api/3/issue/{key}` | `acli`, jira-cli | Rovo MCP, Cloud only |
  | Azure DevOps | `_apis/wit/workitems/{id}` | `az boards` | official server, remote in preview |
  | OpenProject | `/api/v3/work_packages/{id}` | — | official `/mcp`, Community since 18.0 |

  Jira Data Center is the hard case. Parent comes from three different sources (`parent`, the *Epic Link* custom field, the *Parent Link* custom field), and there is no hierarchy level.
- **The companion needs more than prefix → URL per tracker:**
  - the platform kind;
  - the base URL;
  - a scope: repo, project, group, organization or Jira site;
  - which short-reference forms it accepts;
  - optionally a type → level map.
  - Credentials stay out of the record.

  Options are in [section 8](#8-what-the-companion-needs-beyond-trackers-options).

## 1. GitHub

### URL forms

- Issue: `https://github.com/OWNER/REPO/issues/N`; PR: `…/pull/N` (examples in <https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/autolinked-references-and-urls>).
- Issues and PRs share one number sequence per repository: "issue and pull request numbers do not overlap in a repository" (<https://docs.github.com/en/rest/using-the-rest-api/issue-event-types>). The REST API treats every PR as an issue (<https://docs.github.com/en/rest/issues/issues>).
- Stale links: `GET …/issues/{n}` returns:
  - 301 for a transferred issue;
  - 404 for one transferred or deleted out of reach;
  - 410 for one deleted (<https://docs.github.com/en/rest/issues/issues>).
- GitHub Enterprise Server: REST base `http(s)://HOSTNAME/api/v3` (<https://docs.github.com/en/enterprise-server@latest/rest/quickstart>). The web issue path on the host is unconfirmed, presumably the same.
- GHE.com (data residency): API `https://api.SUBDOMAIN.ghe.com` (<https://docs.github.com/en/enterprise-cloud@latest/admin/data-residency/about-github-enterprise-cloud-with-data-residency>). `gh` treats every host other than github.com, `*.ghe.com` and `github.localhost` as GHES (<https://cli.github.com/manual/gh_help_environment>).
- Projects v2: `ProjectV2` has a `url`, `ProjectV2Item` has none (<https://docs.github.com/en/graphql/reference/projects>). Link the underlying issue.

### Short references and autolinking

- Forms: `#26`, `GH-26`, `owner/repo#26`, and a full URL, which renders as `#26`. `owner#N` is not listed. Autolinking applies "within conversations on GitHub". The doc states: "Autolinked references are not created in wikis or files in a repository." (<https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/autolinked-references-and-urls>)
- Custom autolinks (<https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/configuring-autolinks-to-reference-external-resources>):
  - **Who and where:** repository admins add a prefix and a target URL with a `<num>` placeholder.
  - **Identifiers:** alphanumeric or numeric.
  - **Prefixes:** they cannot overlap (`TICKET` and `TICK` cannot both exist).
  - **Plans:** Pro, Team, Enterprise Cloud and Enterprise Server. GitHub Free is not listed.
  - **Scope:** documented for issues, PRs, commit messages and release descriptions, not files.

  **Prior art:** this is the same shape as the companion's `trackers`.

### Hierarchy

- **Sub-issues.** Up to 100 per parent and eight levels of nesting. Triage permission is needed. Sub-issues from other repositories can be added (<https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/adding-sub-issues>). Released to all users 2025-01-13 (<https://blog.github.com/changelog/2025-01-12-evolving-github-issues-public-preview/>).
- **Issue types.** Set per organization or user account. Defaults are task, bug and feature; up to 25 types (<https://docs.github.com/en/issues/tracking-your-work-with-issues/configuring-issues/managing-issue-types-in-an-organization>). On personal accounts since 2026-11-11 (<https://blog.github.com/changelog/2026-11-11-issue-types-and-fields-are-available-for-personal-accounts/>).
- **No native "epic".** An "Epic" is a custom issue type plus sub-issues. This is a conclusion from absence in the docs above.
- **Projects v2 fields.** Parent issue, Sub-issue progress and Issue type are available; Status is a project field, not an issue field (<https://docs.github.com/en/issues/planning-and-tracking-with-projects/understanding-fields/about-parent-issue-and-sub-issue-progress-fields>, <https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects>).
- **Issue dependencies.** Blocked by / blocking became GA 2025-08-21, with up to 50 per relationship type (<https://blog.github.com/changelog/2025-08-21-dependencies-on-issues/>).

### Read API, auth, tools

- **REST:** `GET /repos/{owner}/{repo}/issues/{n}` returns:
  - `title` and `state` (`open`/`closed`);
  - `state_reason` (`completed`, `not_planned`, `duplicate`, `reopened`);
  - `type` (the issue type object);
  - `parent_issue_url` and `sub_issues_summary` (<https://docs.github.com/en/rest/issues/issues>).
- **REST parent:** `GET …/issues/{n}/parent` and `…/sub_issues` (<https://docs.github.com/en/rest/issues/sub-issues>).
- **REST auth:** these endpoints need fine-grained "Issues" repository permission (read), or no authentication for public resources (same pages).
  - Classic PAT: `repo` or `public_repo`; Projects need `read:project` (<https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps>).
  - Rate limits: 60 per hour unauthenticated, 5,000 per hour with a PAT (<https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api>).
- **GraphQL:** `Issue.parent`, `subIssues`, `issueType`, `state`, `stateReason` and `projectItems` (<https://docs.github.com/en/graphql/reference/issues>).
- **CLI:** `gh issue view {number|url} --json title,state,stateReason,issueType,parent,subIssues,projectItems,url` (<https://cli.github.com/manual/gh_issue_view>).
- **MCP:** the official `github/github-mcp-server` (<https://github.com/github/github-mcp-server>):
  - **Remote:** `https://api.githubcopilot.com/mcp/`, OAuth or PAT. GHE.com is supported; GHES is not.
  - **Local:** Docker or a binary, with `GITHUB_HOST` for GHES.
  - **Tools:**
    - `issue_read` takes a method: `get`, `get_sub_issues` or `get_parent`.
    - `list_issue_types`.

## 2. GitLab

### URL forms

- **Canonical URLs:**
  - project items: `https://HOST[/RELROOT]/<group>/<project>/-/work_items/<iid>`;
  - group items (epics): `https://HOST[/RELROOT]/groups/<group>/-/work_items/<iid>`.
- **Legacy URLs redirect:** "URLs that contain `/epics/:iid` or `/issues/:iid` redirect to `/work_items/:iid`" (<https://docs.gitlab.com/user/work_items/#view-all-work-items>).
- Example group URL: <https://docs.gitlab.com/user/group/epics/>.
- **Relative URL root:** a self-managed instance can live under one, nested to any depth (<https://docs.gitlab.com/install/relative_url/>). A parser must split on `/-/` rather than count path segments.
- **IIDs:** unique per project (issues, tasks, incidents share the counter) or per group (epics). The path type is the same for all work item types (<https://docs.gitlab.com/user/work_items/>).

### Short references (GitLab Flavored Markdown)

From <https://docs.gitlab.com/user/markdown/#gitlab-specific-references>:

| Item | Same project or group | Cross-project |
|---|---|---|
| Issue | `#123`, `GL-123`, `[issue:123]` | `namespace/project#123`, `project#123` |
| Work item | `[work_item:123]` (18.1, GA 18.2) | `[work_item:namespace/project/123]` |
| Epic | `#123`, `&123`, `[epic:123]` (18.4) | `group/subgroup#123`, `group/subgroup&123`, `[epic:group/subgroup/123]` |
| Merge request | `!123` | `namespace/project!123` |

- **Title expansion:** `#123+` renders the item's title and `#123+s` a summary, also for URLs (<https://docs.gitlab.com/user/markdown/#show-item-title>).
- **Repository files:** GitLab renders references in "Markdown documents inside repositories"; the only exception is snippet files (<https://docs.gitlab.com/user/markdown/>). So `#123` in a committed arc42 page links, but to that project's issue.
- **External trackers:**
  - **Custom issue tracker:** its URL holds `:id`. References are `#143` or `PROJECT-143`, and `#` then goes to the external tracker (<https://docs.gitlab.com/user/project/integrations/custom_issue_tracker/>).
  - **Jira integration:** links Jira keys, with a configurable regex and prefix (e.g. `JIRA#ALPHA-1`) (<https://docs.gitlab.com/integration/jira/issues/#customize-jira-issue-matching-in-gitlab>).
  - **Consequence:** even inside GitLab, `#` can mean issue, epic (in a group) or external item.

### Hierarchy

- **Types:** Issue, Epic, Task, Objective, Key result, Incident, Service Desk ticket and Test case (<https://docs.gitlab.com/user/work_items/#work-item-types>). The GraphQL `IssueType` enum also has `REQUIREMENT` and `TICKET` (<https://docs.gitlab.com/api/graphql/reference/enums/#issuetype>).
- **Parent rules:**
  - Epic > child epic > issue > task; an issue has at most one parent epic (<https://docs.gitlab.com/user/work_items/child_items/>).
  - Multi-level epics are Ultimate only, up to 7 levels (same page). Epics themselves are Premium (<https://docs.gitlab.com/user/group/epics/>).
  - Tasks are on every tier (<https://docs.gitlab.com/user/tasks/>).
  - OKRs are Ultimate and still behind a feature flag (<https://docs.gitlab.com/user/okrs/>).
- **Epics as work items:** beta in 17.2, GA in 18.1 (<https://docs.gitlab.com/user/group/epics/#epics-as-work-items>).
- **Configurable work item types:** Premium, GA in 19.1, up to 40 per top-level group. New types follow the issue hierarchy rules, so no custom parent rules yet (<https://docs.gitlab.com/user/work_items/configurable_work_item_types/>).
- **Status:** a Premium field, GA in 18.4, with categories Triage, To do, In progress, Done and Canceled. Free has open/closed only (<https://docs.gitlab.com/user/work_items/status/>).
- **Requirements management:** Ultimate, `REQ-<iid>`, being migrated to work items, no hierarchy (<https://docs.gitlab.com/user/project/requirements/>). Not a basis for req42 work.

### Read API, auth, tools

- **REST:** `GET /projects/:id/issues/:iid` returns:
  - `title`, `state`, `type` and `issue_type`;
  - `references.full`;
  - on Premium, an `epic` object.
  - It has no custom status and no task parent (<https://docs.gitlab.com/api/issues/#retrieve-a-project-issue>).
- **REST Epics API:** deprecated since 17.0 (<https://docs.gitlab.com/api/epics/>).
- **REST Work Items API:** `GET /api/v4/{projects|groups}/{id}/-/work_items/{iid}` is beta since 18.10 and behind a flag (OpenAPI at <https://gitlab.com/gitlab-org/gitlab/-/blob/master/doc/api/openapi/openapi_v3.yaml>).
- **GraphQL:**
  - `namespace(fullPath:){ workItem(iid:) }` and `workItemsByReference(contextNamespacePath:, refs:)`; the second resolves short references or URLs.
  - `WorkItem.workItemType`, `state`, `features.hierarchy.parent` and `features.status.status` (<https://docs.gitlab.com/api/graphql/reference/#queryworkitem>, <https://docs.gitlab.com/api/graphql/reference/objects/#workitemwidgethierarchy>).
  - Several fields are still marked Experiment.
- **Auth:** personal, project or group access tokens (`read_api`), OAuth 2.0, `CI_JOB_TOKEN`; public data is readable unauthenticated (<https://docs.gitlab.com/api/rest/authentication/>). GitLab.com allows 60 unauthenticated requests per hour (<https://docs.gitlab.com/user/gitlab_com/rate_limits/>).
- **CLI:**
  - `glab issue view <id|URL> -F json` reads an issue (<https://docs.gitlab.com/cli/issue/view/>).
  - `glab api graphql` runs GraphQL queries (<https://docs.gitlab.com/cli/api/>).
  - `glab work-items` is experimental and has no `view` (<https://docs.gitlab.com/cli/work-items/>).
- **MCP:** the official server sits at `/api/v4/mcp`.
  - GA in 19.5, Free tier since 19.2.
  - Auth: OAuth with dynamic client registration or a fine-grained PAT.
  - Tools include `get_work_item` (by URL or iid), which returns type and parent (<https://docs.gitlab.com/user/model_context_protocol/mcp_server/>, <https://docs.gitlab.com/user/model_context_protocol/mcp_server_tools_work_items/>).

## 3. Jira (Cloud and Data Center)

### Terms

Cloud renamed "issue" to "work item" (2025-02-06) and "project" to "space" (2025). APIs, JSON fields and JQL keep `issue`, `issuetype` and `project`. Data Center has no plans to rename (<https://community.developer.atlassian.com/t/work-is-the-new-collective-term-for-items-tracked-in-jira/88552>).

### URL forms and keys

- **Browse URL:** `https://SITE.atlassian.net/browse/KEY-123` on Cloud, `<base>/browse/KEY-123` on Data Center (example in <https://support.atlassian.com/jira-cloud-administration/docs/edit-a-projects-details/>). No page formally specifies the scheme (unconfirmed). Board URLs carry `selectedIssue=KEY-123` (community sources only, unconfirmed).
- **Custom domains on Cloud:** Premium only. The `atlassian.net` URL redirects (<https://support.atlassian.com/organization-administration/docs/add-a-custom-domain/>). So the host does not identify Jira.
- **Key format:**
  - Cloud: at least 2 characters, an uppercase letter first, then uppercase letters and digits (<https://support.atlassian.com/jira-cloud-administration/docs/edit-a-projects-details/>).
  - Data Center: the default regex is `[A-Z][A-Z]+`; admins may also allow digits and `_` (<https://confluence.atlassian.com/adminjiraserver/changing-the-project-key-format-938847081.html>).
  - A parser accepts `[A-Z][A-Z0-9_]+-\d+`.
- **Keys change when an item moves or a project is renamed.** Old keys still resolve: `GET /issue/{issueIdOrKey}` does "a case-insensitive search and check for moved issues" and returns the current key, without a redirect (Cloud v3 OpenAPI <https://developer.atlassian.com/cloud/jira/platform/swagger-v3.v3.json>; DC <https://docs.atlassian.com/software/jira/docs/api/REST/9.17.0/>).

### Short references

- **The key itself.** `KEY-123` is the short reference and must be uppercase (<https://support.atlassian.com/jira-software-cloud/docs/reference-issues-in-your-development-work/>).
- **Data Center** renders keys in text fields as links (<https://support.atlassian.com/jira/kb/how-to-disable-jira-issue-key-being-converted-to-issue-link-when-used-in-comments-descriptions/>).
- **Cloud** turns typed keys into Smart Links. Only the public tracker says so, not the docs (unconfirmed: <https://jira.atlassian.com/browse/JRACLOUD-99455>).
- **Outside Jira:** GitHub custom autolinks and the GitLab Jira integration link keys (section 1, section 2).

### Hierarchy

- **Cloud levels:** Epic is level 1, standard types (Story, Task, Bug) level 0, Subtask level -1. Premium and Enterprise can add levels above Epic. Changing the hierarchy breaks parent links (<https://support.atlassian.com/jira-cloud-administration/docs/configure-the-issue-type-hierarchy/>, <https://support.atlassian.com/jira-software-cloud/docs/configure-custom-hierarchy-levels-in-advanced-roadmaps/>).
  - API: `issuetype.hierarchyLevel` (Cloud v3 OpenAPI, above).
- **Cloud uses one `parent` field.** The *Epic Link* and *Parent Link* fields were deprecated in the REST API in favour of `parent` (deadline 2022-11-30); Data Center is not affected (<https://community.developer.atlassian.com/t/deprecation-of-the-epic-link-parent-link-and-other-related-fields-in-rest-apis-and-webhooks/54048>).
- **Data Center keeps three links:**
  - `parent`, for sub-tasks only;
  - *Epic Link*, a custom field whose id differs per instance (<https://support.atlassian.com/jira/kb/update-epic-link-via-rest-api/>);
  - *Parent Link*, for levels above Epic, bundled from Advanced Roadmaps since 8.15 (<https://confluence.atlassian.com/roadmaps-kb/how-to-properly-configure-the-parent-link-field-on-screens-in-jira-data-center-1295682320.html>).
  - The issue type has only `subtask: boolean`, no level.
  - The request to unify them was closed "Not a bug" (<https://jira.atlassian.com/browse/JPOSERVER-4430>).
- **Issue links** (blocks, relates, and so on) are typed per site and are not hierarchy. Read the site's `issueLinkType`; "is implemented by" is not guaranteed (Cloud v3 OpenAPI).

### Read API, auth, tools

- **Cloud REST:** `GET /rest/api/3/issue/{key}?fields=summary,issuetype,status,parent`.
  - Status category: `status.statusCategory.key`.
  - Can be accessed anonymously when *Browse projects* allows it.
  - Scope: `read:jira-work` (Cloud v3 OpenAPI).
- **Data Center REST:** `GET /rest/api/2/issue/{key}`, plus the *Epic Link* and *Parent Link* custom field ids from `GET /rest/api/2/field` (<https://docs.atlassian.com/software/jira/docs/api/REST/9.17.0/>).
- **Agile REST:** `GET /rest/agile/1.0/issue/{key}` returns sprint and epic. Cloud epic endpoints are being retired (<https://developer.atlassian.com/cloud/jira/software/rest/api-group-epic/>).
- **Auth, Cloud:**
  - Basic auth with `email:api_token` (<https://developer.atlassian.com/cloud/jira/platform/basic-auth-for-rest-apis/>).
  - Scoped API tokens, called through `https://api.atlassian.com/ex/jira/{cloudId}`, expiring after 1–365 days (<https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/>).
  - OAuth 2.0 3LO through the same gateway (<https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/>).
- **Auth, Data Center:** personal access tokens as Bearer, since 8.14 (<https://confluence.atlassian.com/enterprise/using-personal-access-tokens-1026032365.html>).
- **CLI:**
  - `acli jira workitem view KEY-1 --json --fields …`, Cloud (<https://developer.atlassian.com/cloud/acli/reference/commands/jira-workitem-view/>).
  - `jira issue view KEY-1 --raw` (ankitpokhrel/jira-cli), Cloud and Data Center (<https://github.com/ankitpokhrel/jira-cli>).
- **MCP:**
  - **Atlassian Rovo MCP Server:**
    - GA 2026-02-04 at `https://mcp.atlassian.com/v2/mcp`;
    - OAuth 2.1 or an API token;
    - Cloud only, inferred because the docs never mention Data Center;
    - tool `getJiraIssue` (<https://www.atlassian.com/blog/announcements/atlassian-rovo-mcp-ga>, <https://support.atlassian.com/atlassian-rovo-mcp-server/docs/supported-tools/>).
  - **Community `sooperset/mcp-atlassian`:** covers Data Center 8.14+ (<https://github.com/sooperset/mcp-atlassian>).

## 4. Azure DevOps Boards (Services and Server)

### URL forms and ids

- **Ids are unique per organization (Services) or collection (Server)**, not per project (<https://learn.microsoft.com/en-us/azure/devops/boards/work-items/about-work-items?view=azure-devops>).
- **Web URL:** `https://dev.azure.com/{org}/{project}/_workitems/edit/{id}`. Any valid project name in the organization opens the item (<https://learn.microsoft.com/en-us/azure/devops/organizations/projects/rename-project?view=azure-devops>).
- **REST URL:** the self link carries no project: `https://dev.azure.com/{org}/_apis/wit/workItems/{id}` (<https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/work-items/get-work-item?view=azure-devops-rest-7.1>). Relation URLs carry a project GUID (<https://learn.microsoft.com/en-us/azure/devops/boards/backlogs/add-link?view=azure-devops>).
- **Server:** `https://{server}/{collection}/{project}/_apis/wit/workitems/{id}` (<https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/work-items/get-work-item?view=azure-devops-server-rest-7.1>). The web edit path on Server is unconfirmed.
- **Legacy `{org}.visualstudio.com`:** still works (<https://learn.microsoft.com/en-us/azure/devops/release-notes/2018/sep-10-azure-devops-launch>).

### Short references

- **`#ID` inside Azure DevOps** links a work item in Markdown: in PRs, README and wiki files, the Discussion field and widgets. `\#` escapes it (<https://learn.microsoft.com/en-us/azure/devops/project/wiki/markdown-guidance>). `!` links a PR (<https://learn.microsoft.com/en-us/azure/devops/boards/work-items/about-work-items?view=azure-devops>).
- **`#35` in an Azure Repos commit message** links commit and work item (<https://learn.microsoft.com/en-us/azure/devops/boards/backlogs/add-link?view=azure-devops>).
- **`AB#ID` on GitHub**, through the Azure Boards app (<https://learn.microsoft.com/en-us/azure/devops/boards/github/link-to-from-github>):
  - It links only in commit messages, PR descriptions and issue descriptions, not in comments or PR titles.
  - `Fixes AB#123` changes the item's state.
  - A repository should be connected to a single organization.
  - The mapping `AB#` → organization lives in the app's connection, not in the text.

### Hierarchy

| Process | Levels | Default states |
|---|---|---|
| Basic | Epic > Issue > Task | To Do, Doing, Done |
| Agile | Epic > Feature > User Story > Task | New, Active, Resolved, Closed, Removed |
| Scrum | Epic > Feature > Product Backlog Item > Task | New, Approved, Committed, Done, Removed |
| CMMI | Epic > Feature > **Requirement** > Task | Proposed, Active, Resolved, Closed |

Sources: <https://learn.microsoft.com/en-us/azure/devops/boards/work-items/guidance/choose-process>, <https://learn.microsoft.com/en-us/azure/devops/boards/work-items/about-work-items?view=azure-devops>.

- **Custom backlog levels:** an inherited process allows up to five portfolio backlogs. New levels go on top only, and each type sits on one level (<https://learn.microsoft.com/en-us/azure/devops/organizations/settings/work/customize-process-backlogs-boards?view=azure-devops>).
- **Parent/Child links:** `System.LinkTypes.Hierarchy-Forward`/`-Reverse`, "A work item can have only one Parent". Other links: Related, Predecessor/Successor, Tested By, Duplicate, and Affects (CMMI only). Remote links across organizations exist on Services only (<https://learn.microsoft.com/en-us/azure/devops/boards/queries/link-type-reference>).
  - The field `System.Parent` holds the parent id (<https://learn.microsoft.com/en-us/azure/devops/boards/queries/linking-attachments?view=azure-devops>).
- **State categories:** Proposed, In Progress, Resolved, Completed and Removed (<https://learn.microsoft.com/en-us/azure/devops/boards/work-items/workflow-and-state-categories>).

### Read API, auth, tools

- **One item:** `GET https://dev.azure.com/{org}/_apis/wit/workitems/{id}?fields=System.Title,System.WorkItemType,System.State,System.Parent&api-version=7.1`. The project segment is optional, the scope is `vso.work`, and `$expand=relations` gives the `Hierarchy-Reverse` link (<https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/work-items/get-work-item?view=azure-devops-rest-7.1>).
- **Batch:** `workitemsbatch` reads up to 200 ids (<https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/work-items/get-work-items-batch?view=azure-devops-rest-7.1>).
- **Auth:**
  - Microsoft recommends Entra ID: MSAL, device code, managed identity or service principal. Entra and OAuth are Services only. Server uses PATs or Windows auth (<https://learn.microsoft.com/en-us/azure/devops/integrate/get-started/authentication/authentication-guidance>).
  - PATs are sent as Basic `:{PAT}`.
  - Global PATs are being retired. Sources give two dates, 2026-12-01 and 2027-01-27; the later one is newer (<https://devblogs.microsoft.com/devops/reducing-pat-usage-across-azure-devops/>).
  - Azure DevOps OAuth is "scheduled for removal in 2026" (<https://learn.microsoft.com/en-us/azure/devops/integrate/get-started/authentication/azure-devops-oauth?view=azure-devops>).
- **No anonymous reads:** public projects are being retired (<https://learn.microsoft.com/en-us/azure/devops/organizations/projects/public-projects-retirement>).
- **CLI:** `az boards work-item show --id N --expand relations` has no `--project` flag. It does not support Server (<https://learn.microsoft.com/en-us/cli/azure/boards/work-item?view=azure-cli-latest>).
- **MCP:**
  - **Remote server:** `https://mcp.dev.azure.com/{org}`, in preview, Entra only, read-only mode through a header. Claude Code needs its own Entra app registration (<https://learn.microsoft.com/en-us/azure/devops/mcp-server/remote-mcp-server>).
  - **Local server:** `npx @azure-devops/mcp {org}`.
  - **Tools:** `wit_work_item` with action `get` or `get_batch` (<https://github.com/microsoft/azure-devops-mcp/blob/main/docs/TOOLSET.md>).
  - **Server:** support is undocumented.

## 5. OpenProject

### URL forms and ids

- **Numeric ids are global per instance** (<https://www.openproject.org/docs/system-admin-guide/manage-work-packages/work-package-identifiers/>).
- **UI routes [source]** (<https://github.com/opf/openproject/blob/release/18.0/config/routes.rb>):
  - `/work_packages/{id}` and `/projects/{project}/work_packages/{id}`;
  - `/work_packages/details/{id}`;
  - short `/wp/{id}`, which redirects.
- **API:** `/api/v3/work_packages/{id}` (<https://www.openproject.org/docs/api/endpoints/work-packages/>).
- **Semantic identifiers `PROJ-42`** were added in 17.5 (2026-06-10) as Beta (<https://www.openproject.org/docs/release-notes/17/17-5-0/>):
  - An admin switches them on for the whole instance, and can switch them back.
  - An item that moves to another project gets a new id. Old ids and numeric URLs keep resolving (identifier guide above).
  - 18.0 lets the APIv3 `id` filter take semantic ids (<https://www.openproject.org/docs/release-notes/18-0-0/>).
  - **[source]** UI routes accept `\d+|[A-Z][A-Z0-9_]*-\d+`; APIv3 self links stay numeric (<https://github.com/opf/openproject/blob/dev/app/models/work_package/semantic_identifier.rb>).

### Short references

- **OpenProject rich text** (<https://www.openproject.org/docs/user-guide/wysiwyg/>):
  - `#12` gives a link, `##12` adds subject and type, `###12` adds subject, type and status;
  - `!#12` escapes;
  - in semantic mode, `#PROJ-7` [source].
- **GitHub integration:** a work package URL or `OP#87` in a PR description or comment links. A commit message alone does not (<https://www.openproject.org/docs/system-admin-guide/integrations/github-integration/>).
- **GitLab integration:** `OP#388` links in:
  - MR title, description or comments;
  - issues;
  - commits;
  - branch names (<https://www.openproject.org/docs/system-admin-guide/integrations/gitlab-integration/>).

### Hierarchy

- **Default seed types [source]:** Task, Milestone, Summary task, Feature, Epic, User story and Bug (<https://github.com/opf/openproject/blob/dev/app/seeders/standard.yml>). Types are configurable per instance and enabled per project. 18.0 adds per-project type variants (<https://www.openproject.org/docs/system-admin-guide/manage-work-packages/work-package-types/>).
- **Parent/child** is a separate hierarchy, not a relation. Each item has one parent (<https://www.openproject.org/docs/user-guide/work-packages/work-package-relations-hierarchies/>).
  - **[source]** A parent cannot be a milestone or a descendant. It must be in the same project unless cross-project relations are on. Any other type may be a parent (<https://github.com/opf/openproject/blob/release/18.0/app/contracts/work_packages/base_contract.rb>).
- **Relations:** relates, duplicates, blocks, precedes/follows, includes/part of, requires/required (<https://www.openproject.org/docs/api/endpoints/relations/>).
- **Statuses** are configurable per type workflow. 18.0 adds the categories To-do, In progress and Closed (18.0 release notes, above).
- **No requirements module** was found; this absence is unconfirmed.

### Read API, auth, tools

- **One item:** `GET /api/v3/work_packages/{id or PROJ-42}` returns HAL with:
  - `subject` and `displayId`;
  - `_links.type.title` and `_links.status.title`;
  - `_links.parent`, `_links.ancestors` and `_links.children` (<https://www.openproject.org/docs/api/endpoints/work-packages/>).
  - **[source]** `{id}` accepts the semantic form (<https://github.com/opf/openproject/blob/release/18.0/lib/api/v3/work_packages/work_packages_api.rb>).
- **Auth:** an API token as Bearer, or Basic with the user `apikey`; OAuth2; OIDC JWT with scope `api_v3`. Anonymous reads have the anonymous user's permissions (<https://www.openproject.org/docs/api/introduction/>).
- **MCP:** official, at `https://HOST/mcp`. Auth is an API token or OAuth with scope `mcp`. It has 16 read tools (<https://www.openproject.org/docs/system-admin-guide/integrations/mcp-server/>).
  - Introduced in 17.2 as an Enterprise add-on (<https://www.openproject.org/blog/openproject-17-2-0-released/>).
  - Community edition since 18.0.
- **CLI:** `opf/openproject-cli` (`op`) is unsupported and unstable (<https://github.com/opf/openproject-cli>, <https://www.openproject.org/blog/passion-project-openproject-cli/>).

## 6. Comparison

| | GitHub | GitLab | Jira Cloud / DC | Azure DevOps | OpenProject |
|---|---|---|---|---|---|
| **Id scope** | number per repo; issues and PRs share it | iid per project; epics per group | key `PROJECT-n` per site | number per organization or collection | number per instance; optional `PROJ-n` |
| **Canonical URL** | `/{owner}/{repo}/issues/{n}` | `/{ns}/-/work_items/{iid}`, `/groups/{g}/-/work_items/{iid}` | `/browse/{KEY-n}` | `/{org}/{project}/_workitems/edit/{id}` (project optional in REST) | `/work_packages/{id}` |
| **Own short forms** | `#n`, `GH-n`, `owner/repo#n` | `#n`, `GL-n`, `ns/proj#n`, `&n`, `group&n`, `[work_item:…]`, `[epic:…]` | `KEY-n` | `#n`, `!n` (PR) | `#n`, `##n`, `###n`, `#PROJ-n` |
| **Form other platforms use for it** | GitHub autolinks for others' keys | — | GitHub autolink, GitLab Jira integration | `AB#n` (from GitHub) | `OP#n` (from GitHub and GitLab) |
| **Short refs link in committed .md?** | no (conversations only) | yes (against the file's project) | n/a | yes, in Azure Repos wiki and README | n/a |
| **Base URL needed** | github.com, GHES or ghe.com host | any host plus relative root | any host (custom domains, DC) | dev.azure.com, visualstudio.com or Server | any host |
| **Hierarchy** | sub-issues (8 levels, 100 per parent) plus org issue types | typed work items: Epic > Issue > Task; multi-level epics Ultimate | levels: Epic 1, standard 0, Subtask -1; more on Premium; DC: Epic Link and Parent Link | process: Epic > Feature > Story / PBI / Requirement / Issue > Task; 5 portfolio levels | any non-milestone type as parent; seed Epic, Feature, User story, Task |
| **Epic native?** | no (custom type) | yes (Premium) | yes | yes | yes in the seed (a type) |
| **Requirement type** | no | `REQUIREMENT` (legacy, Ultimate) | no (custom type) | CMMI `Requirement` | no |
| **Status** | open/closed plus reason; project Status field | open/closed; Status field on Premium | `status` plus `statusCategory` | `System.State` plus state category | `status` plus category (18.0) |
| **Read one item** | REST `issues/{n}`, `…/parent`; GraphQL `Issue.parent` | GraphQL `workItemsByReference`, `namespace.workItem` | Cloud `/rest/api/3/issue/{key}`; DC `/rest/api/2/issue/{key}` plus custom fields | `_apis/wit/workitems/{id}?$expand=relations` | `/api/v3/work_packages/{id}` |
| **Auth** | fine-grained PAT (Issues read), App, OAuth; anonymous for public | PAT (`read_api`), OAuth, job token; anonymous for public | Cloud: email plus API token, scoped token, OAuth 3LO; DC: PAT Bearer | Entra ID (Services), PAT (Services and Server) | API token, OAuth2, OIDC; anonymous if allowed |
| **CLI** | `gh issue view --json parent,issueType` | `glab issue view -F json`, `glab api graphql` | `acli` (Cloud), `jira-cli` (both) | `az boards work-item show` (Services) | `op` (unsupported) |
| **Official MCP** | github-mcp-server, remote and local | `/api/v4/mcp` (GA 19.5, Free) | Rovo MCP (Cloud) | remote (preview) and local | `/mcp` (Community 18.0) |

## 7. What today's design covers and what it misses

Today the Setup record holds `trackers`, a map from a short-reference prefix to a URL pattern with `{id}`.
- A *Work items* entry is a full URL, or a prefix the map names followed by an id.
- CR-LNK-10 checks that rule offline, and the longest matching prefix wins.
- A skill with a tracker connector may look items up read-only (`documentation-structure.md` §2 and *Chapter 9 ADR*; `check-rules.md` CR-LNK-10).

The map has these gaps against the facts above:

1. **No platform kind.** `"#"` → `https://github.com/o/r/issues/{id}` and `"#"` → `https://gitlab.com/g/p/-/work_items/{id}` have the same key. Only the URL host hints at the platform, and hosts are arbitrary on GHES, self-managed GitLab, Jira Data Center and custom domains, Azure DevOps Server and OpenProject. A skill that wants to read an item cannot pick the reader (`gh`, `glab`, `acli`, `az`, REST shape) from the record.
2. **One `#` per unit.** A unit whose code is on GitHub and whose backlog is in Azure DevOps or OpenProject has two `#` namespaces. The map can hold `#` only once. The platforms themselves solve this with distinct prefixes when crossing tools: `AB#`, `OP#`, `GH-`, `GL-`, `JIRA#`.
3. **Forms that carry their own scope.** `owner/repo#12`, `group/project#12`, `group&5` and `[work_item:ns/p/1]` put the repository or group inside the reference. A fixed `{id}` slot cannot place it in the URL. The pattern needs more placeholders, such as `{repo}`, or a grammar per platform.
4. **Jira projects.** Each Jira project key needs its own entry (`SHOP-`, `PAY-`, …) even though they all live on one site with one URL pattern `/browse/{key}`. Big projects have dozens of keys.
5. **Relative meaning.** On GitLab, `#12` in a committed page resolves against the project the file lives in, and on GitHub it does not link at all in files. A System documentation and its Subsystem documentations sit in different repositories, so an inherited `"#"` entry (Effective trackers) points every subsystem at the system's repository. That is right only if the backlog really is shared.
6. **Readers see dead text on GitHub.** A short reference in a committed page is not a link on github.com, or on any site the companion's Antora or plain build produces. The reader of the documentation gets the link only if the skill writes it as a Markdown or AsciiDoc link with the short reference as its text.
7. **Ids that change.** Jira keys and OpenProject semantic ids change when an item moves. The old ones keep resolving through the API but would look stale. Stable ids exist: Jira `id`, OpenProject numeric id, GitHub node id.
8. **Hierarchy and type.** The map says nothing about which of a tracker's types is an epic, a feature or a story. req42's split (epics and features in the requirements document, stories in the backlog) and a later software factory need that mapping. Platform vocabularies differ: Jira `hierarchyLevel`, Azure DevOps process and backlog level, GitHub issue type names, GitLab work item type, OpenProject type names.
9. **Auth.** Correctly, the record holds no credentials. But nothing says how a skill reaches a tracker: through an MCP connector, a CLI or REST with a token from an environment variable.

## 8. What the companion needs beyond `trackers`: options

These are options for the map's design session (#60, #61), not decisions. They can be combined.

### Option A: keep the map, add a kind and a base per entry

```yaml
trackers:
  "SHOP-": { kind: jira, url: https://shop.atlassian.net/browse/SHOP-{id} }
  "#":     { kind: gitlab, url: https://gitlab.example.com/shop/app/-/work_items/{id} }
  "AB#":   { kind: azure-devops, url: https://dev.azure.com/shop/_workitems/edit/{id} }
```

The plain string value stays valid and means "kind unknown, link only".

- **Pros:**
  - smallest change, and CR-LNK-10 stays as it is;
  - a skill knows which reader to use.
- **Cons:**
  - gaps 3, 4 and 8 remain;
  - one entry per Jira project key.

### Option B: named trackers plus reference forms per kind

```yaml
trackers:
  backlog:
    kind: jira               # github | gitlab | jira | azure-devops | openproject | generic
    base: https://shop.atlassian.net
    deployment: cloud        # cloud | data-center (Jira); services | server (ADO)
    refs: ["{key}-{n}"]      # all project keys on this site
  code:
    kind: github
    base: https://github.com
    scope: shop/app          # repo; GitLab: group or project path; ADO: org[/project]; OP: none
    refs: ["GH-{n}", "{owner}/{repo}#{n}"]
    default: false           # bare "#" not claimed
```

- **How it works:**
  - The companion knows each kind's URL template and reference grammar: `owner/repo#n`, `ns/proj#n`, `group&n`, `KEY-n`, `AB#n`, `OP#n`, `#PROJ-n`.
  - The record names the tracker, its base and scope, and which forms it claims.
  - At most one tracker may claim bare `#`.
- **Pros:**
  - covers gaps 1 to 5;
  - one entry per Jira site;
  - reads the same way for all five platforms;
  - `generic` keeps today's pattern behaviour for any other tracker.
- **Cons:**
  - the companion ships and maintains a grammar per platform;
  - a schema change to `trackers` (version bump or two accepted shapes).

### Option C: full URLs in documents, trackers only as connections

*Work items* always holds a link. A short reference is only the link text, as in `[SHOP-12](https://…/browse/SHOP-12)`. Skills turn typed short references into links when they write.

The record's `trackers` becomes a list of connections (kind, base, scope) used for:
- recognising which tracker a URL belongs to;
- reading items;
- turning typed short references into links.

CR-LNK-10 shrinks to "a link", plus optionally "to a known tracker base".

- **Pros:**
  - every reader gets a working link on every renderer (gap 6);
  - no ambiguity in the document;
  - matches GitHub's and GitLab's own advice (a full URL always works and renders as the short form).
- **Cons:**
  - more text in tables;
  - a moved Jira key leaves a stale but working URL (gap 7 stays, harmless);
  - existing short-reference entries need rewriting.

### Option D: a companion reference syntax

A companion-owned, platform-neutral syntax such as `jira:SHOP-12`, `gh:shop/app#12` or `ado:4711`, modelled on GitLab's `[work_item:ns/p/1]`. The record maps the scheme names (`jira`, `gh`) to trackers as in B.

- **Pros:**
  - unambiguous, short and machine-readable;
  - a software factory parses one grammar.
- **Cons:**
  - not a platform's own syntax, so it never autolinks anywhere, and humans must learn it;
  - the link problem of C still applies unless skills also write links.

### Orthogonal additions (any option)

- **Type → level map per tracker** (gap 8), for req42 traceability:

  ```yaml
  levels: { epic: [Epic], feature: [Feature, "Product Backlog Item"], story: [Story, "User Story"], task: [Task, Sub-task] }
  ```

  - **Defaults per kind** could ship with the companion: Jira hierarchyLevel 1 = epic; the Azure DevOps process levels; the OpenProject seed types; GitLab Epic/Issue/Task; GitHub issue types named Epic or Feature, if present.
  - **Reads only.** The companion would only read these levels; the tracker stays the owner.
- **Stable id beside the display key (gap 7).** A Work items entry could keep the stable id as well as the key. A skill-side read would refresh a renamed key, offered to the user and never done silently. The check keeps calling no tracker.
- **Access is the skill's concern and is not recorded.** A reader order per kind:
  1. an installed MCP connector (GitHub, GitLab, Atlassian Rovo for Jira Cloud, Azure DevOps, OpenProject);
  2. the platform CLI, if logged in (`gh`, `glab`, `acli` or `jira-cli`, `az boards`);
  3. REST with a token from an environment variable the user names.

  The record and `arc42.local.yml` hold no secrets. Jira Data Center has no official MCP server or CLI, so it needs either REST plus the custom field lookup or the community `mcp-atlassian`.
- **Inheritance.** If trackers are named (B, C), a Subsystem documentation can inherit the system's Jira site but have its own code repository. Override per tracker name instead of per prefix.

### Observations for the map

- **Hierarchy vocabulary.** Azure DevOps CMMI has a native `Requirement` type and GitLab has a legacy `REQUIREMENT` type. The other platforms model requirements as custom types. A req42 integration should not rely on any platform's requirement type.
- **Ambiguous `#`.** Four platforms read `#n` as their own. Whichever option is chosen, a bare `#` needs one explicit owner per unit, or none.
- **Reading a whole hierarchy.** A later software factory needs parent chains: the epic → feature → story path. Every platform can read one with one call per level:
  - GitHub `parent`;
  - GitLab `hierarchy.ancestors`;
  - Jira Cloud `parent`;
  - Azure DevOps `System.Parent`;
  - OpenProject `_links.ancestors`.

  Jira Data Center is the exception: it needs three fields and a field-id lookup.
