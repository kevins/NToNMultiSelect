# N:N Multi-Select

A Power Apps component framework (PCF) field control for model-driven apps. It edits a **many-to-many (N:N)
relationship** and looks and behaves like the platform's own **multi-select choice** field, so a form can offer related
records the same way it offers choices; its Lookup design looks and behaves like the platform's new **lookup** instead.
An optional Dataverse plug-in (server code that runs inside Dataverse) keeps a text copy of the selected names up to
date wherever records are linked.

![N:N Multi-Select in action: picking, searching, subgrids in sync and the settings](docs/gallery/NToNMultiSelect-demo.gif)

The same demo as a [video on YouTube](https://www.youtube.com/watch?v=2jof2VszZjU).

| Item | Value |
| --- | --- |
| Control | `KV.NToNMultiSelect`, display name *N:N Multi-Select*, version 1.2.2 |
| Solutions | `NToNMultiSelect` (*N:N Multi-Select*): the control and the form library.<br>`NToNMultiSelectWithPlugin` (also *N:N Multi-Select*): the same, plus the names copy plug-in with its link steps (Associate and Disassociate) and the steps page.<br>Both version 1.2.2.0, each as a managed and an unmanaged package. See [Which solution](#which-solution) |
| Plug-in (solution with the plug-in only) | Assembly `NToNMultiSelect.NamesCopy` (version 1.0.0.0), plug-in type `NToNMultiSelect.NamesCopy.NamesCopyPlugin` (*N:N Multi-Select names copy*), sandbox, .NET Framework 4.6.2, two steps (Associate and Disassociate), plus the Delete and Update steps that the steps page creates for your linked tables. See [Names copy plug-in](#names-copy-plug-in-optional) and [what each step costs](#time-trade-offs-what-each-step-costs) |
| Steps page (solution with the plug-in only) | HTML web resource `kv_/NToNMultiSelect/namescopysteps.html` (*N:N Multi-Select names copy: steps for your tables*), for administrators: creates the plug-in's Delete and Update steps for your linked tables only. Open it at `https://<your environment>/WebResources/kv_/NToNMultiSelect/namescopysteps.html`. See [The steps page](#the-steps-page) |
| Publisher | `KV`, prefix `kv`, choice value prefix 72720 |
| Form library (optional) | Web resource `kv_/NToNMultiSelect/formloader.js`, handler `KVNToNMultiSelectLoader.onLoad` |
| Languages | English and French, following the user's language (the plug-in's messages are in English) |
| Documentation | [Technical reference (Word)](docs/NToNMultiSelect%20-%20Technical%20Reference.docx)<br>[Developer guide: how the control and the plug-in are built and how to change them](docs/developer-guide.md) (also as [Word](docs/NToNMultiSelect%20-%20Developer%20Guide.docx)) |
| License | [MIT](LICENSE) |

When the environment already has a publisher with the unique name `KV`, the import uses it instead of creating a new
one.

## Contents

* [Features](#features) and [screenshots](#screenshots)
* [Download](#download)
* [Install](#install), [which solution](#which-solution) and [add the control to a form](#add-the-control-to-a-form)
* [Settings](#settings), including [the Lookup design](#lookup-design), [columns under each option](#columns-under-each-option), [loading the list](#load-the-list), [saving the selection with the record](#save-the-selection-with-the-record), [when the links are written](#write-the-links-before-or-after-the-records-save), [opening the selected records](#open-selected-records), [Maximum selections](#maximum-selections), [+ New](#-new-quick-create), [Copy names into the host column](#copy-names-into-the-host-column), [a required host column](#a-required-host-column), [reading the selection in form scripts](#reading-the-selection-in-form-scripts) and [column security](#column-security-on-the-host-column)
* [Form library (optional)](#form-library-optional)
* [Names copy plug-in (optional)](#names-copy-plug-in-optional), including [what each step costs](#time-trade-offs-what-each-step-costs), [the steps page](#the-steps-page), [renaming linked records](#renaming-linked-records-the-update-step) and [turning steps off](#turning-steps-off)
* [Messages](#messages), [Upgrade](#upgrade) (including [from 1.2.1 or 1.2.0](#upgrading-from-121-or-120) and
  [from 1.1.0](#upgrading-from-110)), [Uninstall](#uninstall) and [Troubleshooting](#troubleshooting)
* [Limitations](#limitations) and [Enforcing the rules on the server](#enforcing-the-rules-on-the-server)
* [How it works](#how-it-works), [Repository layout](#repository-layout) and [Build](#build), including
  [the signing key](#the-signing-key) of the plug-in
* [Developer guide](docs/developer-guide.md): how the control and the plug-in are built and how to change them (also as
  a [Word document](docs/NToNMultiSelect%20-%20Developer%20Guide.docx))
* [License](#license)

## Features

With *Design* = Classic (the default), the field looks and behaves like the native multi-select choice:

| State | What the user sees (same as the native control) |
| --- | --- |
| Idle | Selected names in bold, comma separated (`---` when empty) |
| Hover | Grey border; the values become chips with an × to remove them |
| Click / focus | Chips, a "Select or search options" box and a chevron. Clicking the box focuses it; the list opens from the chevron, ↓, Enter or typing |
| List | "Select all" with the item count, check-box rows, type to filter. It opens at its beginning, or, after a message closed it, on the row the keys were on |
| After an × or "+N" | The field stays focused and one value is highlighted with a black border: the next one after an ×, the first one after "+N". The arrow keys and Delete work on it, and Enter opens it with *Open selected records*. After "+N" all values stay shown until the focus leaves the field |
| Read-only | Grey box with the names, comma separated |

* **Or like a lookup.** With *Design* = Lookup, the field looks and behaves like the new native lookup instead: the
  selected records are blue chips with the table's icon in a grey box, and the list, headed by the table's plural name,
  shows each record with its icon and its columns under the name, with *New* at the bottom. Options: check boxes to
  tick several records without the list closing, when the search row shows, "+N", the icons, the list's heading, and
  columns shown on each chip after the name ("Accessibility - Technology"). Saving and every other setting work the
  same in both designs. See [Lookup design](#lookup-design).
* **Saved immediately, or with the record.** By default each pick is saved as an association straight away (unpicking
  removes it). The form is never made dirty, so required fields elsewhere on the form do not block the change. With
  *Save the selection* set to *With the record*, picks and removals wait on the form as unsaved changes and are saved
  when the record is saved, the links right after the record or, if you choose, before it. See
  [Save the selection](#save-the-selection-with-the-record).
* **Can be required.** The host column can be Business Required, made required by a business rule, or a required step
  of a business process flow: the form cannot be saved, or move to the next stage, until something is selected, with
  the form's own messages. The last value cannot be taken away by removing it and leaving the record. See
  [A required host column](#a-required-host-column).
* **Subgrids stay in sync.** Subgrids on the form that show the same relationship refresh after a change, and links
  added or removed in those subgrids appear in the control. The control can also take the place of those subgrids
  and hide them.
* **Filtering.** The records offered can be limited with an OData filter, a system view or FetchXML.
* **Large tables.** Up to 500 records load once and are filtered in the browser; larger tables search on the server and
  load more rows as the list scrolls.
* **Columns under each option.** Optionally, each option can show up to three more columns of its record on a second
  line under the name (in the Lookup design, on lines of their own), as a lookup does: columns you type in, or those of
  a view. Typing can search them too. See [Columns under each option](#columns-under-each-option).
* **Load the list when it is needed.** The records that can be picked load in the background as the form opens, or,
  with *Load the list*, only when the list is first opened, so that a form on which nobody picks loads none of them.
  See [Load the list](#load-the-list).
* **New records.** Picks made before the first save are linked as soon as the record is saved.
* **Native-like editing.** Removing a value with its ×, "+N" and "less" behave like the native control: the field keeps
  the focus and highlights a value, so values can be removed one after another with the mouse or the keyboard.
* **Optional extras**: a *+ New* button (quick create, which keeps the field focused and puts the focus back in the
  search box when it closes), links that open the selected records (in a new tab, or in a dialog over the form), a
  copy of the selected names in the host column for views and exports, a selection limit.
* **Optional names copy plug-in.** A second solution adds a Dataverse plug-in that keeps the names in the host column
  up to date when records are linked or unlinked anywhere: subgrids on other forms, the other side of the relationship,
  Power Automate flows, imports and integrations. With the Delete and Update steps that its steps page creates for
  your linked tables, it also follows deletes and renames of linked records (contacts, users and leads included),
  without a cost on any other table. See [Names copy plug-in](#names-copy-plug-in-optional).
* **Column security.** When column security secures the host column, users who are not allowed to update it see the
  control read-only, as they would see a native field on that column.
* **Accessible.** Full keyboard support, screen reader semantics and Windows high contrast support.

## Screenshots

The Classic design (the default) first; the [Lookup design](#lookup-design) follows at the end.

**Idle.** The selected names in bold. Below it, a native multi-select choice column of the same form for comparison.

![Idle field above a native multi-select choice column](docs/images/idle.png)

**Pointer over the field.** The values become chips with an × to remove them; with *Open selected records* the names
are links to the records.

![Chips shown when the pointer is over the field](docs/images/hover-links.png)

**After removing a value with its ×.** As in the native control, the field stays focused and the next value is
highlighted with a black border, ready for another ×, Delete or the arrow keys.

![The next value highlighted after a value was removed](docs/images/values-after-remove.png)

**List open.** Check boxes, selected rows in grey, and *+ New* at the end when quick create is available. The native
multi-select choice list is shown below it for comparison.

![The control's list](docs/images/list-open.png)

![The native multi-select choice list](docs/images/native-list.png)

**Typing filters the list**, ignoring case and accents.

![Typing filters the list](docs/images/search.png)

**Saved straight away** (the default). A pick is linked at once, the subgrid of the same relationship shows it, and the
form stays saved.

![The control and the subgrid show the same links](docs/images/subgrid-sync.png)

**Many values.** The field keeps one line, like the native control. "+N" shows all values and "less" collapses them.

![A record with 2,499 links](docs/images/many-values.png)

![All values shown](docs/images/many-values-expanded.png)

**After "+N".** All values stay shown when the pointer moves away, with the first value highlighted and "less" to
collapse them, until the focus leaves the field.

![All values shown after +N, the first one highlighted](docs/images/values-more-open.png)

**Large lists.** With more than 500 matching records, the list shows the first 500 and fetches the next 500 when
the user scrolls to the end. Typing then searches on the server.

![Scrolling to the end of a large list loads more records](docs/images/large-list.gif)

![Searching a large list on the server](docs/images/large-list-search.png)

**New records.** Picks made before the first save are held and linked when the record is saved. The picture is from
version 1.0.1, which also showed a note under the field; since version 1.1.0 the field no longer shows that note.

![A new record with a held pick](docs/images/new-record.png)

**Read-only.** A grey box with the names (links with *Open selected records*).

![Read-only field](docs/images/read-only.png)

**Lookup design** (*Design* = Lookup). The selected records are blue chips in a grey box, each with the table's icon
and an × to remove it; the search row under them ends with the magnifier.

![The Lookup design: three chips in the grey box](docs/images/lookup-idle.png)

**Lookup design, list open.** The table's plural name as the heading, each record with the table's icon and its
column under the name, and *New* at the bottom. Without check boxes, the records already selected are left out of
the list, as in the native lookup. In this picture and the next, the search box says "Look for Project skills", as it
does with *Placeholder* = Look for; by default it says "Select or search options".

![The list of the Lookup design](docs/images/lookup-list.png)

**Lookup design with *Checkboxes* On.** Select all with the number of records, the selected records ticked, and the
number selected in the heading. The list stays open while records are ticked and unticked.

![The list of the Lookup design with check boxes](docs/images/lookup-checkboxes.png)

**Lookup design with *Chip text columns*.** Each chip shows a column of its record after the name.

![Chips that show a column after the name](docs/images/lookup-chip-text.png)

**Lookup design, many values.** The chips that don't fit on the first line are counted on "+N", which shows them all.

![Three chips and +5](docs/images/lookup-more.png)

## Download

The solution packages are attached to each release on the [Releases](../../releases) page:

| File | Use |
| --- | --- |
| `NToNMultiSelect_unmanaged.zip` | Solution without the plug-in, unmanaged: for development environments |
| `NToNMultiSelect_managed.zip` | Solution without the plug-in, managed: for test and production environments |
| `NToNMultiSelectWithPlugin_unmanaged.zip` | Solution with the names copy plug-in, its link steps (Associate, Disassociate) and the [steps page](#the-steps-page), unmanaged: for development environments |
| `NToNMultiSelectWithPlugin_managed.zip` | Solution with the names copy plug-in, its link steps and the steps page, managed: for test and production environments |
| `README.txt` | Component names of the build, notes on the plug-in and on upgrading, and SHA-256 checksums of the zip files |
| `NToNMultiSelect-Technical-Reference.docx` | Installation, settings, form library, the names copy plug-in, upgrade, uninstall and troubleshooting, step by step with screenshots |
| `NToNMultiSelect-Developer-Guide.docx` | The developer guide as a Word document: how the control, the form library and the plug-in are built and how to change them |

**Which one to download.** Take the solution without the plug-in unless the names column (*Copy names into the host
column*) must also follow links made outside the form; then take `NToNMultiSelectWithPlugin`. When the names column
must also follow deletes and renames of linked records, create the Delete and Update steps for your linked tables
with its [steps page](#the-steps-page). The recommended setup for production is `NToNMultiSelectWithPlugin` with the
steps for your linked tables, created in development and deployed with your solution. No package contains Delete or
Update steps. Take the managed package for test and production, the unmanaged one for development. See
[Which solution](#which-solution).

The file names carry no version number; the version is inside the solution. To build the packages from source, see
[Build](#build).

## Install

### Which solution

| | `NToNMultiSelect` (without the plug-in) | `NToNMultiSelectWithPlugin` (with the plug-in) |
| --- | --- | --- |
| Contains | The control and the form library | The same control and form library, plus the plug-in assembly, its Associate and Disassociate steps and the [steps page](#the-steps-page). No Delete or Update step: the steps page creates them in the environment, for your linked tables only |
| *Copy names into the host column* follows | Changes made with the control and with subgrids on the same form | Also links made anywhere else: subgrids on other forms, the other side of the relationship, flows, imports, integrations, the Web API. With the Delete and Update steps made for your linked tables on the steps page, also deletes and renames of those tables' records |
| Choose it when | The names copy is not used, or following changes made on the form is enough | The names column must also follow links made outside the form. **Recommended for production**, with the steps for your linked tables made on the steps page in development and deployed with your solution; without them, a deleted or renamed record's name stays until the links next change |
| Server cost | None | Synchronous steps on every link and unlink in the environment: a few milliseconds for links nobody copies, about 70 ms for each link it copies. The steps made for your tables run only for deletes of those tables and for updates that set their name: about 80–100 ms for each record whose names they rewrite, nothing on any other table |

See [Time trade-offs](#time-trade-offs-what-each-step-costs) for the measurements behind these numbers.

Import one of the two solutions into an environment. Both contain the same control, so forms set up with one keep
working with the other. The plug-in only does something where a form has *Copy names into the host column* set to
Yes; for every other link it returns at once (the time it costs then is the time Dataverse needs to call it).

**Adding the plug-in later.** Import `NToNMultiSelectWithPlugin` on top of `NToNMultiSelect` (the same kind, managed
or unmanaged, as the solution already installed). Both solutions are then installed, both named *N:N Multi-Select*
in the solution list (the **Name** column tells them apart), and they share the control and the form library. Deleting
only the managed `NToNMultiSelectWithPlugin` does not keep the control: Dataverse removes the control too, even with
`NToNMultiSelect` installed, and refuses while forms use it. To stop the plug-in, turn its steps off instead (see
[Turning steps off](#turning-steps-off)). Removing everything means deleting both (see [Uninstall](#uninstall)).

### Managed or unmanaged

| | Unmanaged (`..._unmanaged.zip`) | Managed (`..._managed.zip`) |
| --- | --- | --- |
| Use for | Development environments | Test and production environments |
| Components | Can be edited and added to other solutions | Locked; owned by this solution |
| After import | **Publish all customizations** is required | Live immediately |
| Uninstall | Deleting the solution removes only the container; the components stay | Deleting the solution removes its components. Deleting `NToNMultiSelectWithPlugin` removes the control too, even when `NToNMultiSelect` is installed (see [Turning steps off](#turning-steps-off) to stop only the plug-in) |

Import only one kind, managed or unmanaged, into a given environment. To ship the control as part of an application
solution instead, import the unmanaged package into the development environment and add the custom control
`kv_KV.NToNMultiSelect` (and, if used, the web resource `kv_/NToNMultiSelect/formloader.js`, and for the plug-in, the
plug-in assembly `NToNMultiSelect.NamesCopy`, its Associate and Disassociate steps, the steps made on the
[steps page](#the-steps-page), and if you want it there, the steps page `kv_/NToNMultiSelect/namescopysteps.html`) to
the application solution. With the steps page in it, new steps made on the page can go straight into the application
solution once you choose it in the list on the page (see [The steps page](#the-steps-page)).

### Import the solution

1. Go to [make.powerapps.com](https://make.powerapps.com) and select the environment. Select **Solutions** (1), then
   **Import solution** (2).

   ![Solutions page with the Import solution command](docs/images/import-1-solutions.png)

2. In the **Import a solution** panel, select **Browse**.

   <img src="docs/images/import-2-browse.png" alt="Browse for the solution file" width="560">

3. Select the zip file (1), then **Next** (2).

   <img src="docs/images/import-3-file.png" alt="The solution file selected" width="560">

4. Check the type (1), *Unmanaged* or *Managed*, then select **Import** (2).

   <img src="docs/images/import-4-details.png" alt="Solution details before the import" width="560">

5. Wait for the banner that confirms the import.

   ![Import finished](docs/images/import-5-done.png)

6. For the unmanaged package, select **Publish all customizations**. A managed package is live as soon as the import
   finishes.

   ![Publish all customizations](docs/images/import-6-publish.png)

**With a script or a pipeline.** The import screens above turn the plug-in's steps on. An import by script or pipeline
must ask for that, or the solution with the plug-in installs with its Associate and Disassociate steps off and copies no
names: `pac solution import` with `--activate-plugins`, the *Import Solution* task of Power Platform Build Tools with
its option to activate plug-ins, or `PublishWorkflows` = `true` in the Web API's `ImportSolution` action (the SDK's
`ImportSolutionRequest`).

The solution without the plug-in contains the code component and the form library web resource:

![The two components of the solution](docs/images/solution-components.png)

The solution with the plug-in (*N:N Multi-Select*, name `NToNMultiSelectWithPlugin`) also contains the plug-in
assembly, its two link steps (Associate and Disassociate) and the steps page, the web resource *N:N Multi-Select names
copy: steps for your tables* (`kv_/NToNMultiSelect/namescopysteps.html`), listed under **Web resources** next to the
form loader (see [The steps page](#the-steps-page)). A fresh import has these six components and no Delete or Update
step. Open the solution and select **Objects** → **All** to see them:

![The components of the solution with the plug-in in development: the control, the form loader, the steps page, the plug-in assembly, the Associate and Disassociate steps, and the three steps the steps page made for one linked table](docs/images/solution-with-plugin-components.png)

The picture shows the solution in a development environment where the steps page has made the three steps of one
linked table (*Delete 1 of 2*, *Delete 2 of 2* and *Update*), which it puts into `NToNMultiSelectWithPlugin` there,
the unmanaged solution the page is in: nine components (see [When it runs](#when-it-runs)).

### Add the control to a form

1. **Find the relationship's schema name.** **Tables** → the table of the form → **Relationships** → the
   many-to-many relationship → *Relationship name* (for example `new_project_skill`). Any casing works.
2. **Pick a host column.** The control is placed on a text column of the form's table: *Single line of text*,
   *Text area* or *Multiple lines of text*. A new single line of text column (for example *Project skills*) is the
   safest choice. The column may be **Business Required**: the control fills it on the form with the selected names,
   which the form doesn't save (unless *Save the selection* is *With the record* and *Copy names into the host column*
   is Yes), so the form can only be saved once something is selected (see
   [A required host column](#a-required-host-column)). If *Copy names into the host column* will be turned on, give the column room
   for all the names (for example 4,000 characters, or *Multiple lines of text*); the copy is cut to the column's
   length. Use a column of its own for each relationship, in plain text: two relationships that copy into one column
   replace each other's names, and a rich text column shows the names as HTML (a name with `<` or `&` in it then shows
   differently). The table's primary name column (the record's own name) never gets the names, nor, on a contact, user
   or lead, the first, middle or last name that its name is made from: the control and the names copy plug-in don't
   write them there. In an app with *Async save handler* on, a field bound to one of them saves its changes at once.
3. **Open the form** in the form designer and add the host column to the form if it is not already there. Select it.
   Use a main form, not a quick create form: on a quick create form the field can only show "Save the record first,
   then pick values here."

   ![The host column selected on the form](docs/images/form-1-field.png)

4. **Add the component.** In the column's properties, under **Components**, select **+ Component**.

   <img src="docs/images/form-2-component.png" alt="The Components section of the column" width="260">

   Select **N:N Multi-Select** (1). When it is not listed, select **Get more components** (2), select
   **N:N Multi-Select** there, then **Add**.

   <img src="docs/images/form-3-add.png" alt="The Add component panel" width="280"> <img src="docs/images/form-4-get-more.png" alt="Get more components" width="520">

   Enter the **N:N relationship schema name** under *Static value* (leave *Bind to table column* cleared), fill in any
   optional settings (see [Settings](#settings); *Design* = Lookup gives the look of the new native lookup), choose the
   clients (Web, Mobile, Tablet), then **Done**. The control is listed under the column's components.

   <img src="docs/images/form-5-settings.png" alt="The relationship schema name" width="280"> <img src="docs/images/form-6-added.png" alt="The component added" width="280">

5. **Save and publish** the form.

   <img src="docs/images/form-7-publish.png" alt="Save and publish" width="520">
6. Open a record. If the field shows the control, the installation is complete. If it shows "Error loading control",
   add the [form library](#form-library-optional).

**Security roles.** The solutions add no security role of their own: the control works with the privileges users have
on the two tables. Users need Read on both tables and Append / Append To to link records, Create on the related table
for *+ New*, and Write on the record for *Copy names into the host column*. With *Save the selection* set to *With the
record*, the links go with the record's save, which the user makes and which takes Write on the record, as any save
does. When column security secures the host column, users also need Update on that column in their field security
profile; without it, the control is read-only for them (see
[Column security on the host column](#column-security-on-the-host-column)). Without the other privileges the control
says so and names the missing privilege. Columns under the options and chip text columns that column security keeps a
user from reading show empty for that user. The names copy plug-in needs no privileges from the users: it writes as
the system user. Importing the solutions takes the System Administrator role: both create a web resource (the form
loader; with the plug-in also the steps page), and the one with the plug-in creates a plug-in assembly and its steps,
none of which the default System Customizer role can create (for the plug-in assembly, see Microsoft's
[Import solutions](https://learn.microsoft.com/en-us/power-apps/maker/data-platform/import-update-export-solutions)).
A System Customizer can then add the control to forms and set it up. The users need no administrator role.

## Settings

<img src="docs/images/settings-panel.png" alt="The settings panel of the control" width="760">

The picture is from version 1.0.0; the settings added since, *Design* among them, are in the table below.

The single-line text settings have *Static value* and *Bind to table column*; *FetchXML filter* takes a static value
only. Leave *Bind to table column* cleared and type the value under *Static value*; it then applies to every record.

| Setting | Default | Description |
| --- | --- | --- |
| Host column | (required) | Any text column on the form. The control fills it on the form with the selected names, which the form never saves (except with *Save the selection* = With the record and *Copy names into the host column* = Yes, see [Save the selection](#save-the-selection-with-the-record)), so the column can be required (Business Required, a business rule, or a required step of a business process flow): saving, or moving to the next stage, is then blocked until something is selected. Other copies of the column on the form become read-only. To store the selected names in this column, turn on *Copy names into the host column*. When column security secures this column, users who are not allowed to update it see the control read-only, as they would see the column |
| N:N relationship schema name | (required) | The relationship to edit, for example `new_project_skill`. Not case-sensitive |
| Extra OData filter | empty | Limits the records that can be selected, for example `new_category eq 2`. Cannot be combined with a view or FetchXML |
| Records from view | empty | Name or id of a system view of the related table; only records the view returns can be selected, in the view's sort order. Its columns are used only by *Columns under each option* = Columns of the view. Use the id when view names are translated. See [Choosing which records can be selected](#choosing-which-records-can-be-selected) |
| FetchXML filter | empty | `<filter>` and `<link-entity>` elements that narrow the list (and the view, if set), or a complete `<fetch>` query, which also sets the sort order |
| Show inactive records | No | Also offer inactive records. Ignored with a view or a complete FetchXML query |
| Show Select all | Yes | Shows or hides the Select all row (in the Lookup design, which has it only with *Checkboxes* On) |
| Select all limit | 100 | Select all is offered only when the list holds at most this many records. Maximum 500; 0 means 500 |
| Maximum selections | 0 (no limit) | The most records that can be selected with this control. At the limit, further rows are greyed out with a hint and *+ New* is hidden (in the Lookup design, the list's heading says "3 of 5 selected" with *Checkboxes* On, and without them the search box goes at the limit). A value whose removal is still being saved keeps its place until the removal has succeeded. Each copy of the field checks the limit on its own, and subgrids, imports, flows and integrations are not limited. See [Maximum selections](#maximum-selections) |
| Subgrids to refresh | empty (all subgrids with the same relationship) | Comma-separated subgrid names, or `none` (no refresh, and changes made in subgrids are not followed) |
| Hide related subgrids | No | Yes: the control takes the place of the related subgrids and hides them. See [Subgrids](#subgrids) |
| Placeholder | Select or search options | Text in the empty search box. Empty: "Select or search options", in both designs. "Select or search options" entered here (or the French "Sélectionner ou rechercher des options"; case, accents and spaces don't matter) shows the control's own text in each user's language (English or French; other languages get English), also in the Lookup design. "Look for" entered here (or the French "Rechercher"; case, accents and spaces don't matter either) shows, in the Lookup design, the native lookup's "Look for &lt;field label&gt;" in each user's language; the Classic design shows it as entered. Any other text shows as entered, the same in every language |
| Copy names into the host column | No | No: nothing is written to the host column of the record. Yes: after each change is saved, the selected names (for example "API design; Automation") are written to the host column of the record in a separate update, for views, search and exports. The text is cut to the column's maximum length, so give the column room (for example 4,000 characters); records linked before the setting was turned on need a one-time update. The form is not made dirty, plug-ins, flows and auditing see the update, and users need Write on the record. Only changes made with this control or with subgrids on the same form are copied, with the records the user can see. Anyone who can read the record can read the names: when the related table holds restricted records, leave this off or secure the host column with column security (users who are not allowed to update the column then see the control read-only). With the [names copy plug-in](#names-copy-plug-in-optional) solution installed, changes made elsewhere (imports, flows, integrations or the other side of the relationship) are copied too, with every linked name. With *Save the selection* = With the record, the record's save carries the names instead, and the control then checks them against the saved links. See [Copy names into the host column](#copy-names-into-the-host-column) |
| Names separator | Semicolon (A; B) | How the names are joined in the host column: on the form, and in the text *Copy names into the host column* writes. Semicolon: "API design; Automation". Comma: "API design, Automation"; choose it only when no name contains a comma, since such a name can't be told apart from two names. Use the same value on every form that has the field, and for each copy of it on a form: where they don't agree, the semicolon is used, by the names copy plug-in (it reads the published forms) and by copies of the field open together; the copies with *Copy names* decide. Records already saved keep their text until their selection changes |
| Selection on the form | No | What the form is told about the selection, through the host column on the form. No: the column shows the names of the saved values (on a new record, the picks waiting for the first save), for scripts and the required check; the form never saves them and no event runs. Event: the same, and the column's OnChange event runs after each change of the selection, once it is saved (a removal once it has gone through, the removal of a required field's last value at once; on a new record, at each change before the first save). With *Save the selection* = With the record, the column also holds the picks and removals waiting for the save. See [Reading the selection in form scripts](#reading-the-selection-in-form-scripts) |
| Save the selection | At once | When picks and removals are saved. At once: each change is saved as soon as it is made, and the form is never made dirty. With the record: changes stay on the form, which shows them as unsaved changes, and are saved with the record (Save, Save & Close, Save & New, auto-save); leaving the record without saving drops them, and so does a refresh of the form that drops its unsaved changes. Changes are still saved at once in a dialog, a side pane or quick create, on appointment forms, and when the field is on the form twice. See [Save the selection](#save-the-selection-with-the-record) |
| Write the links | After the record is saved | Used when *Save the selection* is With the record. After the record is saved: the record is saved first, then the links are written; a link the server refuses shows in the field. Before the record is saved (for the user's own Save, Save & Close and Save & New): the links are written first, and the record is saved only when they all succeed; a refused link cancels the save, and the links already written stay. To do that, the control cancels the save while the links are written and then saves the record again, so **the form's OnSave scripts run twice**. Other saves (the auto-save, leaving the record, a command, a save a script starts), and every save in an app with *Async save handler* on, write the links after the record is saved, as with After. A new record is always saved first. See [Write the links](#write-the-links-before-or-after-the-records-save) |
| Search mode for large tables | Starts with | For tables with more than 500 records: *Starts with* (fast on any size) or *Contains* (matches anywhere, slower on very large tables) |
| Columns under each option | None | None: each option in the list shows its name only, like the native multi-select choice. Columns to show: the columns entered in *Columns to show* appear on a second, smaller line under each name, as in a lookup. Columns of the view: the first three columns of the view in *Records from view*, or of the related table's default lookup view when no view is set, in the view's order. Rich text columns cannot be shown, and a long multiple lines of text column makes the list slower to load. The selected values keep showing their names only. In the Lookup design, each column has a line of its own: the first one shows, the others behind *More details*. See [Columns under each option](#columns-under-each-option) |
| Columns to show | empty | Used when *Columns under each option* is Columns to show. Logical names of up to three columns of the related table, separated by commas and shown in this order, for example `new_title, statuscode, new_requestedby`; any more are ignored. Text (but not rich text), choice, yes/no, number, date and lookup columns can be shown |
| Search the columns under each option | No | No: typing searches the names only. Yes: typing also searches the columns under each option. Lists of up to 500 records match the text of every column as shown; on larger tables, searched on the server, only the text columns among them are searched (not those with column security), as set in *Search mode for large tables*, which makes searches slower on very large tables. See [Columns under each option](#columns-under-each-option) |
| Open list on click | No | No: as in the native control, clicking focuses the box, and the chevron, the Down arrow key, Enter or typing opens the list. Yes: clicking the box opens the list. In the Lookup design, a click in the empty search box opens the list with "Type to search or press Enter to browse" (No) or with every record (Yes) |
| Load the list | When the form opens | When the form opens: the records that can be picked load in the background as soon as the form opens, so the list opens at once. When the list is first opened: they load only when someone opens the list or types in the box, so a form on which nobody picks loads none of them; the first opening then shows "Loading…" for a moment. See [Load the list](#load-the-list) |
| Open selected records | No | No: as in the native control, the selected values are plain text. Yes, in a new tab: each selected value is a link that opens the record in a new browser tab. Yes, in a dialog: each selected value is a link that opens the record in a dialog over the form, as a lookup can, and the field reads its values again when the dialog closes (where dialogs are not available, the record opens in a new tab). Either way, Ctrl+click and middle-click open a new tab as for any link, Enter opens the chip highlighted with the keyboard (Backspace in the empty search box, then the Left and Right arrow keys; in the Lookup design, Tab to the chips), and the links also work when the field is read-only. See [Open selected records](#open-selected-records) |
| Show + New button | No | No: no button; in the Lookup design the open list keeps an empty strip at its bottom, as the native lookup does. No, and no strip at the bottom of the list: the same, except that in the Lookup design the list ends right after its last record (the strip comes back only to hold *More...* when the list stops loading by itself or a page failed to load). Yes: adds "+ New ..." at the end of the list (*New* in the strip at the bottom in the Lookup design), which opens quick create and selects the new record if the list offers it. Only shown when the related table allows quick create. See [+ New](#-new-quick-create) |
| Design | Classic | Classic: the field looks and behaves like the native multi-select choice field, as described in this README. Lookup: it looks and behaves like the new native lookup: the selected records are blue chips in a grey box with a search box and a magnifier, and the open list has the related table's plural name as its heading, each record with the table's icon and the columns under each option on lines of their own, and *New* at the bottom. Saving, *Maximum selections*, *Copy names into the host column* and every other setting work the same in both designs. The settings below apply to the Lookup design only. See [Lookup design](#lookup-design) |
| Checkboxes | Off | Off: as in the native lookup, clicking a record adds it and closes the list, and the records already selected are left out of the list. On: each record in the list has a check box, several can be ticked or unticked without the list closing, the list's heading shows the number selected, and the list starts with Select all when *Show Select all* allows it |
| Search row | Always | When the search box shows once something is selected. Always: under the chips at all times. On hover: only while the pointer is over the field or the field has the focus. On click: only once the field is clicked or has the focus. An empty field always shows it |
| Magnifier | With the search row | Where the magnifier shows while *Search row* (On hover or On click) hides the search box. With the search row: it shows and hides with the search box. Always, in the bottom corner: it stays in the bottom corner of the field, at the end of the last row of chips, and moves down into the search box when it opens |
| +N | On | On: as in the native lookup, the chips that don't fit on the first line are counted on a "+N" button, which shows them all. Off: every chip always shows (the field grows, and scrolls past ten lines) |
| Table icons | Show | Show: the chips and the records in the list show the related table's icon, as in the native lookup. Hide: no icons |
| List header | empty (the table's plural name) | The heading at the top of the open list. Empty: the plural name of the related table, for example "Skills". `label`: the label of the field on this form, in each user's language. `label and tooltip`: that label followed by the column's description, which the form shows as the field's tooltip. `blank`: the heading bar without any text. `none`: no heading bar. Any other text: that text. With *Checkboxes* On, the number selected shows in the bar, except with `none`. `label`, `label and tooltip`, `blank` and `none` work in any case |
| Chip text columns | empty | Logical names of up to three columns of the related table, separated by commas, shown on each chip after the name, for example a category: "Accessibility - Technology". A lookup shows the name of its record, a choice its label. A record with no value in them shows its name alone. Only the chips show them: the list, the search and the names copied into the host column stay as they are. A column the table doesn't have leaves them out, with a warning in the browser console. Each column makes the reads of the records bigger: keep them short. See [Lookup design](#lookup-design) |
| Chip text format | Separator: Name - Detail | How the chip text columns follow the name. Separator: "Name - Detail". Brackets: "Name (Detail)" |
| Chip text separator | empty (a dash, or a comma in brackets) | The text between the name and each chip text column, or between the columns inside brackets. Empty: " - ", or ", " in brackets |

The table follows the order of the form designer, which shows a fuller description of each setting as its tooltip.
There, *Extra OData filter*, *Records from view*, *FetchXML filter*, *Subgrids to refresh*, *Placeholder* and *Columns
to show* carry the suffix "(optional)", the settings after *Design* the suffix "(Lookup design)" (*List header*, *Chip
text columns* and *Chip text separator*: "(Lookup design, optional)"), and so does the value *No, and no strip at the
bottom of the list* of *Show + New button*. The settings added in 1.2.0 (*Design*, *Checkboxes*, *Search row*,
*Magnifier*, *+N*, *Table icons*, *List header*, *Chip text columns*, *Chip text format* and *Chip text separator*)
change nothing with their defaults: with *Design* = Classic, the control looks and behaves as 1.1.0 did, apart from the
changes listed under [Upgrading from 1.1.0](#upgrading-from-110). The settings added in 1.1.0 (*Save the selection*,
*Write the links*, *Columns under each option*, *Columns to show*, *Search the columns under each option*, *Names
separator* and *Load the list*) change nothing with their defaults either: the control then saves, loads and lists the
records and joins the names as 1.0.1 did.

### Choosing which records can be selected

By default every active record of the related table can be selected. Three settings narrow that down:

* **Records from view**: the list shows what a system view of the related table shows, in the view's sort order (see
  [Sort order](#sort-order)). Enter the view's name or id. The view's filters are used, including filters on related
  tables; its columns are ignored, unless *Columns under each option* is Columns of the view (see
  [Columns under each option](#columns-under-each-option)). The view decides which records are usable, so *Show
  inactive records* is ignored.
  In an environment with more than one language, **enter the id**: translated view names differ between languages,
  so a name that works for one user can fail for another. To find the id, open
  `<environment URL>/api/data/v9.2/savedqueries?$select=name&$filter=returnedtypecode eq '<table name>'` in the
  browser; each view comes with its `savedqueryid`. When a name cannot be used, the control's message gives the id of
  the translated view, or lists the table's views with their ids (in full in the browser console).
* **FetchXML filter**: either `<filter>` and `<link-entity>` elements, which are added with AND to the view (or,
  without a view, to a query of the related table that still follows *Show inactive records*), or a complete `<fetch>`
  query of the related table, which then decides on its own, sort order included. A complete query cannot be combined
  with a view. `<filter>` and `<link-entity>` elements only narrow the list and never change its order.
* **Extra OData filter**: a simple condition on the related table's own columns, for example `new_category eq 2`. It
  cannot be combined with a view or FetchXML; put the condition in the FetchXML filter instead.

Example: to offer only technical skills, set **Records from view** to the id of a view that filters on that, or set
**FetchXML filter** to:

```xml
<filter>
  <condition attribute="new_kind" operator="eq" value="1" />
</filter>
```

Here `new_kind` and `1` stand for a choice column of the related table and one of its values.

Records that are already linked but no longer match still show as selected and can be removed; they are just not
offered in the list. Settings that cannot work (a view that does not exist or belongs to another table, a translated
view name, FetchXML that is not valid or queries another table, a complete query together with a view) are explained
in the list and in the browser console. A view's query is read once per page load, so reload the app after changing
the view.

### Sort order

Without a view or a complete `<fetch>` query, the list is sorted by name. With one, the list follows its sort order:

* Its `<order>` elements in their sequence (`descending="true"` included), then the record id, so that records with
  equal values always come in the same order. A view or query without an order the list can follow is sorted by name.
* Orders written inside a `<link-entity>` that follows a lookup (joined on the linked table's id) come after the
  orders on the related table's own columns, as Dataverse applies them; an `<order entityname="alias">` on the entity
  keeps its place.
* Orders on other `<link-entity>` elements (child records, `exists`, `in`, `any` and `all` links, links inside links)
  and any `<order>` in the `<filter>` and `<link-entity>` elements of *FetchXML filter* are ignored.
* Choice columns are sorted by their label in the user's language, unless the `<fetch>` has `useraworderby="true"`
  (then by value). Lookup columns are sorted by the name of the related record.
* On tables with more than 500 matching records, more rows load with Dataverse's paging cookie. A list sorted on a
  linked column, or with `useraworderby="true"`, loads them by page number instead (the cookie can't follow those
  orders), which is slower on very large tables and stops at 50,000 records.
* The selected values, and the names copied into the host column, stay sorted by name.

### Columns under each option

By default each option in the list shows its name only, like the native multi-select choice. *Columns under each
option* adds a second, smaller line under each name with up to three columns of the record, as a lookup shows them:

* **Columns to show**: the columns typed in *Columns to show*, as logical names of the related table separated by
  commas, in that order (for example `new_title, statuscode, new_requestedby`). The first three are used; any more are
  ignored.
* **Columns of the view**: the first three columns of the view in *Records from view* that can be shown, in the view's
  order. Without a view, those of the related table's default lookup view, as for a lookup. Hidden columns, columns
  of linked tables and the name column (the first line already shows the name) are left out, and only the view's
  first 25 columns are looked at.

**What the second line shows.** Choices, yes/no, numbers, dates and lookups as Dataverse shows them to the user (in the
user's date format and language), and text as it is. Empty values are left out, and the values are joined with " · ",
for example "Water leak · In progress". A lookup to a record that has no name shows nothing. The second line is grey.
Neither the name nor the second line wraps: a long one ends with "…". With columns, the list has room for four two-line
rows (with or without Select all), and the check box sits in the middle of the two lines. The tooltip of a row is the
record's name, and the selected values keep showing their names only. A column that column security keeps a user from
reading shows empty for that user.

**In the Lookup design**, each column has a line of its own under the name, as the native lookup shows them: the first
one, and a *More details* arrow that shows the others (the Right and Left arrow keys open and close them too). Long
values wrap instead of ending with "…". When the search matched one of the columns but not the name (*Search the
columns under each option*), that column comes first, on the line that shows.

**Rich text is not supported.** A rich text column (multiple lines of text in the rich text format, or the body of an
e-mail) cannot be shown. Typed in *Columns to show*, the list says so (see [Messages](#messages)); among a view's
columns it is passed over, as an image or a file column is.

**Long text.** Only the start of a text is kept, at most 300 characters. A multiple lines of text column is still read
in full for every record listed, so a long one makes the list slower to load.

**Cost.** One round of small metadata requests, sent together, once per page load (with *Columns of the view*, the
view's layout is read just before); the list's own query then also asks for the columns (and for the text Dataverse
shows for them only when needed).

**Search the columns under each option.** With No (the default), typing searches the names only. With Yes, and
columns under the options, typing also searches those columns:

* Lists of up to 500 records, filtered in the browser, match the text of every column as it is shown.
* Larger tables are searched on the server. There the search matches the name and, among the columns, only text
  columns (single line and multiple lines of text) without column security, with *Search mode for large tables*
  (*Starts with* or *Contains*). This makes searches slower on very large tables.

### Load the list

* **When the form opens** (default): the records that can be picked load in the background as the form opens (on a
  saved record, alongside the read of its links), so the list opens at once. Measured in a development environment:
  one list request while the form opens, and the rows shown about 30 ms after the click.
* **When the list is first opened**: nothing is loaded until someone opens the list or types in the box. A form on
  which nobody picks loads none of them, which helps on forms with several fields or with large tables, and puts less
  load on Dataverse. The first opening shows "Loading…" for a moment (about 0.2 s in a development environment).

In either case, keys pressed while the list is still loading are applied once the rows arrive, as in a loaded list;
Enter and Space pick nothing until then. On large tables, the Down arrow key past the last loaded row loads the next
page and moves on to its first record (instead of *+ New*).

### Subgrids

After the user pauses (about half a second after the last change is saved), each related subgrid is refreshed once
with the standard `gridControl.refresh()`, which reloads the grid's rows without saving the form.

With **Hide related subgrids**, the control hides the subgrids it takes the place of as soon as it starts, including
grids that appear later. It only hides grids that are visible, turning the setting off shows again only the grids it
hid, and a hidden grid is not refreshed. The control does not need the subgrid, so it can also be removed from the
form, or *Visible by default* cleared in its properties, which avoids the grid showing briefly while the form loads.

![Hide related subgrids: the control takes the place of the subgrid](docs/images/subgrid-hidden.png)

When a saved record is opened in a dialog or a side pane, the control still saves every change, but it does not
refresh, follow or hide that form's subgrids: the platform's form API there describes the page underneath, so the control
leaves all subgrids alone.

### Copy names into the host column

Once a change is saved, the control writes the selected names ("A; B; C") to the host column of the record, with an
update of its own. The names are sorted by name (ignoring case and accents, with numbers in numeric order), separated
by `; ` and cut to the column's maximum length with "…"; the column is emptied when nothing is linked. Plug-ins, flows
and auditing on the record see that update, and the user needs Write on the record. The form is never made dirty,
opening a record never writes to it, and a new record gets its copy once, after its first save has linked the picks.

![A view with the host column filled by Copy names into the host column](docs/images/names-in-view.png)

**With the record.** With *Save the selection* set to *With the record*, the names go with the record instead: the
record's save carries them in the host column (one write, together with the record). Once the links are written, the
control checks them against the links saved on the server (one read, and a write only when they differ, for example
when someone changed the links meanwhile or the save had a link refused). See
[Save the selection](#save-the-selection-with-the-record).

**The saved links are read first.** Just before it writes, the control reads the record and the links saved on the
server, in one request, and writes their names, not only the names it has on the page. A link made elsewhere while the
form was open (by another user, a flow, or from the other side of the relationship) is therefore not overwritten, and
the field shows it too. The write is sent with the record's version from that read (`If-Match` with its ETag): when
the record changed in between (the names copy plug-in, another tab or another user wrote it), Dataverse refuses the
write, and the control reads again and writes the names saved now, up to three times. In a development environment the
names were written about 128 ms after the link was saved (67 ms without the read); picking is not slower.

When that read fails, the control leaves the column as it is and shows "The names could not be copied into
&lt;field&gt;: &lt;reason&gt;" under the field, with a reason that describes the failed read. A write that fails is
reported the same way. In both cases the links stay, and the next change writes the names again; a change saved while
the failed read or write was on its way is still copied right after it. After a change whose outcome is not known
(below), the field's re-read of the saved links (tried again after 1, 3 and 9 seconds while the record is open, and
when the connection comes back) also writes the names when it finds links the field did not show. Once the record is closed, the message
appears as an app notification instead.

**After a change whose outcome is not known.** When a link or unlink fails in a way that may still have saved it (the
connection was lost, the request timed out, or the server or a gateway answered with an error), the value goes back on
screen and the message under the field says that it could not be added or removed. The server may have saved it all
the same, so the control then reads the links saved on the server and writes their names into the host column. The
field shows the saved links again (it reads them after any failed write), and the subgrids and the other copies of
the field on the page read them again. The same holds for writes that finish after the record was closed, also when
it was closed in the middle of a batch. This costs nothing in normal use: only after such a failure, one read of the
saved links, and one write when the names differ from the column.

**Leaving the page.** The update of the host column is sent with `keepalive` (for updates of up to 60,000 bytes;
a larger one, or one the browser refuses, is sent as an ordinary request): once it is on its way, the browser finishes
it even when the page is closed meanwhile. The names are written once the last link of a batch is saved, and closing
the page before then asks for confirmation first. If the user leaves anyway, or the browser or app closes without
asking, the column can miss some names until the record's links next change (see [Limitations](#limitations)).

**Renames.** When the field reads the saved links again without a change of its own (after the dialog of *Open
selected records* closes, after a change in a subgrid on the form, when the connection comes back), it writes the
names only when links were added or removed elsewhere, never for a rename by itself. A renamed record's new name is
written by the names copy plug-in's Update step
([Renaming linked records](#renaming-linked-records-the-update-step)), or with the record's next change of links.

**Never into the record's own name.** Whatever the host column, the control never writes the names into the record's
own name column (the table's primary name column) nor, on a contact, user or lead, into the first, middle or last name
that Dataverse makes its full name from. The links are still saved, and the browser console says why the names are
not copied, once. The names copy plug-in follows the same rule.

**What is copied.**

| Change | Without the plug-in | With the [names copy plug-in](#names-copy-plug-in-optional) solution |
| --- | --- | --- |
| Made with this control | Written by the control | Written by the control. The plug-in leaves it to the control when the user could write it (see the tag below); otherwise, for example for a secured host column, the plug-in writes it too |
| Made in a subgrid of the same form | Written by the control (not with *Subgrids to refresh* set to `none`, nor while the field is read-only) | Written by the plug-in, then by the control (not while the field is read-only) |
| Made anywhere else: subgrids on other forms, the other side of the relationship, flows, imports, integrations, the Web API | Not copied | Written by the plug-in |
| A linked record is deleted | Not copied: the name stays until the links next change | Written by the plug-in's Delete steps made for the linked table on the [steps page](#the-steps-page) (see [Deleting linked records](#deleting-linked-records-the-delete-steps)). Without steps for that table: not copied |
| A linked record is renamed | Not copied: the old name stays until the links next change | Written by the plug-in's Update step made for the linked table on the steps page (see [Renaming linked records](#renaming-linked-records-the-update-step)). Without steps for that table: not copied |

**The tag.** While *Copy names into the host column* is Yes, the control sends each link it makes or removes with a
`tag`: a Web API parameter that Dataverse hands to the plug-ins of the request. The tag reads
`NToNMultiSelect|<relationship schema name>|<table>|<record id>|<host column>`. The names copy plug-in then leaves that
column of that record to the control (when the user could write it, see below), which writes it once all the links
are saved: the column is written once. The plug-in still writes the other record of the link, and other host columns,
when forms copy names there too. It therefore does not fill in names that the control did not write because the page
was left or closed before it wrote them (see [Limitations](#limitations)).

Any caller can send a tag, so the plug-in follows it **only when the user who made the link could write that column
themselves**: the column has no column security, and the user may write the record. Where Dataverse answers
`RetrievePrincipalAccess` for the table (most tables owned by users or teams; the plug-in reads which tables do from
the message filters, `sdkmessagefilter`), that is Write access to the record; for a table owned by the organization,
the table's Write privilege (`RetrieveUserPrivilegeByPrivilegeName`, with the privilege name read from the table's
metadata; roles of the user's teams count). For any other table, or a host column with column security, the tag is
ignored and the plug-in rewrites the column as for any other link (the control writes it as well when the user may).
The user is the one the request runs for (with impersonation, the impersonated user). A user who can link records but
cannot write the host record, or the secured column, therefore cannot keep the host column out of date with a forged
tag. The check is one request per tagged link; measured in a development environment, the control's links cost the
same with it (no difference beyond the run-to-run variation).

**Records linked before.** The copy is written only when a record's links change, so records linked before the
setting was turned on (or before the plug-in solution was installed) keep a blank (or old) value until then. Fill them
once when the setting goes live, for example with a flow or a script that writes each record's linked names, sorted
by name and separated by `; ` (or `, ` with *Names separator* = Comma).

**Who can read the copy.** The host column is an ordinary column of the record, so anyone who can read the record can
read the copied names (in forms, views, Advanced Find, exports and the Web API), including users whose security roles
or business units hide the related records themselves. The control and the subgrid only ever show a user the related
records they can read, but the copy holds:

* **Without the plug-in:** the names the last editor could see.
* **With the plug-in:** after a link made elsewhere, every linked name, because the plug-in writes as the system user
  (SYSTEM), whatever the user who made the link can see. A change made with the control, or in a subgrid of the same
  form, ends with the control's write, with the names that editor can see.

When the related table holds records that not everyone may see, leave the setting off, or secure the host column with
column security so that only the right people can read it (see the next section).

### A required host column

The host column can be required: **Business Required**, required by a business rule or a script, or a required step of
a business process flow. With *Save the selection* = At once (the default), each pick is saved at once and the form
never saves the column, so the control keeps the form's own check meaningful:

* **What the form checks.** On the form, the column holds the names of the saved values (never submitted, and the form
  is not made dirty). A value still being saved does not count yet: a save in that fraction of a second shows the
  form's "required" message, which goes once the value is saved (with *Selection on the form* = Event, once all the
  changes being written are done: after *Select all*, the whole batch; after a replacement for a removed last value,
  that removal too; right after a new record's first save, as with No). Other controls of the column on the form (a
  copy in the header, or in a stage of a business process flow) become read-only, so typing there cannot stand in for
  a pick.
* **New records.** Picks held for the first save count, so the record can be saved once something is picked; the picks
  are then linked. Where the field shows "Save the record first ..." (quick create, dialogs, side panes, new
  appointments), the column's requirement is lifted until the record is saved, so that the record can be created.
* **Removing the last value.** It disappears from the field and the form cannot be saved, but nothing is sent yet: the
  removal goes out once another value is saved, or once the field is no longer required (also right after a new
  record's first save, while its picks are still being linked). Picking it again keeps it.
  Leaving the record without saving keeps the value, as leaving any emptied required field does (there is no prompt).
  With *Maximum selections*, picking another value replaces it.
* **Another tab or user.** Before a removal that would leave a single value, the control reads the record's links again
  (about 70 ms before that removal is sent; the value still disappears at once): if another tab or user removed the
  other values in the meantime, the removal is held back as above, and the record keeps a value.

With *Save the selection* set to *With the record*, the column holds the selection that the next save is to store, so
the form's check covers the picks and removals waiting for it: the record cannot be saved while they leave the field
empty. When a save replaces the last value (remove A, pick B, then Save), the removal of A waits until B's link is
saved (about 0.1 s more, only then), and a refused new link leaves A linked. When a save leaves the field one of its
saved values, the control reads the record's links again before the removals go, as above: if another tab or user
removed that value in the meantime, the removal isn't made, and the field shows the value that is still linked. With
*Write the links* = Before, the save takes that read longer (about 0.1 s); with After, the record is already saved.

What it does not cover (see [Limitations](#limitations)): two removals in different tabs or by different users within
the same fraction of a second; a tab that was left open while two or more values were removed elsewhere; links changed
outside the control (subgrids, flows, imports); and two copies of the same required field on one form in two narrow
timing cases. To make the requirement hold everywhere, enforce it on the server
([Enforcing the rules on the server](#enforcing-the-rules-on-the-server)).

### Reading the selection in form scripts

Once the control has read the record's links, the host column on the form holds the names of the saved selected
values, joined with "; " (", " with *Names separator* = Comma) and cut to the column's maximum length with "…" (null
when nothing is selected). A form
script can read it then, for example in OnSave:

```js
const names = formContext.getAttribute("<host column>").getValue(); // "Accessibility; API design", or null
const anySelected = names !== null;
```

On a saved record, with *Save the selection* = At once (the default), a pick only shows there once its link is saved,
so the value matches the links on the server. On a new record, the column holds the picks waiting for the first save.
On a saved record, until the control has read the links (in the form's OnLoad, for example), while they cannot be read,
and for users whom column security keeps from updating the column, it keeps the value the form loaded. The setting
*Selection on the form* decides whether the form is also told when the selection changes:

| Selection on the form | OnChange of the host column runs | The form counts it as unsaved | The form saves the names |
| --- | --- | --- | --- |
| No (default) | No | No | No |
| Event | Yes, after each change, once it is saved (on a new record, at each change before the first save) | No | No |

The table is for *Save the selection* = At once. When it is set to With the record, the column holds the selection as
the next save is to store it: each pick and removal shows there at once, and the form counts it as an unsaved change
until the record is saved. The form saves the names with the record only when *Copy names into the host column* is
Yes. With Event, OnChange runs at each pick or removal, before it is saved, as on a new record. See
[Save the selection](#save-the-selection-with-the-record).

The names shown when the form opens never count as a change, even when the column on the record was out of date: with
Event, an OnLoad script gets no OnChange when the names replace the loaded value. On a saved record, OnChange runs once
the changes being written are done (a write whose answer was lost, once a read has settled it), and until then the
column holds the selection saved before them: a removal counts once it has gone through, a pick or removal the server
refuses never counts, and changes written together (*Select all*, or picks and removals made while others are still
being written) count once. On a new record, OnChange runs at each pick or removal, before anything is saved; the first
save is no change, but a pick the server then refuses runs OnChange again. Only a required field is empty at once when
its last value is removed, as with No, so that the form blocks the save: with Event, OnChange runs then although nothing
is sent, and again if the value is picked back. With Event, an empty required column is filled again once all the
changes being written are done (with No, and while a new record's picks are being linked, at the first saved value):
after a replacement for the removed value, one request later; after *Select all*, once the whole batch is written.
OnChange also runs for a change that leaves the names the same (a column too short for them all).

With either value, the column keeps following the selection when the form reloads its data or discards its changes.
When the column on the record differs from the names shown (for example with *Copy names into the host column* off, or
after something else wrote the column), the form itself puts that value into the column when it reloads the record,
and can run OnChange then; the control puts the names back, and with Event OnChange runs again once they are (while
changes are being written, once those are done), so that the last OnChange sees the selection. The same goes for a
script that writes the column and runs its OnChange. While a new record's picks are being linked after its first save,
the names go back without OnChange; once they are all linked, OnChange runs once more if the last OnChange saw other
names than the linked ones (one that ran meanwhile, or the one for the picks when a pick was then refused or removed).
Treat the host column as read-only in scripts: one that rewrites it each time OnChange runs gets the names back with
OnChange at most 3 times in a row, then without, so that it is not started again. Names that go back 2 seconds or more
after the last time are answered again, so a script whose rewrites come that far apart keeps being answered.

Place the field once per form, and don't let a business rule hide it, when scripts use the host column. Copies of the
field on one form (in the header, on another tab) share the column, but each copy reads the links on its own: right
after a new record's first save, and when the links are changed elsewhere (a subgrid), the copies can show different
names for a moment, and with Event, OnChange can then report one copy's part of the selection, or report a change
twice; when a pick is refused at a new record's first save, the last OnChange can even keep one copy's part while the
column shows all the names. Copies also need the same *Selection on the form*. A field that a business rule hides
leaves the column as it is until it is shown again, and then starts over as when the form opens: with Event, what
changed meanwhile runs no OnChange (a change saved, a new record's pick refused at a save, or a removed last value
that comes back because hiding the field dropped its held-back removal).

With *Save the selection* = At once, the form never saves the names itself and is never made unsaved by the control: to
store the names on the record, turn on *Copy names into the host column*. Neither value makes picking slower: the link
is saved first, and the form is told afterwards. With **Event**, OnChange scripts and business rules on the host column
run after each pick or removal, so a slow script makes the form feel slow.

### Save the selection (with the record)

By default (*At once*), each pick and each removal is saved as soon as it is made, and the form is never made dirty.
Set to **With the record**, *Save the selection* makes them wait on the form, to be saved with the record:

* **Unsaved changes.** The form shows the picks and removals as unsaved changes: its own unsaved-changes indicator,
  its prompt when the user leaves the record, and its required check all work.
* **Saved with the record.** Save, Save & Close, Save & New and the auto-save save them. Leaving the record without
  saving (*Discard changes* in the form's prompt) drops them, and so does a refresh of the form that drops its unsaved
  changes.
* **The links** are written right after the record is saved (the default) or before it: see
  [Write the links](#write-the-links-before-or-after-the-records-save). As with At once, the picks made on a new record
  are linked once its first save has created it.
* **The names.** With *Copy names into the host column* = Yes, the record's save carries the names in the host column
  (one write, with the record). Afterwards the control checks them against the links saved on the server (one read,
  and a write only when they differ, for example when someone changed the links meanwhile). With No, the form never
  saves the host column, as with At once.
* **A required host column.** The form's check covers the waiting changes. When a save replaces the last value
  (remove A, pick B, then Save), the removal of A waits until B's link is saved (about 0.1 s more, only then), and a
  refused new link leaves A linked. When a save leaves the field one of its saved values, the links are read again
  first, and a value another tab or user removed meanwhile doesn't count: the removal isn't made then
  ([A required host column](#a-required-host-column)).

**Where changes are still saved at once.** In a dialog, a side pane or quick create, on Appointment, Recurring
Appointment and Service Activity forms (whose saves the control cannot follow), when the field is on the form twice
(or another field on the form edits the same relationship), and, in an app with *Async save handler* on, when the host
column is the record's own name (or, on a contact, user or lead, its first, middle or last name), changes are saved at
once, as with At once. Don't put the field on quick create forms: there it can only show "Save the record first, then
pick values here."

**Good to know.**

* It is not one transaction: the record's save and the links are separate requests.
* The auto-save also saves the waiting picks.
* Until the save, the subgrids of the relationship, and the names that the
  [names copy plug-in](#names-copy-plug-in-optional) copies, show the old links.
* The form can only show a change as unsaved when it changes the names in the host column. With *Copy names into the
  host column* = No, removing every value leaves the column empty, as the form usually loaded it, so the form can't
  show that removal as unsaved; it still waits for the next save.

### Write the links (before or after the record's save)

Used when *Save the selection* is *With the record*.

**After the record is saved** (the default). One save: the record is saved, then the links are written right after it,
also after Save & Close or when the user moves to another record (the writes then finish in the background). A save
that a form script cancels writes no link. Link requests already on their way finish even if the browser tab is
closed, and closing the tab while links are being written makes the browser ask first ("Leave site?"). A link the
server refuses (for example, for a missing privilege) shows the error under the field, and the change is undone. While
the record is still open, a link that fails for a passing reason (the connection, a timeout, a busy server) shows the
error too, and waits as an unsaved change for the next save.

**Before the record is saved.** The links are written first, and the record is saved only when they all succeed. A
link that fails cancels the save: the record's other changes stay unsaved on the form, and the field shows the error.
Links already written stay: it is not one transaction. A form can't make its save wait for a control (except in apps
with *Async save handler* on, below), so the control cancels the user's save once all its OnSave handlers have run,
writes the links, then saves the record again itself. The user selects Save once.

**Warning: with *Before the record is saved*, the form's OnSave scripts run twice** for such a save: once in the save
that is cancelled, and once in the save made again. A script that creates a record or calls a service in OnSave does it
twice; a script that asks a question on every save ("Are you sure?") asks twice. Scripts that only check or set fields
on the form are not affected. OnPostSave scripts, plug-ins and flows run once, because the record reaches Dataverse
once. **Recommendation:** use *After the record is saved* unless a plug-in, flow or script needs the links to exist at
the moment the record is saved.

More about *Before the record is saved*:

* A save that a form script cancels (for example, a validation script that calls `preventDefault`) writes no link,
  whenever the script added its OnSave handler: when the form loads, in the form's OnSave event, or later in code. The
  one exception is a handler that another OnSave handler adds while the save's handlers run: it runs after the control's
  check, so its cancel comes when the links are already on their way. Register validation handlers when the form loads.
* Only the user's own Save (the command bar's button or Ctrl+S), Save & Close and Save & New write the links first,
  each known by the click or key that starts it. Save & Close and Save & New are made again with their mode: the form
  closes, or a new one opens, once the record is saved. The save of a command of your own goes ahead as a script's
  save (below), also when its button is named like Save.
* Other saves go ahead, with their links after them, as with After: the auto-save, leaving the record (the auto-save
  when the user moves away), *Save and continue* in the form's unsaved-changes prompt, the saves of commands
  (Deactivate, Assign, Mark complete and the like), and a save that a script starts (`formContext.data.save()`, whatever
  save mode it passes): cancelling it would stop a script that waits for its save to go on.
* Such a save that comes while the links are being written (the user leaves the record, for example) goes ahead too, and
  the control doesn't save the record again. The links on their way are still written.
* A new record is always saved first, whatever this setting: its links need its id.

**Apps with *Async save handler* on.** With this app setting on, one OnSave handler can't see another one cancel the
save, so the links can't safely go first: there *Before the record is saved* acts like *After the record is saved*
(one save, the links right after the record is saved, and the scripts run once). A save that a form script cancels
writes no link there either, except in one case, with either value: when the selection is the only change, the links
are written all the same, because the save sends nothing either way and the control can't see that it was cancelled.
On a new record, while its first save hasn't said how it went (an OnSave handler of the app holds it, or cancelled it
without the control seeing it), the picks it carries don't count as an unsaved change of the form on their own: that
save may still be sent, and it must never carry the host column. A change of the picks counts once the record is saved,
or once that save has said nothing for 60 seconds, and the next save carries every pick.

To see whether an app has it on:

1. Go to [make.powerapps.com](https://make.powerapps.com) and select the environment.
2. Select **Apps**, open the app's menu (**...**) and select **Edit**. The app designer opens.
3. Select **Settings** (the gear), then **Features**.
4. **Async save handler** shows whether it is on. The setting is per app; after changing it, select **Save**, then
   **Publish**.

### Column security on the host column

Column security (field security profiles) controls who can read or update a single column. When it secures the host
column:

* Users whose field security profile does not allow **Update** on the column see the control **read-only**, as they
  would see a native field on that column. They can still open the records with *Open selected records*.
* The control never writes the names column for those users. Links they make in a subgrid on the same form are copied
  by the names copy plug-in when its solution is installed (it writes as the system user); without it, the column keeps
  its text until a user who may update it changes the links.
* With the plug-in, a host column with column security is rewritten by the plug-in for the control's links too: it does
  not follow the control's [tag](#copy-names-into-the-host-column) for a secured column. The control writes it as well
  when the user may.
* Column security only decides whether the control can be edited. The control shows the linked records, not the
  column's text, so it does not hide them behind "****" as a native field does for users who cannot read the column.
  As everywhere, it lists only related records the user is allowed to read.

### Open selected records

Each selected value becomes a link to its record:

* **Yes, in a new tab** (called *Yes* before 1.2.0): the record opens in a new browser tab (in the mobile app, the
  record opens in the app).
* **Yes, in a dialog**: the record opens in a dialog over the form, as a lookup can open it, and the form stays as it
  is underneath. When the dialog closes, the field reads its values again, and the list too once it has been loaded,
  so a record renamed, deactivated or deleted in the dialog shows as it is now. A rename made there is not copied into
  the host column by the control ([Copy names into the host column](#copy-names-into-the-host-column)). Where dialogs
  are not available, the record opens as with *Yes, in a new tab*. In the Classic design, the links' tooltips say
  "Open &lt;name&gt; in a dialog".

Either way, Ctrl+click and middle-click open a new tab, as for any link. With the keyboard in the Classic design:
Backspace in the empty search box, the Left and Right arrow keys to move between the values, then Enter. After a value
was removed with its ×, or after "+N", a value is already highlighted, so Enter opens it straight away. In the Lookup
design: Tab (or Shift+Tab) to the first chip, the Left and Right arrow keys to the others, then Enter.

### Maximum selections

With **Maximum selections** set, the user can select at most that many records in the field. The top of the list
says "You can select up to &lt;n&gt; records."; at the limit it says "Maximum reached: you can select up to &lt;n&gt;
records.", the rows that are not selected are greyed out and *+ New* is hidden. Select all is offered only while
selecting every row of the list stays within the limit, counting a required field's last value whose removal is held
back ([A required host column](#a-required-host-column)) as a place that Select all would take again.

In the Lookup design, the list has no such line. With *Checkboxes* On, its heading says "&lt;n&gt; of &lt;max&gt;
selected", and at the limit the rows that are not selected are greyed out and can't be ticked. Without check boxes,
the search box goes once the limit is reached, as nothing more can be picked, and comes back when a value is removed.
*New* is hidden at the limit in both designs.

A record keeps its place toward the limit until the server has settled it, so that changes made in the field cannot
take the record over the limit, for example when the server refuses a removal while a new pick is saved:

* a saved value whose removal is on its way (its chip goes away at once);
* a pick the user undid while its link was on its way (the link may still be saved);
* a pick whose save failed in a way that may still have saved it (the connection was lost, it timed out, or a server
  or gateway error answered), until the control has read the saved links again, which it does after any failed
  write. When that read fails as well, it is tried again after 1, 3 and 9 seconds (at most three times in a row);
  after that, the next read of the links settles it, for example when the connection comes back or the record is
  opened again.

So at the limit, after a value was removed, the other rows stay greyed out and *+ New* and Select all stay hidden
until the removal has succeeded, usually a fraction of a second. Picking again a record that holds a place this way is
allowed (it takes no new place), and a pick that takes no new place is never refused, also when the record already
holds more links than the limit (made elsewhere, or the limit was lowered). This costs no extra request, and nothing
changes below the limit or without a maximum.

With *Save the selection* set to *With the record*, a removal waiting for the save frees its place at once, so that
another record can be picked in its place before the save. If the server then refuses that removal when the record is
saved, the record can end up with more links than the limit. Where a rule of your own on the server enforces the same
limit, remove the value and save first, then pick the other record: the save sends the new links before the removals, so
the rule would refuse the new one ([Enforcing the rules on the server](#enforcing-the-rules-on-the-server)).

**Where the limit applies.** Each copy of the field checks the limit on its own, with the links it knows: two copies
of the same field on one form, two browser tabs, or two users can together go over it. Subgrids, imports, flows,
integrations and the Web API are not limited at all. To make the limit hold everywhere, enforce it on the server
([Enforcing the rules on the server](#enforcing-the-rules-on-the-server)).

### + New (quick create)

With **Show + New button**, the list ends with *+ New &lt;related table&gt;*, which opens the related table's quick
create form. The button appears when quick create is enabled for the related table, and is hidden while
[Maximum selections](#maximum-selections) is reached. To set the table up:

* **Tables** → the related table → **Properties** → **Advanced options** → tick **Leverage quick create form if
  available**.
* Give the table an active form of type **Quick Create** with the columns a new record needs.

![+ New at the end of the list](docs/images/new-button.png)

<img src="docs/images/quick-create.png" alt="The quick create form of the related table" width="560">

Selecting **+ New** (or pressing Enter on it) closes the list and opens quick create on the right of the page. While
quick create is open, the field keeps its focused look (the values and the search row) and the list stays closed:
typing, Enter and the chevron do nothing, and a second quick create cannot start.

![Quick create open: the field keeps its focused look and the list is closed](docs/images/quick-create-open.png)

* After **Save and Close**, the new record is selected and linked straight away (with *Save the selection* = With the
  record, linked when the record is saved), provided the list offers it (it is active and matches the view and filters
  of the field), and the focus is back in the search box with the list closed.
  When the list does not offer it, it is created but not selected, and a message under the field says so.
* After **Cancel** (or closing quick create), the focus is back in the search box, without a new value.

![The new record selected in the field](docs/images/new-record-selected.png)

**In the Lookup design**, *New* sits in the strip at the bottom of the list, as in the native lookup (see the
[screenshots](#screenshots)), and works the same way. With *Show + New button* = No, the strip stays there empty, as
the native lookup's does; *No, and no strip at the bottom of the list* ends the list right after its last record.

### Lookup design

With *Design* = Lookup, the field looks and behaves like the new native lookup of model-driven apps, holding several
records (see the [screenshots](#screenshots)). Only what the user sees and how the keyboard moves change: saving
(*Save the selection*, *Write the links*), *Maximum selections*, *Copy names into the host column*, the records offered
(*Records from view*, *FetchXML filter*, *Extra OData filter*), the [sort order](#sort-order), *Columns under each
option*, *Load the list*, *+ New* and every other setting work as in the Classic design.

**What it looks like.**

* The selected records are blue chips in a grey box, each with the related table's icon and an × to remove it, and
  under them the search row: the search box and a magnifier button. An empty field shows `---` until the pointer is
  over it or it has the focus; the search box then says "Select or search options" (see *Placeholder*).
* Clicking the empty search box opens the list with "Type to search or press Enter to browse". Typing lists the
  records that match, with the text typed in bold. Enter in the empty search box, or the magnifier, lists every record
  (with *Open list on click*, so does a click).
* The list opens under the field while the field's top is in the upper half of the window, and above it in the lower
  half, as the native list does (on the other side only when a record wouldn't fit), at least 350 pixels wide, over
  the rest of the form. It keeps its side while it is open, and near the window's edge it lines up with the field's
  far edge. Its heading is the related table's plural name, for example "Skills" (see
  *List header*). Each record shows the table's icon, its name and, with *Columns under each option*, its columns on
  lines of their own: the first one, and a *More details* arrow for the others. *New* sits in a strip at the bottom
  (see *Show + New button*).
* Without check boxes (the default), clicking a record adds it and closes the list, and the records already selected
  are left out of the list, as in the native lookup. With *Checkboxes* On, each record has a check box, records are
  ticked and unticked without the list closing, the heading says how many are selected ("3 selected", or "3 of 5
  selected" with *Maximum selections*), and the list starts with *Select all* and the number of records, offered as in
  the Classic design (*Show Select all*, *Select all limit*).
* The chips that don't fit on the first line are counted on "+N" at the end of it. "+N" shows them all, with an arrow
  at the end to fold them again.
* The icon is the related table's own icon (its vector icon) when it has one. Other tables show the native lookup's
  glyph (account, contact and team their own), and so does a table whose icon can't be loaded.
* The colours follow the app's theme when the app gives one, and Windows high contrast is supported.
* A read-only field shows the chips without × and without the search row. A change that failed shows under the field
  with **Dismiss**, a setting that cannot work in red under an empty box.

**Its settings** (the Classic design ignores them; see the [settings table](#settings)):

* *Checkboxes*: Off, as the native lookup, or On, to tick several records without the list closing.
* *Search row*: when the search box shows on a field that has values: Always, On hover or On click. While it is
  hidden, a click anywhere in the box (but on a chip or a button) brings it back and opens the list, or, with text
  typed still in the search box, only puts the focus there.
* *Magnifier*: with *Always, in the bottom corner*, the magnifier stays in the bottom corner of the field, at the end
  of the last row of chips, while *Search row* hides the search box; a click on it lists the records, as the search
  row's magnifier does. It is for the mouse: the keyboard and screen readers use the search row's magnifier.
* *+N*: On, as the native lookup, or Off: every chip shows, and the field grows (it scrolls past ten lines).
* *Table icons*: Show or Hide the icons on the chips and in the list.
* *List header*: the heading of the list: the table's plural name, the field's label (`label`), the label and the
  column's description (`label and tooltip`), the bar without text (`blank`), no bar (`none`), or your own text.
* *Chip text columns*, *Chip text format* and *Chip text separator*: columns shown on each chip after the name (below).
* *Placeholder*, *Show Select all*, *Maximum selections*, *Open list on click*, *Open selected records* and *Show + New
  button* look or behave a little differently in this design (see the [settings table](#settings)).

**Chip text.** With *Chip text columns*, each chip shows up to three columns of its record after the name, for example
"Accessibility - Technology" (*Chip text format* = Separator) or "Accessibility (Technology)" (Brackets).

* The columns are read with the records: with the saved links, the list, the read just before the names are copied,
  and the check of a record made with *+ New*, so that a record picked from the list or made with *+ New* shows them at
  once. They show the text Dataverse shows the user (a lookup the name of its record, a choice its label); a record
  with no value in them shows its name alone. Text (but not rich text), choice, yes/no, number, date and lookup columns
  can be used, as in *Columns to show*; the name column is left out.
* Only the chips show them (their tooltip and the name screen readers hear include them): the list, the search and the
  names copied into the host column stay as they are.
* A name the related table doesn't have, or a column that can't be shown, leaves the chip text out: every chip shows
  its name alone, and the browser console says why. When Dataverse refuses a read with the columns (or they would make
  the request for a list too long), the control reads again without them and leaves them out from then on; the field
  keeps working.
* Each column makes these reads bigger, the list's too: keep to a few short columns.
* *Chip text separator*: empty gives " - " (", " between the columns inside brackets); a comma or semicolon typed there
  gets a space after it, any other text a space on each side.

**The keyboard.**

* **Search box**: typing searches. Enter in the empty box lists every record; Enter with records listed picks the
  first one (with *Checkboxes* On, ticks it). The Down arrow key moves to the records (with none listed, the focus
  stays in the search box), and Escape closes the list. Tab moves on to the magnifier, then out of the field; while
  the list is open, Tab and Shift+Tab go round the field and its list instead (from the magnifier into the list: a
  record, *New* and *More...*, then back to the first chip or the search box), as in the native lookup, until Escape
  closes it.
* **Text typed** stays in the search box after Escape, when the list closes by itself (for example when the field
  scrolls out of sight) and when Tab leaves the field, as in the native lookup (an empty field then shows it instead
  of `---`). Enter, the Down arrow key and a click in the box don't search it again (Enter does after a message closed
  the list); typing and the magnifier do.
  Picking a record without check boxes, *New* and a click outside the field (also into a web resource on the form)
  clear it.
* **Records**: the Up and Down arrow keys move (Up from the first record goes back to the search box; Down on the
  last loads more of a large table, and otherwise stays there, as in the native lookup). Enter or Space picks the
  record, or ticks or unticks it with *Checkboxes* On. The Right and Left arrow keys open and close *More details*.
  Escape closes the list, and typing goes back to the search box. After a message closed the list (a pick the server
  refused, say), Enter or Space opens it again on the record the keys were on.
* **Chips**: the first chip is a tab stop, and the Left and Right arrow keys move between the chips. Delete or
  Backspace removes the chip, and Enter opens its record with *Open selected records*. "+N" is a button of its own.
  Escape on a chip or on "+N" closes an open list.

Screen readers hear the field as a lookup of several records, the number of records found, and each pick or removal.

**Large tables.** As in the Classic design, a table with more than 500 matching records is searched on the server, and
the next records load as the list scrolls. Without check boxes, the records already selected are left out, so a page
can bring nothing new to show: the list then loads the next page by itself, up to ten pages in a row. When they still
bring nothing, it says "Too many records match. Type more characters to narrow the search.", and *More...* at the
bottom loads the next page.

**Differences from the native lookup.**

* No recent records: clicking the empty search box shows "Type to search or press Enter to browse" instead of the
  records used last.
* No *Advanced lookup* link at the bottom of the list.
* Always several records: the field edits an N:N relationship, so there is no single-record mode, and each pick is a
  link, saved as *Save the selection* says.
* "Select or search options" in the empty search box, where the native lookup says "Look for ...". Enter "Look for"
  in *Placeholder* to show "Look for &lt;field label&gt;" instead.

## Form library (optional)

`kv_/NToNMultiSelect/formloader.js` is included in both solutions but does nothing unless it is added to a form.

**When it is needed.** Some environments deliver code components to the form without their resources, so the
control's bundle (`cc_KV.NToNMultiSelect/bundle.js`) is never downloaded. The field then shows **"Error loading
control"** and the browser console reports **"Could not find/invoke KV.NToNMultiSelect constructor"**. The form
library fixes this: it downloads the bundle as soon as the form starts loading, and re-creates controls that tried to
start before the bundle arrived (by hiding and showing them, at most twice per control and record).

**When it is not needed.** When the platform loads the control itself, the field works without the library. If the
library is added anyway, it finds the control already registered, or waits up to 10 seconds for the platform's
download before it loads the bundle itself.

**Recommendation.** Add the control to the form without the library first and open a record. Add the library only if
the field shows "Error loading control".

**How to add it:**

1. Open the form in the form designer.
2. **Form libraries** (1) → **+ Add library** (2). Search for `NToNMultiSelect`, select **N:N Multi-Select form
   loader** (`kv_/NToNMultiSelect/formloader.js`), then **Add**.

   <img src="docs/images/library-1-add.png" alt="Form libraries" width="520"> <img src="docs/images/library-2-select.png" alt="Add JavaScript Library" width="420">

3. Select an empty area of the form, open **Events** (1) and select **+ Event Handler** (2). Set **Event Type** to
   **On Load** and fill in the handler:

   <img src="docs/images/library-3-events.png" alt="Events of the form" width="230"> <img src="docs/images/library-4-handler.png" alt="The On Load event handler" width="230">

   * **Library**: `kv_/NToNMultiSelect/formloader.js`
   * **Function**: `KVNToNMultiSelectLoader.onLoad`
   * **Enabled**: ticked
   * **Pass execution context as first parameter**: ticked
   * **Comma separated list of parameters**: the logical names of the host columns, in quotes, for example
     `'new_projectskills'` (in any case; spaces around a name don't matter). Without parameters, every control on the
     form that failed to load is retried.
4. **Done**, then **Save and publish**. The Events tab shows one handler.

   <img src="docs/images/library-5-done.png" alt="The handler is registered" width="230">

To run without the library, remove the On Load handler and the library from the form, then save and publish.

The bundle injects its own CSS, so the control does not depend on CSS resources either. The build stamps the control
version into the bundle address the library uses, so browsers download the new bundle after an upgrade.

## Names copy plug-in (optional)

The control itself needs no server code. On its own, *Copy names into the host column* follows only the changes made
on the form. The solution `NToNMultiSelectWithPlugin` adds a **Dataverse plug-in**: server code that Dataverse runs
when records change, wherever the change comes from.

* It comes with two **link steps**, Associate and Disassociate: the plug-in runs for every link made or removed.
* Its [steps page](#the-steps-page) creates Delete and Update steps for your linked tables only, so that deleted and
  renamed records of those tables leave the host columns too, without a cost on any other table. No package contains
  Delete or Update steps: the steps page creates them in the environment, and it is the one supported way to make the
  host columns follow deletes and renames.
* `NToNMultiSelectWithPlugin` with the steps for your linked tables, created in development and deployed with your
  solution, is the recommended setup for production.

### What it does

* **After every link made or removed** (the **Associate** and **Disassociate** messages, which Dataverse uses for
  every many-to-many link), it rewrites the host column of each affected record from its saved links. This covers
  subgrids on other forms, the other side of the relationship, Power Automate flows, imports, integrations and the
  Web API.
* **When a linked record is deleted** (with the Delete steps made for its table on the
  [steps page](#the-steps-page)), Dataverse removes its links without a Disassociate. The two Delete steps then rewrite
  the host column of the records it was linked to (see
  [Deleting linked records](#deleting-linked-records-the-delete-steps)).
* **When a linked record is renamed** (with the Update step made for its table on the steps page), no link changes.
  The Update step runs right after the update, compares the name before it with the saved one and, when it changed,
  rewrites the host column of the records linked to it (see
  [Renaming linked records](#renaming-linked-records-the-update-step)). Contacts, users and leads are followed too:
  Dataverse makes their full name from the first, middle and last names, so their Update step runs for updates of
  those.
* **The same text as the control**: the names sorted by name (ignoring case and accents, numbers in numeric order),
  separated by `; ` (or `, ` when every copy of the field with *Copy names*, on every form, says *Names separator* =
  Comma), cut to the column's maximum length with "…", and empty when nothing is linked.
* **It writes as the system user** (SYSTEM), so the text it writes holds every linked name, including records some
  readers of the host record cannot open, and the write works whatever column security the host column has. Writing as the user
  who made the link is not offered: linking only needs Append / Append To, while the update would then also need Write
  on the host record, and a failed update undoes the link.
* **It leaves the control's own links to the control.** Links the control makes while *Copy names into the host column*
  is Yes carry a [tag](#copy-names-into-the-host-column). When the user who made the link could write that host column
  of that record themselves (no column security on it, and Write on the record), the plug-in skips exactly that record
  and column, so there is no second write. Otherwise it rewrites the column as for any other link, so a forged tag
  cannot keep a host column out of date.
* **Every copy is an update of the host record.** The plug-in writes the column after each link it handles, also when
  the text stays the same, so the record's *Modified On* changes and *Modified By* shows SYSTEM, and flows or plug-ins
  that run on updates of the record run too.
* **Never into a record's own name.** As the control, it writes no names into the record's own name column, nor into
  the first, middle or last name of a contact, user or lead (see [Configuration](#configuration)). So its own writes
  never start an Update step made on the steps page.

### When it runs

A plug-in **step** tells Dataverse when to run the plug-in: on which **message** (the operation, such as Associate)
and in which **stage** (PreValidation runs before the operation; PreOperation runs just before the change is saved and
PostOperation right after it, both in the same database transaction, so a failure there undoes the operation). All
steps are **synchronous** (the request waits for them).

* The **Associate and Disassociate steps** come with `NToNMultiSelectWithPlugin`. They have **no primary table**:
  Dataverse has none for these messages, so they run for every link and unlink in the environment, whatever the table.
  For relationships that no form copies, they end after a lookup in the cached form settings.
* The **Delete and Update steps** are in no package. The [steps page](#the-steps-page) creates them in the environment:
  three for each linked table, limited to that table, so Dataverse calls them only for deletes of that table and for
  updates that set its name (for a contact, user or lead, its first, middle or last name). A table whose name no
  update can set, other than these three, gets its two Delete steps only.

| Step name (as shown in the solution) | Message | Stage | Comes from | What it does |
| --- | --- | --- | --- | --- |
| N:N Multi-Select names copy: Associate | Associate | PostOperation | `NToNMultiSelectWithPlugin` | Rewrites the host column of the records just linked |
| N:N Multi-Select names copy: Disassociate | Disassociate | PostOperation | `NToNMultiSelectWithPlugin` | Rewrites the host column of the records just unlinked |
| N:N Multi-Select names copy: Delete 1 of 2 (find linked records) for &lt;table&gt; | Delete | PreValidation | The steps page, for each linked table | Before a delete of the table, while the links still exist, notes the records whose host column holds the name of the record being deleted |
| N:N Multi-Select names copy: Delete 2 of 2 (update their names) for &lt;table&gt; | Delete | PostOperation | The steps page, for each linked table | After the delete, rewrites the host column of the records step 1 noted |
| N:N Multi-Select names copy: Update (follow renames) for &lt;table&gt; | Update | PostOperation | The steps page, for each linked table | After an update that sets the table's name (for contact, user and lead: the first, middle or last name), compares the name before it (the step's image) with the saved one; when it changed, rewrites the host column of the records linked to it with the new name |

For example, the Update step made for the table `new_skill` is named *N:N Multi-Select names copy: Update (follow
renames) for new_skill*.

The plug-in runs in the Dataverse **sandbox** (an isolated process for custom code). The steps have no images, except
the Update step (the name before the update, under the alias `NToNMultiSelectName`), and can be turned off and on like
any customizable step.

### Configuration

None of its own. The plug-in reads the settings of the active forms that have the control with *Copy names into the
host column* set to Yes: the relationship schema name, the form's table and the host column. It finds those forms
through the dependencies Dataverse keeps of each form on its controls, reads them with one query (page by page), and
keeps them in each sandbox worker, with the definitions of the tables and columns each copy needs. Every 2 minutes,
one link checks them, with one small request each (the links running meanwhile keep what was read before):

* **The forms:** the newest version of all forms, one row. Only once it has moved (a form published anywhere), or
  within 30 minutes of the newest form's publish time, are the versions of the forms that have the control asked for,
  without the forms themselves; the forms are read again only when one of those changed, was added, deactivated or
  deleted, or lost the control. A form published without the control never makes the plug-in read the forms again. A
  form change counts within about 2 minutes after the form is published.
* **The definitions:** Dataverse's metadata timestamp (`RetrieveTimestamp`), which moves whenever a table, a column or
  a relationship changes: one request, however many copies the link checks. Only once it has moved are the
  definitions read again; in test and production, that happens with a deployment.

So the first link after a quiet spell costs about as much as any other. Everything is read in full once a day, as a
safety net (a deleted form counts at the next change of any form, or at that daily read at the latest), and once in
each new sandbox worker, whose first link pays for that read.

* Only a relationship schema name typed under *Static value* counts; a value bound to a table column is ignored.
* A control turned off for every client (Web, Mobile and Tablet all cleared) doesn't count, although the form keeps its
  settings; one shown on any client counts.
* Setting *Copy names into the host column* to No on every form turns the plug-in off for that relationship.
* A setting that cannot work (the relationship is not many-to-many; the host column is not a text column that can be
  updated, for example a calculated column; or the host column is the record's own name, or, on a contact, user or
  lead, the first, middle or last name its name is made from) is skipped and written to the plug-in trace log; the
  link is kept.

### Time trade-offs: what each step costs

A step costs time in two ways:

* **On every operation it runs for**, also those that have nothing to do with the control: Dataverse calls the
  plug-in in its sandbox, and the plug-in returns after a lookup in its cached settings. For the link steps, this is
  every link and unlink in the environment (these messages have no table). The steps made on the
  [steps page](#the-steps-page) run only for deletes of their table and for updates of their table that set its name
  (for a contact, user or lead, its first, middle or last name).
* **When it does its work**: rewriting the host column of each record concerned, about 80–100 ms per record, while
  the user who made the change waits.

Measured in a development environment: medians of single Web API requests seen from the browser, so the times include
the network. Each step was turned off and on in turn, in alternating blocks.

**On operations the step has nothing to do with**

| Step | Runs for | Without the step | With the step | Extra time |
| --- | --- | --- | --- | --- |
| Associate, Disassociate | Every link and unlink in the environment (cannot be limited: these messages have no table) | 161 ms (a link) | 164 ms (a link the plug-in leaves alone) | about 3 ms |
| Delete 1 and 2, made for one table on the steps page | Deletes of that table only | 109, 149, 111 and 127 ms (four measurements) | 107–109 ms (deletes of other tables) | none on deletes of other tables |
| Update, made for one table on the steps page | Updates of that table that set its name | 72–80 ms | 71–74 ms | none on updates of other tables, nor on updates of that table that do not set its name |

The plug-in's own writes of the host columns are updates too, but they do not set the linked table's name (nor the
first, middle or last name of a contact, user or lead), so the Update step made on the page is not called for them.

**Why the Delete and Update steps are made per table.** A Delete or Update step registered for every table (no
primary table) would run on every delete and every update in the environment: measured, about 15–50 ms more per delete
and 15–30 ms more per update, whatever the table. Limited to the linked table, they cost nothing on any other table.
That is why no package contains them and the steps page creates them for the linked tables only.

**When the step does its work**

| What happens | Without the step(s) | With the step(s) |
| --- | --- | --- |
| One link made elsewhere (copied) | 161 ms | 232 ms |
| 48 links made elsewhere, 4 at a time | 2.08 s | 4.06 s |
| Delete of a record linked to 100 records | 0.5 s | 8.6 s |
| Rename of a record linked to nothing | about 0.1 s | 0.12 s (the saved name is read and compared) |
| Rename of a record linked to 1 record | about 0.1 s | 0.24 s |
| Rename of a record linked to 10 records | about 0.1 s | 0.9 s |
| Rename of a record linked to 100 records | 0.1–0.2 s | 10.3 s |
| Update that sets a linked table's name to the name it already has (an import or integration that sends every column) | 72–79 ms | 97–104 ms: the saved name is read, nothing is written |

Deletes and renames rewrite about 10 records a second, up to a **30-second budget per operation**: roughly 300–350
records. The records left after that keep the deleted or old name until their links next change (see
[Deleting linked records](#deleting-linked-records-the-delete-steps) and
[Renaming linked records](#renaming-linked-records-the-update-step)).

**In short**

* **The link steps** cost almost nothing on links they do not copy, and about 70 ms on each link they copy. Only the
  people and processes who link records pay for them. The first link after a quiet spell costs about as much as any
  other ([Configuration](#configuration)).
* **The Delete and Update steps for your tables** (made on the [steps page](#the-steps-page)) cost nothing on the
  deletes and updates of other tables, nor on updates of your tables that do not set the name. Deletes and renames of
  linked records wait about 0.1 s for each linked record.
* **Production:** `NToNMultiSelectWithPlugin` plus the Delete and Update steps for your linked tables, created on the
  [steps page](#the-steps-page) in development and deployed with your solution. Deletes and renames of the linked
  tables are followed, and no other delete or update pays anything. Without those steps, a deleted or renamed record's
  name stays in the host columns until their links next change; the form itself always shows the current links and
  names.

### The steps page

The solution with the plug-in (`NToNMultiSelectWithPlugin`, not `NToNMultiSelect`) contains a page for
administrators: the HTML web resource `kv_/NToNMultiSelect/namescopysteps.html`, display name *N:N Multi-Select names
copy: steps for your tables*. It creates the plug-in's Delete and Update steps for your **linked tables** only, the
tables whose names are copied into a host column. With them, the host columns follow deletes and renames of those
tables' records, and the deletes and updates of every other table pay nothing. This is the one supported way to make
the host columns follow deletes and renames. The Associate and Disassociate steps cannot be limited to a table; the
page leaves them as they are.

**Opening it.** In a browser where you are signed in to the environment, go to
`https://<your environment>/WebResources/kv_/NToNMultiSelect/namescopysteps.html`, for example
`https://contoso.crm.dynamics.com/WebResources/kv_/NToNMultiSelect/namescopysteps.html`. The page runs at the
environment's own address and calls the Dataverse Web API with your session and privileges: it has no sign-in and no
server code of its own. Opened anywhere else, for example in a preview in the maker portal, it cannot reach Dataverse
and says where to open it. Any user can open it; only System Administrators can create or remove steps (the default
System Customizer role has no privilege to create, change or delete plug-in steps: Dataverse refuses, and the page
explains it).

![The steps page: a relationship found on two forms, and its linked table with its three steps on, each in NToNMultiSelectWithPlugin](docs/images/steps-page.png)

The picture shows the page in a development environment where `NToNMultiSelectWithPlugin` is installed unmanaged: one
relationship found on two forms, and its linked table *PCF Demo Skill* with its three steps on, each in
`NToNMultiSelectWithPlugin`.

**What it shows.** Under the title, the page says what it is for: the plug-in comes with its Associate and
Disassociate steps only, so the host columns follow links and unlinks made anywhere; to make them also follow deletes
and renames of the linked records, the page creates the plug-in's Delete and Update steps for the linked tables only,
and the deletes and updates of every other table pay nothing.

**A warning** appears at the top only when it applies: when the plug-in has Delete or Update steps that the page did
not make (steps registered another way, for example with the Plugin Registration Tool: see
[Steps registered another way](#steps-registered-another-way)). It lists them, each with its scope and state, for
example "(every table, on)" or "(only &lt;table&gt;, off)", and says that those that are on run as well as the steps
made on the page: a table that has both is handled twice (same result, twice the time), and a step for every table
makes every delete or update in the environment slower. Turn off or delete the ones you no longer need, in
the solution's plug-in steps or with the Plugin Registration Tool. The page only reports them and never changes them.
A step counts as the page's own when its id is the one the page computes for its table and kind (see **Create**
below).

Then two sections, and a log (*What was done*) of every change:

1. **Relationships whose names are copied.** Found on the active forms that have the control with *Copy names into
   the host column* set to Yes, read with the plug-in's own rules: the control of any publisher counts, only a
   relationship name typed under *Static value*, and not a control turned off for every client (see
   [Configuration](#configuration)). For each: the host table and column, the **linked table** (the other side of the
   relationship; for a self-referencing relationship, the same table) and the forms it was found on. A relationship
   can also be added by its schema name (any case); you then choose its linked side: one table, the other, or both.
   Relationships added this way are kept in that browser only.
   One that no active form copies is marked: its steps do nothing until a form copies names through it, because the
   plug-in only acts on the relationships the forms copy.
2. **Steps for the linked tables.** For each linked table: its name column and the state of its three steps
   (*Missing*, *On*, *Off*, and in red *Other settings: Create updates it* or, for a step that another tool put on
   another message, *On &lt;message&gt;, not &lt;its message&gt;: Remove, then Create*, see **Create**; for a table
   whose name no update can set, *Renames can't be followed* in place of its Update step, or *Never runs: Remove,
   then Create* for one made before, see **Contacts, users and leads** below), and under each step the solutions it
   is in: "In NToNMultiSelectWithPlugin", "In YourSolution", "In no solution: Create adds it to ...", "In no
   solution" (where new steps are not added to a solution, see **Where new steps go** below), or "Managed, in ...:
   change it in development". A table that still has steps made on the page but is no longer linked through any
   relationship above is listed too, so that its steps can be removed. The buttons: **Create or update the steps of
   the ticked tables**, **Remove the steps of the ticked tables**, **Remove all the steps made here** and **Refresh**.
   Below them, when the page is in more than one unmanaged solution, a list to choose which one new steps go into
   (see **Where new steps go** below); then the page says where new steps go, and: "Before you uninstall the plug-in,
   remove the steps made here: they depend on it."

**Create** (*Create or update the steps of the ticked tables*), after a confirmation that names the tables and says
where new steps go:

* It first checks every ticked table: the table has a primary name column, Dataverse allows plug-in steps on its
  Delete and Update, none of its steps is managed, and none is on another message than its own. A table that fails is
  skipped whole, with the reason in the log; the others go on.
* For each table it then creates or updates three steps on the plug-in type, limited to that table, in this order:
  *Delete 2 of 2 (update their names)* (PostOperation, stage 40), *Delete 1 of 2 (find linked records)*
  (PreValidation, stage 10) and *Update (follow renames)* (PostOperation, stage 40, with the table's primary name
  column as filtering attribute, so that Dataverse calls it only for updates that set the name). All three are
  synchronous and named "N:N Multi-Select names copy: &lt;step&gt; for &lt;table&gt;". The Update step has the execution
  order 1000, the Delete steps 1 (see [Renaming linked records](#renaming-linked-records-the-update-step)).
* **The image of the Update step.** Create also gives the Update step an image of the name before the update (a
  pre-image of the table's name column, alias `NToNMultiSelectName`), which the plug-in compares with the saved name,
  and sets it right when it was changed or deleted. An Update step with other settings, or without its image, shows as
  *Other settings: Create updates it*, as does one made before 1.2.2 in PreOperation, without an image. Where Create
  can't change it (a step from a managed solution, or a page on which **Create** is greyed out), it shows as *Other
  settings*: that is done in development.
* **Contacts, users and leads.** Dataverse makes their name (`fullname`) from the first, middle and last names, and no
  update can set it. For these three tables, *Update (follow renames)* has `firstname`, `middlename` and `lastname` as
  filtering attributes. Any other table whose name no update can set gets its two Delete steps only: section 2 shows
  *Renames can't be followed* for its Update step, and one made before as *Never runs: Remove, then Create*; remove
  the table's steps, then Create makes its Delete steps again.
* Each step has a **fixed id calculated from the table name and the step** (a name-based UUID, version 5). Running
  Create again updates the same steps and never makes a second set, also after the steps were moved to another
  solution, and the same table gets the same ids in every environment. Create turns a step that was off back on, and
  corrects in place a step shown as *Other settings: Create updates it* (its stage, mode, table or filtering
  attributes, and the image of the name); the step stays in the solutions it is in. It keeps a higher execution order
  you set on a step, and raises a lower one. A step with one of the page's ids that another tool put on another
  plug-in is never changed: that table stops with "&lt;step&gt; is registered on another plug-in: delete that step
  with the Plugin Registration Tool, then Create."
* **A step on another message.** A step's message (Delete or Update) cannot be changed, and the page deletes a step
  only when you remove it. When another tool has put one of the page's steps on another message, section 2 shows it
  in red as *On &lt;message&gt;, not &lt;its message&gt;: Remove, then Create*, and Create skips that table whole: it
  changes nothing of it and deletes nothing. The log says "&lt;table&gt;: skipped, &lt;step&gt; is registered on
  &lt;message&gt;. A step's message can't be changed: remove the table's steps (Remove the steps of the ticked
  tables), then Create makes them again." Remove the table's steps (see **Remove**), then select Create. If a step is
  put on another message in the short time between the check and the write, Create stops that table at that step,
  and the log says "&lt;step&gt; is registered on &lt;message&gt;: remove the table's steps, then Create makes them
  again."

**Where new steps go.** Into one solution: the unmanaged solution the page itself is in. The page looks up its own web
resource and the solutions that contain it, as you see them in the maker portal (managed solutions, hidden ones and
the system solutions Default, Active and Basic do not count):

* **In one unmanaged solution:** new steps go into it. Where `NToNMultiSelectWithPlugin` is installed unmanaged, as in
  development, that is `NToNMultiSelectWithPlugin`, the solution with the plug-in.
* **In more than one** (for example you also added the page to a solution of your own): a list under the buttons,
  *This page is in more than one unmanaged solution. New steps go into:*, sets which one. The solution that also
  contains the plug-in comes first, shown as "&lt;name&gt; (with the plug-in)", and is chosen until you choose
  another; the others follow by name. The choice is kept in that browser for that environment and written to the log
  ("New steps go into &lt;name&gt;."); when the solution chosen is no longer one of them, the first one is used.
* **In none, with the plug-in from a managed solution** (test or production with the managed package): the page
  creates no steps. **Create** is greyed out, and the note under the buttons says "The plug-in comes from a managed
  solution here: create the steps in development and deploy them with your solution." The **Remove** buttons still
  delete steps the page made there before.
* **In none, with the plug-in in an unmanaged solution:** into an unmanaged solution `NToNMultiSelectTableSteps`,
  which the page makes only when a new step needs it, before it writes any step, with the publisher of a solution that
  contains the plug-in. Where `NToNMultiSelectTableSteps` is itself installed managed, nothing can be added to it, so
  new steps go into no solution (Dataverse keeps them in the environment's default solution); the page says so under
  its buttons and before Create: "New steps made here are not added to a solution."

The page **never moves a step between solutions and never deletes a solution**: steps that already exist stay in the
solutions they are in (move them yourself, for example into the solution you deploy), and only a step that is in no
solution at all (because adding it failed earlier) is added to the solution new steps go into. A step that you remove
and Create then makes again is a new step, so it goes only into the solution new steps go into. Managed steps are never
changed or removed by the page.

**Test and production.** Where a managed solution contains the plug-in and the page is in no unmanaged solution, the
page doesn't create steps (see **Where new steps go**): create them in development and deploy them with the solution
you deploy. Steps created in test or production would have the same ids and block that import.

**Deploying the steps.** In development the page puts new steps into the unmanaged solution it is in, normally
`NToNMultiSelectWithPlugin`. To take them to test and production, add them to a solution of your own that you deploy
(**Solutions** → your solution → **Add existing** → plug-in step). Don't deploy `NToNMultiSelectWithPlugin` itself
from development to take them there: the next package from the [Releases](../../releases) page, imported over it as
an upgrade, removes the components it doesn't contain, and with them the steps. To have new
steps go straight into the solution you deploy, add the steps page to it in development (**Add existing** → **More** →
**Web resource**, `kv_/NToNMultiSelect/namescopysteps.html`) and, when the page is then in more than one unmanaged
solution, choose that one on the page; steps made before stay where they are. The page then also goes with that
solution to test and production. The packages on the [Releases](../../releases) page never contain steps for your
tables.

**Remove.** *Remove the steps of the ticked tables* and *Remove all the steps made here* delete the page's steps of the
ticked tables or of all tables (in the order Delete 1 of 2, Delete 2 of 2, Update), found by their ids, also one that
is on another message; managed ones are skipped with an explanation. The page asks first: "Remove the Delete and
Update steps of: &lt;tables&gt;? Deletes and renames of their records are then no longer followed in the host
columns." A Create after Remove makes the table's three steps fresh, on their own messages and with the same ids, in
the solution new steps go into (see **Where new steps go**). A step that was in a solution of your own is then back
only in the solution new steps go into: if that is not yours, add it to yours again, as any new step. Remove all the
steps made here **before
you uninstall the plug-in**: the steps depend on it, and Dataverse refuses the uninstall while they exist (see
[Uninstall](#uninstall)).

**Imports.** Importing `NToNMultiSelectWithPlugin` again, upgrades included, does not touch the steps made on the page
(unless they were deployed inside it, see **Deploying the steps**): they are components of their own, with their own
ids, and an unmanaged import adds and updates components, it does not take them out of a solution. An unmanaged import
turns the Associate and Disassociate steps back on and re-creates deleted ones; after a managed import, check them (see
[Turning steps off](#turning-steps-off)).

**Tested** in a development environment: the steps created for the linked table only, and only in
`NToNMultiSelectWithPlugin`, with the same ids after Remove and Create; a rename and a delete followed by them alone;
Delete or Update steps made elsewhere listed in the warning and left untouched; no `NToNMultiSelectTableSteps` made
where the page is in `NToNMultiSelectWithPlugin` installed unmanaged. Also tested: steps moved by hand into another
solution still shown *On*, and neither moved nor duplicated by Create; a step in no solution added by Create; a step
put on another message shown as such, its table skipped by Create with no step deleted, its three steps deleted by
Remove and made again by Create on their own messages, with the same ids, in `NToNMultiSelectWithPlugin`; and, with
the page also added to a second unmanaged solution, the list with `NToNMultiSelectWithPlugin (with the plug-in)` first
and chosen, the steps made after choosing the other solution in that solution only, and the choice kept after a
reload. The managed cases were tested with the page in a browser against an in-memory Dataverse: with the plug-in and
the page only in a managed solution, Create greyed out with the note, nothing written, and Remove still deleting a step
made there before; with the page also in an unmanaged solution of yours, the steps made in that solution; and
`NToNMultiSelectTableSteps` made before any step is written, with no step written when it can't be made.

### Deleting linked records (the Delete steps)

The two Delete steps made for a linked table on the [steps page](#the-steps-page). Dataverse calls them only for
deletes of that table.

* Step 1 reads the records linked to the record being deleted, up to 5,000 for each relationship that is copied.
  Step 2 rewrites their host column once the record is gone, about 80–100 ms per record.
* The two steps share a **30-second budget per delete operation** (a delete and the deletes it cascades to), which
  covers roughly **300–350** linked records. Records left when the time has run out, and records beyond the first
  **5,000**, keep the deleted name until their links next change. This is written to the plug-in trace log. Once the
  time has run out, step 1 reads nothing either.
* The user who deletes waits while the names are rewritten. The budget bounds the rewrites, not the steps themselves:
  every deleted record of the table still calls both (15–50 ms). A delete that cascades to thousands of records of the
  table can take minutes and reach the 2 minutes after which Dataverse cancels an operation, which undoes it: turn the
  table's Delete steps off before such a delete ([Turning steps off](#turning-steps-off)).
* **A host record that can't be updated blocks the delete.** Step 2 rewrites the records it reaches inside the
  delete's transaction, so one refused update undoes the whole delete, also a delete that cascades from another
  record. Such a record is one that Dataverse keeps read-only once it is closed (for example a resolved or cancelled
  case, or a closed quote, order or invoice), or one that a plug-in, real-time workflow or business rule of its table
  refuses to change; the message names it. Unlinking it is refused for the same reason. Reopen that record, or turn
  the table's Delete steps off first; the host records then keep the deleted name.
* When step 1 cannot read the linked records of a delete made on its own (not inside a transaction), the delete
  goes ahead and those records keep the name. Any other failed read or write undoes the delete with a message that
  starts "N:N Multi-Select could not ...".

### Renaming linked records (the Update step)

The Update step made for a linked table on the [steps page](#the-steps-page). Its filtering attribute is the table's
primary name column, so Dataverse calls it only for updates of that table that set the name (for contacts, users and
leads, see below).

* The step runs in **PostOperation**, right after an update, in the same transaction, with an image of the name before
  it. It does something only for a table whose names a form copies (for example the skill's name, when a project form
  copies skill names). Then it reads the saved name (one query) and compares it with the name before the update. So a
  name that one of the table's own plug-ins changes before the save is the one copied.
* **When one request renames several records** (an import, or an integration that updates records in bulk), all of them
  are saved before the step runs, so the host columns get every new name.
* Its execution order is 1000. Create keeps a higher execution order you set, and raises a lower one.
* **An update that sets the name it already has**, or that sets other columns only, writes nothing.
* **When the name changes**, it reads the records linked to the renamed record, up to 5,000 for each relationship
  that is copied, and rewrites their host column with the new name in its place in the order, about 80–100 ms per
  record. It shares the **30-second budget** of the Delete steps (per operation), which covers roughly **300–350**
  records. Records left when the time has run out, and records beyond the first 5,000, keep the old name until their
  links next change. This is written to the plug-in trace log.
* The user who renames waits while the names are rewritten.
* A failed read or write undoes the rename with a message that starts "N:N Multi-Select could not ...".
* **A host record that can't be updated blocks the rename** as it blocks a delete: reopen it, or turn the table's
  Update step off; the host records then keep the old name.
* In a self-referencing relationship, a record linked to itself gets its own new name too, in an update of its own.
* **Contacts, users and leads.** Their name (*Full Name*) is made by Dataverse from the first, middle and last names,
  and no update sets it. So the filtering attributes of their step are those three columns. Before 1.2.0, renames of
  these three tables were not followed.
* A table whose name Dataverse makes in another way, which no update can set, gets no Update step: its renames are not
  followed.
* Keep the step **synchronous**, in **PostOperation** and with its image: without the image it does nothing.
* **A step made before 1.2.2** for a table other than contacts, users and leads runs in **PreOperation**, just before
  the update is saved, without an image. It still follows renames made one at a time. When one request renames several records linked to the same host record, that
  record's host column can keep some of the old names. The steps page shows such a step as *Other settings: Create
  updates it*, and Create changes it into the step above.

### Steps registered another way

The [steps page](#the-steps-page) is the one supported way to create the Delete and Update steps: tick the linked
tables it lists and select **Create or update the steps of the ticked tables**.

Steps registered another way, for example with the Plugin Registration Tool, still work, but the page does not
recognise them as its own: it lists them in its warning, shows that table's steps as *Missing*, and **Create** would
add a second set, so the table's deletes and renames would then be handled twice. Turn off or delete those steps before
you create the table's steps on the page ([Turning steps off](#turning-steps-off)).

### Turning steps off

Turning steps off (or deleting them) is safe, and the control keeps working:

* **The Delete steps of a table off:** deletes still work, and links made anywhere are still copied. A deleted
  record's name stays in the host column of the records it was linked to until their links next change.
* **The Update step of a table off:** renames still work. A renamed record's old name stays in those host columns
  until their links next change.
* **The Associate and Disassociate steps off:** links made outside the form are no longer copied.
* **All steps off:** the control works as in the solution without the plug-in: it still writes the names for the
  changes made on the form.

The form itself always shows the current links and names.

Rules:

1. **Turn off both Delete steps of a table**, one after the other (or delete both). Step 1 runs on every delete of
   its table and does the reading; turning off only step 2 keeps that cost.
2. In a **managed** installation the steps cannot be deleted, only turned off.
3. **An unmanaged import turns the Associate and Disassociate steps back on** and re-creates deleted ones; after a
   managed import, check them. Do so after every import of `NToNMultiSelectWithPlugin`, upgrades included, and turn
   them off again where needed. Imports do not touch the steps made on the [steps page](#the-steps-page).
4. For the steps made on the steps page, the page is the simpler way: its **Remove** buttons delete the three steps of
   a table in one go, and **Create** makes them again, or turns them back on (where it can create steps: not in a
   managed installation, see [The steps page](#the-steps-page)).

To turn a step off:

1. Go to [make.powerapps.com](https://make.powerapps.com), select the environment, then **Solutions**.
2. Open *N:N Multi-Select*: the one whose name is `NToNMultiSelectWithPlugin` (or the solution that holds the step,
   for steps made on the steps page that are in a solution of your own).
3. Select **Objects**, then **Plug-in steps**.
4. Select only the step, for example *N:N Multi-Select names copy: Delete 1 of 2 (find linked records) for
   &lt;table&gt;*, then select **Turn off**. **Turn off** is offered only while a single step is selected.

   ![The plug-in steps of NToNMultiSelectWithPlugin in development: Associate, Disassociate and the three steps made on the steps page for one table, Delete 1 of 2 for ntn_demoskill selected and Turn off on the command bar](docs/images/plugin-steps.png)

   The picture shows `NToNMultiSelectWithPlugin` in a development environment: the Associate and Disassociate steps,
   and the three steps the steps page made there for one table (*... for ntn_demoskill*). *Delete 1 of 2 (find linked
   records) for ntn_demoskill* is selected, with **Turn off** on the command bar.
5. Repeat for each step to turn off, for example *Delete 2 of 2 (update their names)* of the same table.

To turn a step back on later, select it on its own and select **Turn on**. To delete a step instead (unmanaged
installation only), select it, choose **Remove** → **Delete from this environment** and confirm.

Steps made on the page can be turned off here like any other step; the page then shows them *Off* (one with other
settings, such as an Update step made before 1.2.2, shows *Other settings* also when it is off), **Create** on the page
turns them back on where it can create steps, and its **Remove** buttons delete them.

**Removing the plug-in and keeping the control.** For an environment that does not need the plug-in at all, use the
solution without the plug-in. Where `NToNMultiSelectWithPlugin` is installed:

* **Managed:** turn its steps off instead, as above: the Associate and Disassociate steps, and the Delete and Update
  steps of your tables. The control then writes the names itself, as with the solution without the plug-in. Deleting
  `NToNMultiSelectWithPlugin` removes the control too, even when the solution without the plug-in is installed, and
  Dataverse refuses it while forms use the control (see [Uninstall](#uninstall)).
* **Unmanaged:** first remove the steps made on the [steps page](#the-steps-page) (**Remove all the steps made
  here**): they depend on the plug-in, and Dataverse refuses to remove it while they exist. Then open
  `NToNMultiSelectWithPlugin`, delete its Associate and Disassociate steps one at a time, then the plug-in assembly
  `NToNMultiSelect.NamesCopy` and the steps page `kv_/NToNMultiSelect/namescopysteps.html` (**Remove** → **Delete from
  this environment**), then delete the solution itself, and `NToNMultiSelectTableSteps` if the steps page made one.
  The control and the form library stay in the environment.

### What the plug-in does not cover

* **Deletes and renames of linked records** whose table has no Delete and Update steps made on the
  [steps page](#the-steps-page): the solution has the link steps only. Host columns keep the deleted or old name until
  their links next change. The form itself always shows the current links and names, and the next change in the
  control writes them.
* **Renames of a table whose name no update can set**, other than contact, user and lead (whose first, middle and last
  names are followed): no Update step can follow them, so the steps page makes only the table's Delete steps.
* **Records linked before** the solution was installed, or before *Copy names into the host column* was turned on,
  keep their old text until their links change. Fill them once, for example with a flow.
* **Operations that bypass custom plug-ins**, such as imports or integrations that use `BypassCustomPluginExecution`,
  or data migrations with plug-ins turned off, are not copied.
* **Large deletes and renames**: the limits under [Deleting linked records](#deleting-linked-records-the-delete-steps)
  and [Renaming linked records](#renaming-linked-records-the-update-step).
* **One link request with very many records**: more than about 1,000 host records in one Associate or Disassociate
  request can reach the 2-minute limit of synchronous plug-ins, and the whole request is rolled back (see
  [Limitations](#limitations)).

## Messages

The control explains every problem in the user's language. Problems with a change appear under the field (a change
that fails is undone). Problems with the list appear in the list, including a view, FetchXML filter, Extra OData
filter or *Columns to show* that cannot work. A missing or wrong relationship name appears in the field itself.
The [technical reference](docs/NToNMultiSelect%20-%20Technical%20Reference.docx) lists every text the control shows,
in English and French (Appendix A). The failures below were produced on purpose in a development environment.

**Connection lost while saving a pick:**

![Connection lost](docs/images/message-network.png)

**Missing privilege** (the privilege is named in brackets):

![Missing privilege](docs/images/message-permission.png)

**Throttled by Dataverse** (service protection limits), after the control's own retries:

![Server busy](docs/images/message-server-busy.png)

**The link was saved, but the names could not be copied into the host column** (the same message, with a reason about
reading, appears when the saved links could not be read just before the copy):

![Names copy failed](docs/images/message-copy-failed.png)

**A record made with + New that the list does not offer:**

![Created but not offered](docs/images/message-not-offered.png)

**Maximum selections reached:**

![Maximum reached](docs/images/message-maximum.png)

**Settings that cannot work**, for example a wrong relationship name or a view that does not exist (the messages list
the valid names and the views with their ids):

![Wrong relationship name](docs/images/message-wrong-relationship.png)

![View not found](docs/images/message-view-not-found.png)

**A column in *Columns to show* that cannot be shown** (a name the related table does not have, or a column that can't
be shown under the options, such as rich text), in the list: "The table &lt;table&gt; has no column
"&lt;column&gt;" that can be shown under the options. Enter the logical name of a text, choice, yes/no, number, date
or lookup column."

**The names copy plug-in could not copy the names** (solution with the plug-in): the link is undone, and the message
under the field gives the plug-in's reason, which starts with "N:N Multi-Select could not ...", for example "N:N
Multi-Select could not copy the names into &lt;table.column&gt;: &lt;reason&gt;".

**In the Lookup design**, the same messages show in the same places: a change that failed under the field, with
**Dismiss**; problems with the list in the list; a setting that cannot work, such as a wrong relationship name, in red
under an empty box. The list has no line for *Maximum selections* ([Maximum selections](#maximum-selections)). One
message is its own: without check boxes, when the next pages of a large table hold only records already selected, the
list stops loading them after ten pages and says "Too many records match. Type more characters to narrow the
search.", with *More...* at the bottom to go on. *Chip text columns* that can't be shown show no message:
the chips show the names alone, and the browser console says why ([Lookup design](#lookup-design)).

## Upgrade

### Upgrading from 1.2.1 or 1.2.0

This version is 1.2.2 (the solutions are 1.2.2.0), so it installs over both like any update. Import the package over
the installed solution: the same solution and the same kind as before (managed over managed, unmanaged over
unmanaged). After an unmanaged import, select **Publish all customizations**.

The forms keep the control and their settings. From 1.2.1, users can notice one change: where the column has a
description (the field's tooltip), every text that shows the field's label now shows the label alone, as the form does,
in each user's language. Power Apps gives a control the label and the description as one text, and 1.2.1 showed all of
it: in the Lookup design, in the heading of the list with *List header* = `label`, in "Look for &lt;field label&gt;"
and in the tooltip on the values, and in both designs, in the messages that name the field. *List header* = `label and
tooltip` shows both. Screen readers still hear both, as in the native multi-select choice field.

1.2.2 also fixes:

* **Classic design:** the first click on a button, a check box or a link below a field that had just been used did
  nothing, because the field went back to one line under the mouse. When a change failed while the list was open, the
  list hid the message under the field, and the next pick removed it; the list now closes, so that the message shows,
  and ↓, Enter or Space goes on from the row the keys were on. In a narrow field, *+ New* with a long table name was cut
  off; it now ends with an ellipsis, and its tooltip shows all of it. On a read-only field, the keyboard fell off a
  value's link when the values were read again.
* **Lookup design:** with *Search row* = On click, the first click on "+N", and on the arrow that folds the values
  again, did nothing, nor did the magnifier in Safari after a pick. With *Search row* = On hover or On click, a list
  opened by a click on a field right below could show a little too low. With *Checkboxes* and Select all, after a change
  that failed, the same keys as before could select every record listed. A middle click on a value's name opened no tab
  in Chrome and Edge on Windows. Turning the mouse wheel over a short list scrolled the form behind it, which closed the
  list. After the list failed to load, the magnifier and Enter didn't try again while the list was open. With the only
  value removed at *Maximum selections*, text typed while the removal was being saved was lost.
* **Both designs:** dragging the scroll bar of the selected values could open the list. A very long word in a message
  stuck out of a narrow field. In Safari, a click on Select all (and on "+N" in the Classic design) could be lost while
  picks were being saved.
* **Save the selection = With the record:** the message about changes that could not be saved stayed after a later save
  had written them. So did the message about names that could not be copied.
* **Copy names into the host column, without the plug-in:** a change made in a subgrid of the form was not copied when
  the field already showed the same change, waiting for the save, or when the record was closed right after it.
* **Names copy plug-in:** when one request renamed several linked records, the host columns could keep some of the old
  names (see *The Update steps of the linked tables* below).

From 1.2.0, the Lookup design changes too: every click on a chip's × removes a value, however fast. The second click of
a double-click removes the value whose × the chips closing up bring under the pointer, as the Classic design always did;
1.2.0 ignored the second click of any double-click on a chip, so a double-click on an × removed one value only. A
double-click on a chip's name still opens its record once, and a fast second click that lands on a name opens nothing; a
middle double-click opens one tab, as before.

For the solution with the plug-in: its assembly keeps version 1.0.0.0, and its content is the same as in 1.2.0. An
unmanaged import turns its Associate and Disassociate steps back on and re-creates deleted ones; after a managed
import, check them. If they were turned off, turn them off again ([Turning steps off](#turning-steps-off)). The import
does not touch the steps made on the [steps page](#the-steps-page), unless they were deployed inside
`NToNMultiSelectWithPlugin`: then add them to a solution of your own and deploy that first, as the upgrade removes the
components the package doesn't contain.

**The Update steps of the linked tables.** After the import, open the steps page in development: an Update step made
before 1.2.2 shows *Other settings: Create updates it* (those of contacts, users and leads made with 1.2.0 or 1.2.1
already run after the update, and show *On*). Tick the tables, select **Create or update the steps of the ticked
tables**, and deploy the steps with your solution again. The step then runs after the update, with an image of
the name before it, so that the host columns get every new name when one request renames several records. Until then, it
goes on following renames made one at a time. **Create** also turns on steps that were off, and the page opens with
every linked table ticked: untick the tables to leave alone, and turn off again any step that should stay off
([Turning steps off](#turning-steps-off)).

The new version takes effect when the customizations are published. A user's first page load after that can still
run the old version; from the next load on, it runs 1.2.2. Users who still see the old behaviour reload the page once
more.

### Upgrading from 1.1.0

This version is 1.2.2 (the solutions are 1.2.2.0), so it installs over 1.1.0 like any update. Import the package over
the installed solution: the same solution and the same kind as before (managed over managed, unmanaged over
unmanaged). After an unmanaged import, select **Publish all customizations**.

The forms keep the control and their settings. The ten new settings (*Design*, *Checkboxes*, *Search row*,
*Magnifier*, *+N*, *Table icons*, *List header*, *Chip text columns*, *Chip text format* and *Chip text separator*)
take their defaults: with *Design* = Classic, the control looks and behaves as 1.1.0 did. Set *Design* to Lookup on the
forms where you want the look of the native lookup ([Lookup design](#lookup-design)). *Open selected records* = Yes is
now called *Yes, in a new tab* and works as before; *Yes, in a dialog* is new, and so is the value *No, and no strip at
the bottom of the list* of *Show + New button*.

Changes on every form, whatever the new settings say:

* **Renames are left to the plug-in.** When the field read the saved links again, 1.1.0 copied a rename it found into
  the host column if the new name changed the order of the names, and not otherwise. 1.2.0 writes the names then only
  for links added or removed elsewhere; the names copy plug-in's Update step copies renames
  ([Copy names into the host column](#copy-names-into-the-host-column)).
* **No names in the first, middle or last name.** The control and the plug-in no longer write the names into the
  first, middle or last name of a contact, user or lead, as they never wrote them into the record's own name.
* **Placeholder.** A *Placeholder* of "Select or search options" (or its French text; case, accents and spaces don't
  matter) now shows that text in each user's language, English or French, instead of as entered.
* **The field's name in messages.** Where the column has a description, the messages that name the field show its label
  alone, without the description.
* **Fixes.** Select all, with *Maximum selections*, counts a required field's last value whose removal is held back, so
  it is no longer offered when picking every listed record would go over the limit. A record made with *+ New* whose
  name is blank shows "(No name)". *Columns of the view* works with views that have very many columns (only their
  first 25 are looked at). A `Retry-After` header made of spaces no longer means an immediate retry, and a cancelled
  request stops at once, also during a throttling pause. The form library compares the column names given to its On
  Load handler in any case, without the spaces around them, and a control it can't restart no longer keeps it from
  restarting the others. The fixes of 1.2.2 for the Classic design and for both designs apply too ([Upgrading from
  1.2.1 or 1.2.0](#upgrading-from-121-or-120)).

For the solution with the plug-in: its assembly keeps version 1.0.0.0, but its content is new (the first link after a
quiet spell costs about as much as any other, renames of linked contacts, users and leads are followed, and a control
turned off for every client doesn't count: see [Configuration](#configuration) and
[Renaming linked records](#renaming-linked-records-the-update-step)), and importing the 1.2.2 package brings it in. An
unmanaged import turns its Associate and Disassociate steps back on and re-creates deleted ones; after a managed
import, check them. If they were turned off, turn them off again ([Turning steps off](#turning-steps-off)). The import
does not touch the steps made on the [steps page](#the-steps-page), unless they were deployed inside
`NToNMultiSelectWithPlugin`: then add them to a solution of your own and deploy that first, with the steps as they are,
as the upgrade removes the components the package doesn't contain.

**The Update steps of the linked tables.** After the import, open the steps page in development and select **Create or
update the steps of the ticked tables**, as described under [Upgrading from 1.2.1 or
1.2.0](#upgrading-from-121-or-120), then deploy the steps with your solution again. The Update step made with 1.1.0 for
a linked contact, user (`systemuser`) or lead table never ran: until then, renames of those records are not copied. In
test and production, import the 1.2.2 package before that solution: the plug-in of 1.1.0 and earlier does nothing in a
step that runs after the update. Steps made on the page in test or production itself (1.0.0 and 1.0.1 allowed it) have
the same ids and block that import: right before it, select **Remove all the steps made here** on the page there.

The new version takes effect when the customizations are published. A user's first page load after that can still
run the old version; from the next load on, it runs 1.2.2. Users who still see the old behaviour reload the page once
more.

### Upgrading from 1.0.1

Version 1.2.2 also installs over 1.0.1 like any update, in the same way: import the package over the installed
solution, the same solution and the same kind as before, and after an unmanaged import select **Publish all
customizations**. Everything in [Upgrading from 1.1.0](#upgrading-from-110) applies, and so do the changes of 1.1.0:

The forms keep the control and their settings. The seven settings added in 1.1.0 (*Save the selection*, *Write the
links*, *Columns under each option*, *Columns to show*, *Search the columns under each option*, *Names separator* and
*Load the list*) take their defaults, with which the control saves, loads and lists the records and joins the names as
1.0.1 did; set them on the forms where you want them. One change shows with the defaults: the field no longer shows a
grey note under it. "Your selections are linked when you save the record." (on a new record) and "Not available while
you're offline." are gone; a new record's picks are still linked when it is saved, and the field is still read-only
offline.

For the solution with the plug-in: its assembly keeps version 1.0.0.0, and its content is new (since 1.1.0 it also
reads *Names separator* from the forms); the notes above on its steps apply.

### Upgrading from 1.0.0

Version 1.2.2 also installs over 1.0.0 like any update, in the same way: import the package over the installed
solution, the same solution and the same kind as before, and after an unmanaged import select **Publish all
customizations**. The forms keep the control and its settings, and the settings added since 1.0.0 take their defaults.
The notes above on the plug-in's steps and on the first page load after the publish apply too.

### Replacing an installed copy of the same version

Dataverse keeps the old code component when a solution with the same control version is imported, so a rebuilt package
that keeps the installed version (for example a corrected 1.2.2 over an installed 1.2.2) needs the old copy removed
first:

1. Note the control's settings on each form that uses it (relationship schema name, view, FetchXML filter and the
   other settings), and whether the form uses the form library and the parameter of its On Load handler.
2. Remove the control from those forms: step 1 of [Uninstall](#uninstall).
3. Delete the installed code component:
   * Unmanaged: open the solution, select the custom control `kv_KV.NToNMultiSelect` and choose **Remove** →
     **Delete from this environment**. The solution, the form library and the plug-in can stay; the import replaces
     them.
   * Managed: delete the solution, as in step 2 of [Uninstall](#uninstall). If more than one N:N Multi-Select
     solution is installed, delete them all; otherwise the old control stays and the import does not replace it.
4. Import the new package, with or without the plug-in. After an unmanaged import, select **Publish all
   customizations**.
5. Add the control to the forms again with the same settings, and the form library where it was used, then **Save and
   publish**.
6. Reload the app with Ctrl+F5. If the old behaviour still shows, clear the site data of the environment in the
   browser (F12 → **Application** → **Storage** → **Clear site data**) and reload.

The plug-in assembly and its Associate and Disassociate steps need no removal of their own: in an unmanaged
installation the import of the solution with the plug-in replaces them, and in a managed installation deleting the
solution removes them and the import brings them back. An unmanaged import turns the Associate and Disassociate steps
back on and re-creates deleted ones; after a managed import, check them. If they were turned off, turn them off again
([Turning steps off](#turning-steps-off)). The import does not touch the steps made on the
[steps page](#the-steps-page), unless they were deployed inside `NToNMultiSelectWithPlugin`.

**Managed installations and the steps made on the steps page.** Step 3 deletes the solution with the plug-in, and
Dataverse refuses to remove the plug-in while those steps exist, so remove them first, as in step 2 of
[Uninstall](#uninstall): **Remove all the steps made here** on the page; steps deployed with a managed solution of
your own are removed from that solution in development, which you then deploy again. After the import, deploy them
again with your solution; in development, create them again on the page (they get the same ids). Steps created on the page in test or production would block a
later import of the same steps from development.

To add the plug-in to an environment that has the solution without it, see [Which solution](#which-solution).

### Releasing a new version of your own

1. Raise `version` in `control/NToNMultiSelect/ControlManifest.Input.xml` (for example 1.2.3). The build stamps the
   same number into the solution (1.2.3.0) and the form library.
2. Run `node scripts/build.mjs`, and then `node scripts/build-with-plugin.mjs` for the solution with the plug-in.
3. Import the new package over the installed solution, the same kind as before (managed over managed, unmanaged over
   unmanaged). For the unmanaged package, select **Publish all customizations** afterwards. An unmanaged import turns
   the Associate and Disassociate steps back on and re-creates deleted ones; after a managed import, check them. If one
   of them was turned off, turn it off again (the steps made on the steps page need nothing, as long as they are not
   inside `NToNMultiSelectWithPlugin`).

**Always raise the version.** Dataverse does not replace a code component when a solution with the same control
version is imported, so the old bundle would stay in place.

## Uninstall

1. **Remove the control from every form.** On each form that uses it, select the host column → **Components** →
   open the menu (⋮) of *N:N Multi-Select* and select **Delete** (the component's menu, not Delete on the command bar,
   which removes the whole column from the form). If the form library was added, remove its On Load handler and the
   library as well. Save and publish each form.

   <img src="docs/images/remove-1-component.png" alt="Delete the component from the column" width="230">
2. **Remove the solution.** For the solution with the plug-in, first remove the steps made on the
   [steps page](#the-steps-page): open it and select **Remove all the steps made here**. They depend on the plug-in,
   and Dataverse refuses to uninstall it while they exist. The page skips steps that came with a managed solution of
   your own: remove them from that solution in development and deploy it again, or delete that solution.
   * Managed: **Solutions** → **Managed** → select *N:N Multi-Select* → **Delete**. This removes the control and the
     web resource and, for the solution with the plug-in, also the plug-in assembly, its Associate and Disassociate
     steps and the steps page. If both are installed (two rows named *N:N Multi-Select*, with the names
     `NToNMultiSelect` and `NToNMultiSelectWithPlugin`), delete both: deleting `NToNMultiSelectWithPlugin` removes the
     control too, even while `NToNMultiSelect` is installed (to stop only the plug-in, turn its steps off instead, see
     [Turning steps off](#turning-steps-off)). Then delete `NToNMultiSelectTableSteps` too if the steps page made one
     (it holds steps only).

     ![Managed solutions](docs/images/uninstall-managed-1.png)
   * Unmanaged: deleting the solution removes only the container. Delete the components themselves first: open the
     solution, select the custom control `kv_KV.NToNMultiSelect` and choose **Remove** → **Delete from this
     environment**, then do the same for the web resource `kv_/NToNMultiSelect/formloader.js`. For the solution with
     the plug-in, delete its Associate and Disassociate steps one at a time, and then the plug-in assembly
     `NToNMultiSelect.NamesCopy` and the steps page `kv_/NToNMultiSelect/namescopysteps.html`, the same way. Then
     delete the solution (every N:N Multi-Select solution that is installed, and `NToNMultiSelectTableSteps` if the
     steps page made one) and select **Publish all customizations**.

     ![Delete a component from the environment](docs/images/uninstall-unmanaged-1.png)

Dataverse refuses the delete while a form still uses a component, or while plug-in steps still depend on the plug-in;
**Show dependencies** lists them.

Uninstalling does not touch data: the links are stored in the N:N relationship and stay, as does any text in the host
columns. The publisher `KV` stays in the environment and can be deleted separately once no solution uses it.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| An old version of the control (or form) still shows after an update | The browser cached it. Reload with Ctrl+F5. If that is not enough, press F12 → **Application** → **Storage** → **Clear site data** (this signs the user out of that site), then reload |
| "Error loading control"; console: "Could not find/invoke ... constructor" | The environment did not deliver the control's bundle. Add the [form library](#form-library-optional) |
| An update made no difference | The control version was not raised, so Dataverse kept the old bundle. Raise the version, rebuild and import again. To install a rebuilt package over an installed copy of the same version, remove the old copy first ([Replacing an installed copy of the same version](#replacing-an-installed-copy-of-the-same-version)) |
| "... is not a many-to-many relationship of ..." | The schema name is wrong or belongs to another table. The message lists the valid names |
| A view name is not found, or is reported as translated | Enter the view's id instead of its name |
| The form cannot be saved while the field is empty | The host column is required (Business Required, a business rule, or a step of a business process flow), so a value must be picked, which is what a required column is for. To make the field optional, make the column optional |
| A removed value comes back after leaving the record | The host column is required and it was the last value: its removal is only sent once another value is saved ([A required host column](#a-required-host-column)). With *Save the selection* = With the record, leaving the record without saving drops every change made since the last save ([Save the selection](#save-the-selection-with-the-record)) |
| "You don't have permission ..." with a privilege name | The user's security role lacks that privilege (for example `prvAppendToContact`) |
| The field is read-only although the form can be edited | Column security secures the host column and the user's field security profile does not allow Update on it. Allow Update, or use a host column that is not secured ([Column security](#column-security-on-the-host-column)) |
| At the limit of *Maximum selections*, the other rows stay greyed out after a value was removed | A record keeps its place until its removal is saved, usually a fraction of a second. After a change that failed with a lost connection, a timeout or a server error, which the server may have saved all the same, the place is held until the control has read the saved links again: it tries again after 1, 3 and 9 seconds, and then with the next read of the links, for example when the connection comes back or the record is opened again ([Maximum selections](#maximum-selections)) |
| A record has more links than *Maximum selections* | The limit is checked only in the control, by each copy of the field on its own: two copies of the field on one form, two browser tabs or two users can together go over it, and subgrids, imports, flows and integrations are not limited. Links made before the limit was lowered stay. To make it hold everywhere, enforce it on the server ([Enforcing the rules on the server](#enforcing-the-rules-on-the-server)) |
| With *Save the selection* = With the record, picks are still saved at once | The field is in a dialog, a side pane or quick create, on an Appointment, Recurring Appointment or Service Activity form, or on the form twice (or another field on the form edits the same relationship), or, in an app with *Async save handler* on, its host column is the record's own name (or, on a contact, user or lead, its first, middle or last name): there changes are saved at once ([Save the selection](#save-the-selection-with-the-record)) |
| The form's OnSave scripts run twice (a record created twice, a question asked twice) | *Write the links* is *Before the record is saved*: the control cancels the user's save once its OnSave handlers have run, writes the links, then saves the record again, so the OnSave handlers run in both saves. Use *After the record is saved* unless a plug-in, flow or script needs the links to exist at the moment the record is saved ([Write the links](#write-the-links-before-or-after-the-records-save)) |
| With *Write the links* = Before the record is saved, the links are written after the record's save | The app has *Async save handler* on, where Before acts like After; or the save was not the user's own Save, Save & Close or Save & New: the auto-save, leaving the record, *Save and continue* in the form's prompt, the save of a command such as Deactivate or Assign, or a save started by a script ([Write the links](#write-the-links-before-or-after-the-records-save)) |
| *Columns to show* gives "The table ... has no column "..." that can be shown under the options" | The name is not the logical name of a column of the related table, or the column can't be shown under the options: rich text (multiple lines of text in the rich text format, or the body of an e-mail), an image or a file. Enter a text, choice, yes/no, number, date or lookup column ([Columns under each option](#columns-under-each-option)) |
| A column of the view is missing under the options | Only the first three columns of the view that can be shown are used, among its first 25 columns. The name column (already the first line), rich text, image and file columns, hidden columns and columns of linked tables are passed over ([Columns under each option](#columns-under-each-option)) |
| The list loads slowly with columns under each option | A multiple lines of text column is read in full for every record listed, although the line under the name keeps only its start (at most 300 characters), so long texts make the list slower to load. Show a shorter column instead ([Columns under each option](#columns-under-each-option)) |
| The field looks like a multi-select choice, not like a lookup | *Design* is Classic, the default. Set it to Lookup ([Lookup design](#lookup-design)) |
| In the Lookup design, the records already selected are not in the list | As in the native lookup: with *Checkboxes* Off (the default), a record leaves the list once it is selected. Set *Checkboxes* to On to tick and untick records in the list ([Lookup design](#lookup-design)) |
| In the Lookup design, the search box says "Select or search options", not "Look for ..." as in the native lookup | It is the default in both designs. Enter "Look for" in *Placeholder* to show the native lookup's "Look for &lt;field label&gt;", in each user's language, or enter a text of your own |
| In the Lookup design, the list has an empty strip at its bottom | The native lookup keeps that strip too. Set *Show + New button* to *No, and no strip at the bottom of the list* to end the list after its last record |
| In the Lookup design, the search box is missing | *Search row* is On hover or On click: the search box shows when the pointer is over the field, or once it is clicked. Without *Checkboxes*, it also goes once *Maximum selections* is reached, and comes back when a value is removed |
| The chips show the names alone although *Chip text columns* is set | *Design* is Classic, where chip text doesn't show; a name in the setting is not the logical name of a column of the related table, or the column can't be shown (rich text, an image or a file); or Dataverse refused a read with them. The browser console says which (a warning that starts with "[NToNMultiSelect] Chip text columns"). A record with no value in those columns shows its name alone too ([Lookup design](#lookup-design)) |
| The names column is not updated for links made outside the form | `NToNMultiSelectWithPlugin` is not installed, its Associate and Disassociate steps are turned off, or no active form has *Copy names into the host column* set to Yes for that relationship (with the relationship name typed under *Static value*, and the control shown on at least one client: Web, Mobile or Tablet). After publishing a form change, wait up to 2 minutes |
| The names are never copied into the host column, although *Copy names into the host column* is Yes | The host column is the record's own name (the table's primary name column) or, on a contact, user or lead, its first, middle or last name: the control and the plug-in never write the names there, and the browser console says so. Use a text column of its own ([Add the control to a form](#add-the-control-to-a-form)) |
| A linked record can't be deleted or renamed: "N:N Multi-Select could not copy the names into &lt;table.column&gt; of &lt;table&gt; &lt;id&gt;: ..." | That host record can't be updated: read-only once closed (a resolved case, a closed quote), or refused by a plug-in, real-time workflow or business rule of its table. Reopen it, or turn the table's Delete and Update steps off ([Turning steps off](#turning-steps-off)): the host records then keep the deleted or old name |
| The names column still shows a record that was deleted | The record's table has no Delete steps (create them on the [steps page](#the-steps-page)), its Delete steps are turned off, or the deleted record had more linked records than its delete could update (about 300–350 within the 30-second budget, at most 5,000). The name goes when those records' links next change |
| The names column still shows a record's old name | The record's table has no Update step (create it on the [steps page](#the-steps-page)), its Update step is turned off, or the renamed record had more linked records than its rename could update (about 300–350 within the 30-second budget, at most 5,000). The Update step must have the settings 1.2.2 gives it: the page shows one that doesn't as *Other settings: Create updates it* (one made earlier can leave old names when one request renames several records, and one made with 1.1.0 for a contact, user or lead table never ran). A table whose name no update can set shows *Renames can't be followed*. The control itself never copies a rename when it reads the links again. The old name goes when those records' links next change |
| The names column misses a name although its link is saved | The page was left while the control was still saving (**Leave** in the browser's prompt), or the browser or app closed without asking (a crash, the mobile app closed), before the control wrote the names: it writes them once the last link of a batch is saved, and the names copy plug-in leaves the control's own links to it. Or a link was made elsewhere in the moment between the control's read of the saved links and its write. In both cases the names are written with the record's next change of links ([Limitations](#limitations)) |
| Deletes or renames of a linked table take longer | The Delete and Update steps made for that table on the [steps page](#the-steps-page) rewrite the names of the records linked to a deleted or renamed record, about 0.1 s per record ([Time trade-offs](#time-trade-offs-what-each-step-costs)). Deletes and updates of other tables, and updates that do not set the name, pay nothing. If the steps page warns about Delete or Update steps it did not make, see the next row |
| The steps page lists Delete or Update steps that it did not make | The plug-in has Delete or Update steps registered another way, for example by hand with the Plugin Registration Tool. Those that are on run as well as the steps made on the page: a table that has both is handled twice (same result, twice the time), and a step for every table makes every delete or update in the environment slower. Turn off or delete the ones you no longer need, in the solution's plug-in steps or with the Plugin Registration Tool ([Turning steps off](#turning-steps-off)); the page never changes them |
| **Turn off** is not offered for the plug-in steps | The command is only offered when a single step is selected. Select one step, turn it off, then select the next one ([Turning steps off](#turning-steps-off)). For the steps made on the [steps page](#the-steps-page), its **Remove** buttons delete the three steps of a table in one go |
| Steps that were turned off are on again | `NToNMultiSelectWithPlugin` was imported again. An unmanaged import turns the Associate and Disassociate steps back on and re-creates deleted ones; after a managed import, check them. Steps made on the steps page are not touched. [Turn them off](#turning-steps-off) again |
| A request that links or unlinks very many records at once is rolled back | Each host record is rewritten in the same transaction, about 80–100 ms each: more than about 1,000 host records in one request can reach the 2-minute limit of synchronous plug-ins. Link in smaller batches ([Limitations](#limitations)) |
| The steps page says "The names copy plug-in is not installed in this environment" | Import `NToNMultiSelectWithPlugin` first, then open the page again |
| The steps page says "Open this page at your environment's address" | It was opened somewhere it cannot reach Dataverse, for example a preview in the maker portal or the file opened from disk. In a browser where you are signed in to the environment, open `https://<your environment>/WebResources/kv_/NToNMultiSelect/namescopysteps.html` ([The steps page](#the-steps-page)) |
| The steps page says "You do not have the privileges to change plug-in steps or solutions" | Only System Administrators can create or remove steps; the default System Customizer role has no privilege to create, change or delete plug-in steps, and Dataverse refuses the others. Ask a System Administrator |
| The steps page shows a step "On &lt;message&gt;, not &lt;its message&gt;: Remove, then Create", and Create skips its table | Another tool, for example the Plugin Registration Tool, put that step on another message, and a step's message cannot be changed. The page deletes a step only when you remove it: tick the table, select **Remove the steps of the ticked tables**, then **Create or update the steps of the ticked tables**. Create makes the three steps again on their own messages, with the same ids, in the solution new steps go into; add them to your own solution again if they were in one and new steps go elsewhere ([The steps page](#the-steps-page)) |
| After the upgrade to 1.2.2 or later, the steps page shows the Update step of the linked tables as "Other settings: Create updates it" | That step now runs after the update, with an image of the name before it, so that the host columns get every new name when one request renames several records. Tick the tables and select **Create or update the steps of the ticked tables** (in development, then deploy the steps with your solution; until then, test and production show *Other settings*) ([The steps page](#the-steps-page)) |
| The steps page shows "Renames can't be followed", or "Never runs: Remove, then Create", for a table's Update step | Dataverse makes that table's name itself, and no update can set it, so no Update step can follow its renames (contact, user and lead are followed through their first, middle and last names). The page makes only the table's Delete steps. For "Never runs", remove the table's steps, then Create makes its Delete steps again ([The steps page](#the-steps-page)) |
| Uninstall of the plug-in is refused because steps depend on it | Steps made on the [steps page](#the-steps-page) depend on the plug-in. Open the page, select **Remove all the steps made here**, then uninstall again. Steps that came with a managed solution of your own are skipped by the page: remove them from that solution in development and deploy it again, or delete that solution ([Uninstall](#uninstall)) |
| A link, delete or rename is undone with "N:N Multi-Select could not ..." | The names copy plug-in could not read the form settings or the links, or could not write the host column (for example, another plug-in or a rule refused the update of the host record). The message gives the reason |

The control logs to the browser console with the prefix `[KV.NToNMultiSelect]` (its warnings about *Chip text
columns* with `[NToNMultiSelect]`), and the form library with `[KV.NToNMultiSelect loader]`. The plug-in writes to the
plug-in trace log when that log is turned on in the environment.

## Limitations

* **Where it runs.** Model-driven app forms (browser, phone and tablet). Not canvas apps, Power Pages, views or
  editable grids.
* **Relationships.** Native many-to-many (N:N) relationships only, one per control. A many-to-many link built from a
  custom table and two one-to-many relationships is not supported.
* **Rules.** The view, the filters, *Show inactive records* and *Maximum selections* apply only in this control.
  Subgrids, imports, flows, integrations and the Web API can still link any record (see
  [Enforcing the rules on the server](#enforcing-the-rules-on-the-server)). *Maximum selections* is checked by each
  copy of the field on its own, with the links it knows: two copies of the same field on one form, two browser tabs or
  two users can together go over it ([Maximum selections](#maximum-selections)).
* **Names copy without the plug-in.** *Copy names into the host column* follows only changes made with this control
  and with subgrids on the same form. Records linked elsewhere, or before the setting was turned on, keep their old
  text until their selection changes here, and so do renamed records. The text holds only the records the editing
  user can see.
* **Names copy with the plug-in.** Links made elsewhere are copied by the plug-in, with every linked name. Changes
  made with the control (and in a subgrid of the same form, which the control writes last) hold the names the editing
  user can see. Deleting or renaming a linked record updates the copies only when its table has the Delete and Update
  steps made on the [steps page](#the-steps-page), and renames of a table whose name no update can set (other than
  contact, user and lead) are not followed; records linked before the plug-in was installed keep their old text until
  their links change, and operations that bypass custom plug-ins are not copied.
* **Leaving the page while it saves.** The control writes the names into the host column once the last link of a
  batch is saved: about 0.1–0.3 s after a single pick, up to many seconds after a Select all of hundreds of records.
  Closing or reloading the browser tab before then asks for confirmation. When the user leaves anyway (**Leave** in
  the browser's prompt), or the browser or the app closes without asking (a crash, the mobile app closed), the links
  already saved stay, but the host column can miss their names until the record's links next change. The names copy
  plug-in, when installed, does not fill them in: it leaves the control's own links to the control
  ([the tag](#copy-names-into-the-host-column)). Only writing the names on the server for every link would cover this;
  that is not done, because it would cost about 70 ms per link. Link requests and an update of the column that are
  already on their way are finished by the browser (`keepalive`).
* **Names copy and changes made at the same moment.** A change made elsewhere between the control's read and its write
  makes Dataverse refuse the write, and the control reads again and writes the names saved now. When the record keeps
  changing (refused again after three more tries), the control reports that the names could not be copied, and the
  next change writes them ([Copy names into the host column](#copy-names-into-the-host-column)).
* **A required host column** is checked in the browser, with the links the control knows. Two removals in different tabs
  or by different users within about 0.1–0.3 s of each other, or a removal in a tab that was left open while two or
  more values were removed elsewhere, can still leave the record without a value (the form then blocks the save, but
  the links are gone). Subgrids, flows, imports and the Web API are not checked at all. With two copies of the same
  required field on one form, two narrow timing cases are not covered either, so place it once per form. See
  [A required host column](#a-required-host-column) and
  [Enforcing the rules on the server](#enforcing-the-rules-on-the-server).
* **Deleting and renaming linked records** (the Delete and Update steps). Each delete or rename updates at most about
  300–350 linked records (30 seconds) and never more than 5,000; the others keep the deleted or old name until their
  links next change ([Time trade-offs](#time-trade-offs-what-each-step-costs)).
* **Large link requests** (with the plug-in). One Associate or Disassociate request with very many records (possible
  with the SDK; the control sends one link per request, up to four at a time) rewrites each host record in the same
  transaction, about 80–100 ms each. More than about 1,000 host records in one request can reach the 2-minute limit of
  synchronous plug-ins; Dataverse then rolls the whole request back. Link in smaller batches.
* **Text length.** The copy is cut to the host column's maximum length.
* **Saving.** With *Save the selection* set to At once (the default), each pick is saved immediately, and discarding
  the form's other changes does not undo picks. With *Selection on the form* set to No (the default), the control
  shows the names in the host column on the form without raising its OnChange event, so business rules and OnChange
  scripts on it do not run when records are picked; Event runs them (see
  [Reading the selection in form scripts](#reading-the-selection-in-form-scripts)). With Event, two copies
  of the field on one form can report a change twice or report one copy's part of the selection (after a pick refused
  at a new record's first save, also in the last OnChange), and a field that a business rule hides and shows again
  misses what changed meanwhile (a change saved, a pick refused, a removed last value that comes back): place the
  field once per form, and don't let a business rule hide it, when scripts rely on its OnChange.
* **Saving with the record** (*Save the selection* set to With the record). It is not one transaction: the record's
  save and the links are separate requests. The auto-save also saves the waiting picks. Until the save, subgrids and
  the names that the names copy plug-in copies show the old links. Quick create forms are not supported, and with two
  copies of the field on the form, changes are saved at once. With *Copy names into the host column* set to No,
  removing every value can't show as an unsaved change, although it waits for the next save
  ([Save the selection](#save-the-selection-with-the-record)). In apps with *Async save handler* on, after a new
  record's first save that a handler cancelled without the control seeing it, the picks it carried don't count as an
  unsaved change on their own; a change of the picks counts once that save has said nothing for 60 seconds
  ([Write the links](#write-the-links-before-or-after-the-records-save)).
* **Writing the links before the record is saved** (*Write the links* set to Before the record is saved). The form's
  OnSave scripts run twice for such a save. In apps with *Async save handler* on, Before acts like After, and with
  either value, a save whose only change is the selection still writes the links when a form script cancels it
  ([Write the links](#write-the-links-before-or-after-the-records-save)).
* **New records.** On new records opened in a dialog or side pane, and on new Appointment, Recurring Appointment and
  Service Activity records, the control shows "Save the record first" and records can be picked once the record is
  saved. On quick create forms, which close when they are saved, the control cannot be used to pick, so don't put the
  field on them: there it can only show "Save the record first, then pick values here." A required host column is not
  required on those forms until the record is saved.
* **List.** Each option shows the related table's primary name and, with *Columns under each option*, up to three more
  columns of the record. Rich text columns cannot be shown there, and a multiple lines of text column is read in full
  for every record listed, so a long one makes the list slower to load
  ([Columns under each option](#columns-under-each-option)). The list is sorted by name or in the sort order of the
  view or complete query ([Sort order](#sort-order)). On tables with more than 500 matching records, search matches the
  start of the name by default.
* **Select all.** Offered only when every matching record is loaded and their number is within the Select all limit
  (500 at most), and in the Lookup design only with *Checkboxes* On. Each record is linked with its own request.
* **Lookup design.** No recent records, no *Advanced lookup* link, and no single-record mode: the field can always hold
  several records. *Chip text columns* show on the chips only, not in the list, the search or the names copied into
  the host column, and each one makes the reads of the records bigger ([Lookup design](#lookup-design)).
* **Dialogs and side panes.** On saved records, changes are saved (at once, also with *Save the selection* set to With
  the record), but that form's subgrids are not refreshed or hidden.
* **Column security.** It makes the control read-only for users who may not update the host column; the control does
  not mask the linked records for users who may not read the column.
* **Offline.** Read-only in the mobile app's offline mode.
* **Languages.** English and French; other languages show English. The plug-in's messages are in English. To change
  a text or add a language, see [Change texts or add a language](docs/developer-guide.md#102-change-texts-or-add-a-language)
  in the developer guide.
* **Environments.** Some environments need the [form library](#form-library-optional).
* **Updates.** Every update needs a higher control version ([Upgrade](#upgrade)).

## Enforcing the rules on the server

The rules about which records may be linked (the view, the filters, *Show inactive records*, *Maximum selections*)
apply only in the control, and *Maximum selections* only within each copy of the field: two copies of the same field
on one form, two browser tabs or two users can together go over it. A plug-in of your own closes that gap, because it
runs for every link made anywhere: forms, subgrids, imports, flows, integrations and the Web API.

Links are created and removed with the **Associate** and **Disassociate** messages. These messages cannot be
registered for one table, so a step on them runs for every many-to-many link in the environment. The sample below
checks the relationship name first and returns at once for any other relationship.

A plug-in on **Associate** in the **PreValidation** stage can refuse links that break a rule, such as inactive
records or too many links. The rule then holds everywhere. When the control makes the link, it undoes the pick and
shows the plug-in's message under the field, for example: *Couldn't add "Security". Only active skills can be linked.*

If the rule limits the number of links, replacing a value on a full record needs care in two cases, because the control
then sends the new link before the old one is removed:

* With *Save the selection* = With the record, the rule usually refuses the new link while the removal goes through:
  remove the value and save first, then pick the other record.
* With a required host column, a record keeps its last value until another one is saved. With a limit of 1, let the rule
  accept a second link; otherwise the value can never be replaced.

```csharp
using System;
using System.Linq;
using Microsoft.Xrm.Sdk;
using Microsoft.Xrm.Sdk.Query;

// Associate, primary table none, PreValidation.
public class CheckLinks : IPlugin
{
    private const string Relationship = "new_project_skill";
    private const string RelatedTable = "new_skill";

    public void Execute(IServiceProvider serviceProvider)
    {
        var context = (IPluginExecutionContext)serviceProvider
            .GetService(typeof(IPluginExecutionContext));
        if (!context.InputParameters.TryGetValue("Relationship", out object value)
            || !(value is Relationship relationship)
            || !string.Equals(relationship.SchemaName, Relationship,
                StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var factory = (IOrganizationServiceFactory)serviceProvider
            .GetService(typeof(IOrganizationServiceFactory));
        var service = factory.CreateOrganizationService(null);
        var target = (EntityReference)context.InputParameters["Target"];
        var related = (EntityReferenceCollection)context
            .InputParameters["RelatedEntities"];
        var records = related.Concat(new[] { target })
            .Where(r => r.LogicalName == RelatedTable);
        foreach (var record in records)
        {
            var row = service.Retrieve(RelatedTable, record.Id, new ColumnSet("statecode"));
            if (row.GetAttributeValue<OptionSetValue>("statecode").Value != 0)
            {
                throw new InvalidPluginExecutionException(
                    "Only active skills can be linked.");
            }
        }
    }
}
```

Register it with the Plugin Registration Tool (or `pac plugin`): message **Associate**, primary table **none**, stage
**PreValidation**, synchronous. This sample is not part of either solution; the control works the same way with or
without it, and it works next to the names copy plug-in.

## How it works

* **Existing records**: with *Save the selection* = At once (the default), each pick is saved immediately through the
  Web API (at most 4 requests at a time). Rapid clicking is collapsed, so add → remove → add sends the minimum number of
  requests. A write that fails is **rolled back** and explained under the field; the rest keep going.
* **Saving with the record** (*Save the selection* = With the record): picks and removals wait in the field, and the
  host column on the form holds their names as an unsaved change, so the form's own indicator, prompt and required
  check see them. The control's own OnSave handler takes the waiting changes into the save; a save that another handler
  cancels writes nothing. With *Write the links* = After the record is saved, the links are written once the save is
  done, in the same way as above. With Before the record is saved, a handler that the control adds while the save runs
  comes after every other OnSave handler of that save: when none of them cancelled it, it cancels the save, writes the
  links, and then saves the record again with the same save mode. In apps with *Async save handler* on, and for the other
  saves (the auto-save, leaving the record, a command, a script's save), the links follow the save as with After
  ([Write the links](#write-the-links-before-or-after-the-records-save)).
* **Maximum selections**: the limit counts the selected values and the records that may still end up saved: a
  removal on its way, an undone pick whose link is on its way, and a pick whose save failed in a way that may still
  have saved it, until the saved links are read again. Each copy of the field counts on its own
  ([Maximum selections](#maximum-selections)).
* **Required host column**: on the form, the column holds the names of the saved values, never submitted, so a required
  column blocks saving until something is selected; the removal of the last value waits until another value is saved,
  and a removal that would leave one value reads the saved links first ([A required host column](#a-required-host-column)).
  With *Save the selection* = With the record, the column holds the selection waiting for the save instead.
* **New records**: picks are kept until the record's first successful save, then linked automatically (also with
  Save & Close). If the save is blocked (for example, a required field is empty), nothing is linked and the picks stay
  until the save succeeds. On a quick create form, on a new record opened in a dialog or side pane, and on new
  Appointment, Recurring Appointment and Service Activity records, where the save cannot be followed safely, the
  control shows "Save the record first ..." instead of risking links to the wrong record.
* **Names copy**: one copy per record and host column on the page writes the updates one at a time, so they can never
  arrive out of order, and a value the column is known to hold is not written again. Just before each write it reads
  the record and its saved links (one request) and writes their names with the record's version (`If-Match`), so a
  write that would replace newer names is refused and read again; a failed read leaves the column alone and is
  reported. After
  a link or unlink that failed in a way that may still have saved it, it reads the saved links and writes their names
  too. The update is sent with `keepalive` (bodies up to 60,000 bytes, under the browsers' limit of 64 KiB for such
  requests at a time; a larger one, or one the browser refuses, goes as an ordinary request). While the setting is on,
  each link request carries the [tag](#copy-names-into-the-host-column) for the plug-in, which follows it only when
  the user could write that column themselves. When column security does not let the user update the host column,
  nothing is written. A read of the links that finds records renamed but none added or removed writes nothing, and
  the record's own name, or on a contact, user or lead its first, middle or last name, is never written.
* **+ New**: selecting it closes the list and opens quick create. Until quick create closes, the field keeps its focused
  look and ignores typing, Enter and the chevron; then the focus returns to the search box. The record made in quick
  create is selected only when the list offers it (active records, the extra filter, the view or the FetchXML filter);
  otherwise the control says it was created but not selected.
* **Large tables**: up to 500 selectable rows load once and are filtered instantly (ignoring case and accents). Larger
  tables switch to server-side search with paging on scroll (FetchXML paging cookies with a view or FetchXML, or page
  numbers when the list is sorted on a linked column or with `useraworderby`). As soon as the search text changes, the
  rows of the previous search are removed and the list shows "Loading…" until the new search (sent 300 ms after the
  last key press) answers, so a click, Enter or Select all in that moment cannot link records of the previous search.
  Select all appears only when every matching row is loaded and the count is within the Select all limit. When the
  list settings change while the form is open (a setting bound to a column), the list reloads, and a page still on its
  way for the old settings is dropped.
* **Metadata**: relationship metadata (and a view's query, when one is set, the columns under each option, the chip
  text columns and, in the Lookup design, the related table's plural name and icon) is read once per page load and
  kept in memory. If it turns out to be out of date (for example, the relationship was renamed), the control reads it
  again once.
* **Resilience**: requests that are throttled (honouring Retry-After), hit a gateway error or lose the connection are
  retried up to 3 times. Reads time out after 2 minutes; writes are given a little longer than the 2-minute plug-in
  limit and are never resent after a timeout. An error that would repeat (no permission, offline, server busy) stops
  the rest of that batch and names the cause. After a failed write the control reads the saved links again, because
  a write whose connection was lost, that timed out or that a server or gateway error answered may have been saved all
  the same; while the outcome of such an add is still unknown (it holds a place toward *Maximum selections*), a failed
  read is tried again after 1, 3 and 9 seconds. Failures after the record was closed appear as an app notification.
  When the control cannot start because the server could not be reached, it tries again once after 30 seconds
  and when the connection comes back; a setting that cannot work is reported without retrying.
* **Offline**: read-only.
* **Leaving the page**: while a link (or the names copy) is still being saved, closing or reloading the browser tab asks
  for confirmation. Closing the record or hiding the field does not cancel queued writes. The names are written once
  the last link of a batch is saved (about 0.1–0.3 s after a single pick, up to many seconds after a Select all of
  hundreds of records). Link requests and an update of the host column that are already on their way are finished by
  the browser (`keepalive`). When the user leaves anyway (**Leave** in the browser's prompt), or the browser or app
  closes without asking (a crash, the mobile app closed), the links already saved stay, but the host column can miss
  their names until the record's links next change; the names copy plug-in does not fill them in
  ([Limitations](#limitations)).
* **Safety**: names are rendered as text (no HTML injection). The control is read-only when the form or the field is
  read-only, or when column security does not let the user update the host column.
* **Keyboard** (Classic design, same as native): ↓ or Alt+↓ opens the list with the first row highlighted, Enter opens
  it or toggles the highlighted row, ↑/↓, PageUp/PageDown and Ctrl+Home/End move, Esc closes. Backspace in an empty box
  (with the list closed) moves to the chips (←/→ move, Delete/Backspace removes, Enter opens the record with *Open
  selected records*). Screen readers get combobox and listbox semantics and live announcements.
* **Values after an × or "+N"** (Classic design, same as native): the focus moves to the values, with one highlighted
  by a black border (after an ×, the next value, or the previous one when the last was removed; after "+N", the first).
  ←/→ move the highlight (the first and the last value keep it), Delete/Backspace remove the highlighted value, Escape
  collapses an expanded field, Tab moves to the search box, ↓ opens the list, Enter opens the record with *Open
  selected records*, and typing does nothing. With nothing left, the search box takes the focus. An × or "+N" also
  closes an open list. After "+N" the field stays open until the focus leaves it (a click outside, or Tab away);
  "less" collapses it and keeps the focus and the highlight.
* **Lookup design**: a second view of the same controller (`src/lookupView.ts`). The controller hands it the same
  state as the Classic view and gets the same calls back, so saving, the limit, paging, quick create and the names copy
  are shared; only what the user sees and how the keyboard moves differ ([Lookup design](#lookup-design)). The related
  table's plural name and icon are read only when the field or its list shows one of them. The list keeps its rows
  between openings and is placed before they show, so it opens at once; it opens in the page's top layer where the
  browser can, so that no form section cuts it off, follows the field while the form scrolls, and closes when the
  field scrolls out of sight, keeping the text typed, as in the Classic design. Its CSS is injected by the bundle too,
  and its colours come from the app's theme when it has one. Screen readers get tree semantics for the results and
  live announcements.
* **Open selected records** = Yes, in a dialog: the record opens with `Xrm.Navigation.navigateTo` (target 2, a dialog);
  when the dialog closes, the field reads its links again, and the list too once it has been loaded.

## Repository layout

| Path | Contents |
| --- | --- |
| `control/NToNMultiSelect/ControlManifest.Input.xml` | Control definition and its settings |
| `control/NToNMultiSelect/index.ts` | Controller: settings, the choice of design, loading, saving, new-record handling, column security, the names copy writer |
| `control/NToNMultiSelect/src/view.ts` | Rendering of the Classic design: the field, chips, list, quick create focus and keyboard handling |
| `control/NToNMultiSelect/src/styles.ts` | CSS that matches the native multi-select look (injected by the bundle) |
| `control/NToNMultiSelect/src/lookupView.ts` | Rendering of the Lookup design: the chips, "+N", the search row, the results list (heading, icons, check boxes, *More details*, *New*), its placement and keyboard handling, driven by the controller as the Classic view is |
| `control/NToNMultiSelect/src/lookupUi.ts` | Helpers of the Lookup design: the native lookup's glyphs, the table icon, the app's theme colours and the layer the list opens in |
| `control/NToNMultiSelect/src/lookupStyles.ts` | CSS that matches the native lookup look (injected by the bundle) |
| `control/NToNMultiSelect/src/lookupStrings.ts` | The texts only the Lookup design shows, in English and French |
| `control/NToNMultiSelect/src/syncEngine.ts` | Turns picks into associate and disassociate requests (4 at a time, rollback on failure), holds them for the record's save with *Save the selection* = With the record, and counts the places toward *Maximum selections* |
| `control/NToNMultiSelect/src/relatedData.ts` | Web API calls that read and change the relationship, with the tag for the plug-in, and the chip text columns read with the records |
| `control/NToNMultiSelect/src/fetchQuery.ts` | Builds the list's FetchXML from *Records from view* and *FetchXML filter* |
| `control/NToNMultiSelect/src/metadata.ts` | Resolves tables, columns and navigation properties from the relationship name; finds system views, the columns under each option and the chip text columns, and for the Lookup design the related table's plural name and icon |
| `control/NToNMultiSelect/src/formBridge.ts` | Form integration: subgrid refresh and hiding, OnPostSave for new records, and the record's saves with *Save the selection* = With the record |
| `control/NToNMultiSelect/src/hostField.ts` | The host column on the form: the names shown there, its OnChange with *Selection on the form* = Event, and its unsaved changes with *Save the selection* = With the record |
| `control/NToNMultiSelect/src/namesCopy.ts` | *Copy names into the host column*: the text, the read of the saved links, the ordered updates of the record, and the columns it never writes (the record's own name and the columns it is made from) |
| `control/NToNMultiSelect/src/dataverse.ts` | Small Web API client (retries, timeouts, throttling) and error messages |
| `control/NToNMultiSelect/src/strings.ts` | User-facing text, in English and French (the texts only the Lookup design shows are in `lookupStrings.ts`) |
| `control/NToNMultiSelect/src/types.ts` | Shared types and helpers |
| `control/NToNMultiSelect/src/text.ts` | Text helpers: cutting a text without breaking a character, text on one line, the search's comparison (case and accents ignored), and a field's label without the column's description |
| `formloader/formloader.js` | Optional form library (see [Form library](#form-library-optional)) |
| `solution/` | Dataverse solution project: publisher, version and the form library web resource |
| `plugin/NamesCopy/` | The names copy plug-in: `NamesCopyPlugin.cs` (the Associate and Disassociate steps, and the Delete and Update steps that the steps page creates), `NamesCopyHelpers.cs` (reading the form settings, the names text) and `NamesCopy.csproj`. Its strong-name key `NamesCopy.snk` is not committed: the first build of `scripts/build-with-plugin.mjs` creates it. Keep that file ([The signing key](#the-signing-key)) |
| `plugin/registration/` | The plug-in assembly, the plug-in type and the two step definitions of the solution, Associate and Disassociate |
| `plugin/steps-page/` | The [steps page](#the-steps-page), `namescopysteps.html`, which the build adds to the solution with the plug-in as the web resource `kv_/NToNMultiSelect/namescopysteps.html` |
| `scripts/build.mjs` | Release build: bundle, the two packages of the solution without the plug-in, copies in `dist/` |
| `scripts/build-with-plugin.mjs` | Builds the plug-in (creating its strong-name key at the first build) and the two packages of the solution with the plug-in, with the steps page |
| `solution-with-plugin/` | The solution project that `scripts/build-with-plugin.mjs` generates (not committed) |
| `dist/` | Built solution packages (not committed; attached to each release) |
| `docs/` | Technical reference (Word), the [developer guide](docs/developer-guide.md) (Markdown, and the same as a Word document), the screenshots used in this README (`images/`) and the demo (`gallery/`) |

## Build

Requirements: Node.js 22 or later and the .NET SDK 6 or later (for the solution projects and the plug-in). The Power
Apps build packages, the Dataverse SDK assemblies and the .NET Framework 4.6.2 reference assemblies are downloaded
from NuGet by the first `dotnet build`. The Power Platform CLI, Visual Studio and the .NET Framework developer pack
are not needed, and the plug-in itself builds on any operating system the .NET SDK supports.

On Windows, keep the repository in a short folder near the root of a drive: the folder path must stay under about 100
characters. Some file names of the solution are long, and in a deeper folder `dotnet build` stops with
MSB3030 "Could not copy the file ... because it was not found", because the full path is longer than the
260-character Windows limit.

```
cd control
npm ci
npm run refreshTypes
npx tsc --noEmit
npm run lint
cd ..
node scripts/build.mjs
node scripts/build-with-plugin.mjs
```

`npm run refreshTypes` generates `control/NToNMultiSelect/generated/ManifestTypes.d.ts`, which the type check
(`npx tsc --noEmit`) needs; `npm run lint` runs ESLint with the Power Apps rules. Only `npm ci` and `node scripts/build.mjs` are needed to build
the solution without the plug-in; `node scripts/build-with-plugin.mjs` adds the solution with the plug-in.

`scripts/build.mjs` checks the manifest texts (Dataverse rejects apostrophes in them on import), stamps the control
version into the solution and the form library, builds the production bundle, packages the solution with
`dotnet build -c Release` (after removing packages left from an earlier build), checks that the built manifest and
the form library that go into the packages are the current ones, and writes
`dist/NToNMultiSelect_unmanaged.zip` and `dist/NToNMultiSelect_managed.zip`.

`scripts/build-with-plugin.mjs` runs after `scripts/build.mjs`. It:

1. Builds the control's production bundle (`npm run build -- --buildMode production` in `control/`), as
   `scripts/build.mjs` does: the solution project takes the bundle from `control/out`, which could otherwise hold a
   development bundle.
2. Creates the strong-name key `plugin/NamesCopy/NamesCopy.snk` the first time it runs without one (a new RSA key
   pair, in the format `sn -k` writes), prints a message, and uses that key for every later build (see
   [The signing key](#the-signing-key)). Builds the plug-in in `plugin/NamesCopy` with `dotnet build -c Release`
   (.NET Framework 4.6.2, as the Dataverse sandbox requires), signed with that key, and reads the public key token
   from the key.
3. Generates the solution project `solution-with-plugin/` (not committed): the project and sources of the solution
   without the plug-in under the unique name `NToNMultiSelectWithPlugin`, with its own description, plus
   `plugin/registration` with the DLL just built and the public key token written in, so any key works without further
   changes. The steps are the Associate and Disassociate steps only: the build stops when `plugin/registration` holds a
   step of another message, or anything but one Associate and one Disassociate step (the messages are listed in
   `MESSAGES` at the top of the script).
   It adds the steps page `plugin/steps-page/namescopysteps.html` as the web resource
   `kv_/NToNMultiSelect/namescopysteps.html` (with the prefix of the solution's publisher; the build writes that name
   into the page, which shows it when the page is opened somewhere it cannot work), and adds the plug-in assembly, the
   two steps and the steps page as root components of the solution.
4. Packages it with `dotnet build -c Release` and writes `dist/NToNMultiSelectWithPlugin_unmanaged.zip` and
   `dist/NToNMultiSelectWithPlugin_managed.zip`.

### The signing key

Dataverse only accepts signed (strong-named) plug-in assemblies. The key file `plugin/NamesCopy/NamesCopy.snk` gives
the assembly its identity, its public key token. **It is not in the repository** (`.gitignore` leaves it out): the
first run of `scripts/build-with-plugin.mjs` in a copy of the repository creates one, prints a message and uses it for
every later build. The build reads the public key token from the key and writes it into the registration of the
generated solution project, so any key works. The released packages are signed with the maintainer's key.

* **Keep that file.** An environment that has the plug-in only takes an update signed with the same key.
* A build signed with your own key has another identity than the released plug-in. To switch an environment from the
  released plug-in to your own build, remove the released one first (unmanaged: see *Removing the plug-in and keeping
  the control* under [Turning steps off](#turning-steps-off); managed: uninstalling `NToNMultiSelectWithPlugin` removes
  the control too, see [Uninstall](#uninstall)), or keep using the released packages.
* Signing gives the assembly an identity, not security: anyone could build a plug-in with a key of their own, but
  only System Administrators can import a solution that contains one (the default System Customizer role cannot
  create plug-in assemblies).

To change the control or the plug-in, see the [developer guide](docs/developer-guide.md).

## License

[MIT](LICENSE). Copyright (c) 2026 KV.

The control is free to use, modify and share, including commercially. Keep the copyright notice and the license
text with copies of the code. It is provided as is, without warranty.
