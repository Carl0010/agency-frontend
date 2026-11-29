# Sidebar and page responsibilities

Member routes (`/w/[workspaceId]/*`; a legacy `/w/<slug>/*` link resolves and is replaced by the id) use two navigation levels: a **56px icon module
rail on the far left**, followed by the existing **256px contextual sidebar**.
A 56px app bar spans the full viewport above both levels.
The guest portal keeps its separate navigation and imports none of this shell.

## Ownership

| Surface | Responsibility | Contents |
| --- | --- | --- |
| Module rail | Switch high-level areas | Projects, Inbox with live unread count, Teams, and Admin console for workspace owners and admins. Each entry is an icon with its short name under it (Projects, Inbox, Teams, Admin) |
| Sidebar identity | Identify workspace and selected module | Workspace name and current module label |
| App bar | Global actions and navigation visibility | Centered 44px search palette trigger, hamburger, Agency home. No theme switch |
| My tasks (in the Projects sidebar) | The person's private board of assigned cards | The first link in the Projects sidebar, as in Asana, with a folder-and-person icon (never a tick); `/my-tasks` belongs to the Projects module. The page is a private board: Recently assigned, Do today, Do next week, Do later, plus sections the person adds, renames, orders and deletes (Recently assigned can't be deleted). Kanban, List and Calendar views, board filters without Assignee, and Show completed for the last 7 days. No sharing, members, archive or icon. `/my-work` links redirect here |
| Projects sidebar | Jump to My tasks or a project | My tasks, then the Projects link (to the overview) and add button, then Starred, then Recent (the rest, most recently opened first, kept per browser). Per-project menu. No team groups, import or nested sections |
| Inbox sidebar | Browse activity and configure delivery | All notifications and a link to notification preferences (Your settings) |
| Teams sidebar | Browse teams | All teams, then Your teams and Other teams (active teams only) |
| Admin console sidebar | Manage the organization | Organization: Members, Teams (create, archive), owner-only Billing |
| Your settings sidebar | The person's own settings | Notifications, Appearance; Profile and Language shown as "Soon" ([handoff](handoffs/PERSONAL_SETTINGS.md)) |
| Sidebar footer | Resume setup, understand trial status, account actions | Setup progress, trial link, and the account menu: user identity/role opening Your settings and Log out |
| Project/page header | Describe and act on the current view | Project title, Board/Shared/internal Team tabs, sharing, collaborators, archive; page-specific primary actions |
| Content toolbars | Manipulate the current content | Kanban/List presentation, card filters, list selection, message/thread controls |
| Persistent content banners | Show urgent state and recovery actions | Read-only/payment warnings and exports; push permission explanation |

The module rail is global navigation. The neighboring sidebar shows only the
selected module's destinations. Do not duplicate all workspace settings inside
the Projects sidebar or nest Board/Shared/Team under projects in the sidebar; those are tabs in the project header. Page actions
remain local: card creation, dragging, message composition, sharing and
destructive operations belong beside the content they affect.

## Module destinations

- **Projects** opens the projects overview. Project boards, cards, Shared channel,
  internal Team, import and global search results belong to this module.
- **Inbox** opens workspace activity, retaining its live unread badge across
  all member screens. Its notification preferences link opens Your settings.
- **Teams** (`/teams`, `/teams/:teamId`) shows teams only: a directory of the workspace's
  active teams, yours first, and each team's page (Overview, Projects, and Settings for
  the people who manage that team). No creating, archiving or workspace member management here.
- **Admin console** (`/settings/*`) appears in the rail for workspace owners and admins only.
  Its sidebar has one group, **Organization**: Members (invite, roles, seats), Teams
  (create, archive/restore, open a team under `/settings/teams/:teamId`) and owner-only
  Billing. Hiding the entry is not access control; the API still decides every action.
- **Your settings** (`/me/*`) has no rail entry: it opens from the account menu (the
  user row in the sidebar footer). Log out lives in that menu too, never in plain sight.
  Notification preferences are personal, so they live here; `/settings/notifications`
  redirects. Appearance sets Match system / Light / Dark for this browser. The guest
  portal's header avatar opens the same menu with Log out only.

Module selection comes from the current URL, including direct links, reloads
and browser history. It is not a second copy of router state or server data.

## Responsive behavior

- At 1024px and above, the 56px rail and 256px sidebar are adjacent and fill the
  remaining height below the app bar. The content begins after 312px of navigation.
  The hamburger collapses/reopens the 256px sidebar while retaining the module rail;
  the content gains that space. This visibility persists during member-route navigation.
- At 1024px and above, the app bar and the rail share one surface with no border between
  them, an L-shaped frame. The sidebar and content sit inside it as one panel whose top-left
  corner is rounded (`.workspace-frame`); that edge is an overlay, so it adds no width. The
  hamburger is a 44px target centred on the rail's icon column.
- Each navigation area's middle scrolls independently. Workspace identity and
  account/status footer remain accessible. Long names truncate.
- Below 1024px, **Open navigation** opens one native modal drawer up to 320px
  wide. It contains the same 56px rail and a flexible contextual sidebar. Both
  navigation levels leave the board's normal mobile work area available when closed.
- The drawer contains keyboard focus and makes background content inert.
  Escape, close, backdrop click, selecting a destination and resizing to desktop
  close it. Route changes finish closing the old drawer before it can be reopened.
  Closing restores focus to the opener when it still exists.
- Module destinations close the mobile drawer just like other destinations;
  reopening shows the selected module's links. Search is in the app bar, never the sidebar.
  Ctrl/Cmd K from the drawer closes navigation before the palette opens. Rail entries have
  44px icon targets, accessible names, title tooltips and visible focus/selection states.
- Mobile still shows one board list at a time below 640px. Navigation does not
  replace that content control or alter drag-and-drop behavior.

## Active and unread states

The selected module uses `aria-current="location"` in the rail. Use
`aria-current="page"` for the selected destination in the contextual sidebar. The current project
uses `aria-current="location"` in the sidebar. The project header tabs mark the
current section with `aria-current="page"`; card routes and additional boards keep
Board selected. The Team tab keeps its lock icon and an **Internal** label for screen readers.

Project and channel unread dots are live. `WorkspaceShell` owns one
`useWorkspaceChannels` subscription and passes data into both navigation
presentations. Do not mount that mutating event subscription separately in
desktop/mobile lists, which would double-count incoming activity.
Creating a project and finishing an import invalidate both project and channel
queries, so the persistent sidebar discovers new destinations without a reload.

## Card inspector

Opening a member card from a board uses a non-modal right drawer in the board's
persistent board layout. The URL identifies the card and its presentation.

- At 768px and above, the board and drawer share the available work area. The
  drawer is 448px wide, 512px from 1280px, and 576px from 1536px. The board's
  lists remain horizontally scrollable beside it; there is no backdrop, page
  scroll lock or focus trap. Clicking another tile switches the inspector.
- Below 768px, the card opens as a bottom sheet that slides up over the work area
  below workspace navigation: rounded top corners, a grab handle, and a dimmed
  strip of board above it. Tapping that strip or dragging the sheet down by its
  header closes it. The board stays painted under the sheet while it slides, and
  becomes `visibility: hidden` (out of keyboard order) only once covered; it is
  visible again the moment the sheet starts to close, so no frame is blank.
  Workspace navigation remains available.
- The drawer owns card editing and an independent content scroll area. Its
  header keeps Close, Open card as full page, and desktop Focus board available.
  The selected tile has an expanded state and a visible outline.
- Opening focuses the drawer; closing returns focus to the selected tile when
  focus is still in the drawer. Navigation through the board must not have its
  focus stolen. Tab can leave the drawer normally. Escape inside the drawer
  closes it unless an inline editor or popover consumes the key. Board controls
  retain their own Escape behavior.
- Closing returns to the board with the current filters. Browser Back/Forward
  dismiss/reopen the inspector. Reloading or opening a direct card URL keeps
  the drawer unless `full=true` is set. `full=false` also explicitly selects the drawer.
  The top-right **Open card as full page** control sets `full=true`; the full-page
  Back to board link removes that flag and retains filters and presentation.
  Clicking an already-open card does nothing, including keyboard activation; modified
  link clicks still open a separate tab normally.
- Card switches remount card-specific editors and reset inspector scrolling.
  Description drafts retain their existing per-card local-storage keys.
- A loading or unavailable card stays inside the drawer, with Close and the
  board still available. Existing API failures and permissions are preserved.

`components/card/card-drawer.tsx` owns inspector behavior and chrome.
`components/card/card-detail.tsx` owns card content, with compact drawer and
full-page layouts. Keep member drawer code outside the guest portal tree.

## Implementation

- `components/navigation/workspace-shell.tsx`: workspace data/subscription,
  adjacent navigation levels, responsive shell, global app bar and sidebar/drawer visibility.
- `components/navigation/module-rail.tsx`: high-level module links.
- `components/navigation/workspace-modules.ts`: module labels and URL classification.
- `components/navigation/workspace-sidebar.tsx`: navigation sections, current
  project destinations and account footer. Projects share the existing TanStack
  query key; loading, failure/retry and empty states are explicit.
- `components/navigation/navigation-drawer.tsx`: native modal lifecycle, focus,
  background scroll containment and viewport cleanup.
- `components/project-chrome.tsx`: local project actions only.

Keep server state in TanStack Query. Sidebar/drawer visibility and browser theme preference are local UI state.
Existing API authorization remains authoritative. Billing navigation and plan
details stay owner-only; do not infer extra permissions from visible links.

## Panel motion

The desktop sidebar and card inspector resize their reserved space with the shared
`--duration-panel` (220ms) and `--ease-ui` tokens. Their content keeps a stable
width while sliding, so text does not repeatedly wrap during the transition.
Rapid sidebar toggles reverse the current transition. Collapsed navigation is
inert and hidden from assistive technology immediately.

Mobile navigation uses native dialog display/overlay transitions for its slide
and backdrop fade. Closing releases modal focus and scroll containment without
waiting for the visual exit; this keeps the search shortcut responsive. Browsers
without discrete-transition support retain immediate native dismissal.

The board layout owns both the stable board and `CardDrawerHost`; the card route registers the
current card with it. This retains the inspector through closing transitions,
including browser Back, without retaining a stale route tree. Exiting content is
inert and hidden from assistive technology; focus returns to the board at the
start of closing. Card switches update the open inspector without replaying its
entrance. Once its own width/slide transitions finish, card content unmounts.
Navigation away from the board disposes the entire inspector normally.

Reduced-motion preferences remove the visible travel in every panel. This panel
resize is the specific exception to the general rule against animating content
layout; do not add layout animations to board cards or unrelated page content.
`e2e/panel-motion.spec.ts` uses presentation fixtures to check intermediate sizes,
rapid reversal, history, focus, mobile search handoff and reduced motion. It does
not verify compatibility with the pending backend contract upgrade.

## Verification

`e2e/navigation.spec.ts` covers the exact 56px rail width, module switching,
contextual destination ownership, active states, local
sharing, mobile focus containment/restoration, dismissal, search handoff and
viewport changes. Existing guest, onboarding, chat and board journeys exercise
their unchanged workflows. `e2e/card-drawer.spec.ts` verifies board interaction,
card switching and drafts, filters, focus, mobile layout, history, direct links
and unavailable-card recovery. `portal-bundle.spec.ts` explicitly forbids the entire
member navigation directory in the guest portal's transitive import graph.

## Project actions

The Projects heading has an Add project button and no outbound arrow;
the Projects overview link above already owns that destination. The current project
expands automatically without a decorative chevron. Its native creation dialog creates
through the existing API and navigates to the returned default board. A separate
menu beside each project contains Star, Edit project and Copy project link; menus never
repeat the project name as a title and never offer Open board (the project link opens it).
The menu is never nested inside the project link. The editor supports project name,
eight server-defined colors and a predefined icon picker. Creation also shows team selection. Create/edit failures
stay visible and preserve form input. The API decides authorization and billing.

Saved icons and personal stars use the live API; see
[the personalization record](handoffs/PROJECT_PERSONALIZATION.md). Starred reads
the complete personal collection. Recent lists every other open project once
(`?status=planned,in_progress,on_hold`), most recently opened first, then by name;
the order lives in this browser's storage. Completed and Cancelled work leaves
Recent without being archived; Planned and On hold carry a small status marker.
Starred keeps every status and marks any that is not In progress.
The project header's status pill is a menu for members; see
[the project status record](handoffs/PROJECT_STATUS.md). Guest surfaces never show status.

Share opens the project access dialog only for project admins. It manages teams,
direct member edit/admin grants and direct guest grants. Admin console → Teams owns
team names, membership, team roles, guest levels and archive/restore. The Teams list (Teams module and
Admin console → Teams) is a table: search by team, person name or email, a people filter from the
workspace roster (teams that include everyone chosen), and per team its people as avatars that open
a person card (avatar, name, email; nothing else) plus their names. Both stay in the URL (`?q=`,
`?people=`). A team page has tabs kept in the URL (`?tab=`): Overview (a cover with the team's mark,
its Projects from `GET /workspaces/:id/projects?team=` with share/unshare for projects the viewer
administers, and a Members card), Members (people grouped as team admins, members and guests, with
emails and the Add people and Invite guest dialogs), Team chat (shown as Soon: no team channel in the
API yet) and Settings (rename, archive/restore; team and workspace admins only). The old
`?tab=projects` lands on Overview. See [the lists handoff](handoffs/TEAMS_AND_PROJECTS_LISTS.md).
The API
remains authoritative for access and billing gates. People pickers use the scoped
project roster. [Contract integration](handoffs/BACKEND_CONTRACT_UPGRADE.md) records
access-change cache handling and the difference between new grants and revocation.

## Themes

The theme is chosen only in Your settings → Appearance (Match system, Light, Dark;
`src/lib/theme.ts`); the app bar has no switch. Before-paint
initialization uses the saved preference, otherwise the OS preference. Explicit
choices persist across navigation/reloads and synchronize across tabs. Storage
failure still allows switching for the current page. Shared tokens theme all
routes, including auth and portal; member navigation remains excluded from portal.

## Board presentations

[Kanban and List](BOARD_VIEWS.md) share filters, card routes and API state.
The presentation switch belongs with board content, never in the app bar or
sidebar. Preserve `view=list` and filters when opening/closing card details.

## Permanent workspace URLs

Member links use `/w/<workspaceId>/…`, resolved with `GET /workspaces/:id`. The
workspace name and editable slug are metadata; renaming either does not change
its permanent address. Existing `/w/<slug>/…` links resolve with the legacy API
lookup and replace the URL with the UUID, preserving the nested path, query and
hash. New navigation, onboarding, invite and remembered-workspace destinations
use IDs; old browser preferences containing a slug remain readable.

The API now emits UUIDs in search, notifications and billing links. Its audience
cookie lists each member workspace ID followed by its legacy slug. Cookies from
before this rollout refresh automatically; UUID routes with an old member cookie
are resolved through the API and a guest role is redirected before the workspace
shell can render. Portal routes and project authorization remain API-controlled.
