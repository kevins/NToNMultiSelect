import { LookupStrings } from "./lookupStrings";
import { ensureLookupStyles } from "./lookupStyles";
import { applyTheme, h, hideLayer, icon, showLayer, tableIcon, trackLayer } from "./lookupUi";
import { Strings } from "./strings";
import { searchKey } from "./text";
import { Item } from "./types";
import { ViewCallbacks, ViewState, coverPlace, justClosed, mayOpenList, onScrollBar, plainClick, setText } from "./view";

/**
 * Design = Lookup: the field looks and behaves like the new native lookup: a grey box with the selected records as blue chips, a search box with a magnifier
 * button, and a results list that opens under the field with the table's name as heading, one row per record (icon,
 * name, the columns under it), optional checkboxes, and New at the bottom.
 *
 * It is driven exactly like the Classic view (view.ts): the controller passes a ViewState to render() and the view calls
 * the same ViewCallbacks, so saving, the selection limit, server paging, quick create and every other behaviour of the
 * control stay where they are. Only what the user sees and how the keyboard moves through it change.
 */

/** When the search row shows on a field that has values (the "Search row" setting). */
export type SearchRowMode = "always" | "hover" | "click";

export interface LookupDesignSettings {
    /** Rows have checkboxes: several records can be ticked without the list closing (the "Checkboxes" setting). */
    checkboxes: boolean;
    searchRow: SearchRowMode;
    /**
     * "Magnifier" = Always, in the bottom corner: while Search row On hover or On click keeps the search row hidden, the
     * magnifier still shows, in the bottom right corner of the field (at the end of the last row of chips); it moves down
     * into the search row when that opens. Off (the default), it shows and hides with the search row.
     */
    cornerSearch?: boolean;
    /** Chips past the first line are counted on a "+N" button (the "+N" setting); off, every chip shows. */
    collapse: boolean;
    showIcon: boolean;
    /** "List header": text shown at the top of the list instead of the table's plural name. */
    headerText?: string;
    /** "List header" = none: the list has no header (nor, with checkboxes, the count of the records selected). */
    hideHeader?: boolean;
    /** "List header" = blank: the header stays, without its text (with checkboxes, the count of the records selected stays). */
    blankHeader?: boolean;
    /**
     * "List header" = label: the header shows the label of the field on the form, which the app gives in the user's
     * language, instead of the table's plural name.
     */
    labelHeader?: boolean;
    /** "List header" = label and tooltip: with labelHeader, the column's description follows the label. */
    tooltipHeader?: boolean;
    /**
     * "Show + New button" = No, and no strip: the band at the bottom of the list shows only with a command in it
     * (More...), where the native lookup keeps it empty.
     */
    hideEmptyFoot?: boolean;
    /** The app's Fluent theme (context.fluentDesignLanguage.tokenTheme), when it has one. */
    theme?: object;
    /** "Chip text columns": logical names of the columns each chip shows after the name (read by the controller). */
    chipColumns?: string[];
    /** "Chip text format" = Brackets: "Name (Detail)"; otherwise "Name - Detail". */
    chipBrackets?: boolean;
    /** Put between the name and each detail, or between the details inside brackets (" - ", or ", " in brackets). */
    chipSeparator?: string;
}

/** What the open list shows: the prompt to type, or the records (loading, found, none or failed). */
type Mode = "closed" | "prompt" | "list";

/** A row the keyboard is on: its record, or Select all, and its place among the rows that show. */
interface RowFocus {
    id: string | null;
    all: boolean;
    index: number;
}

/** Chips built while the field is collapsed; more are built when the user expands it (an N:N field can hold hundreds). */
const MAX_COLLAPSED_CHIPS = 50;
/**
 * Pages loaded in a row by themselves without showing a new row (all their records already picked) before the list
 * stops and offers More... instead.
 */
const AUTO_LOAD_LIMIT = 10;
/** The native list is at least this wide (25rem), unless the window is narrower. */
const POP_MIN_WIDTH = 350;
/**
 * The least room the open list needs on its side of the field (see place): the header 40px (32px and a 4px margin each
 * side), one record 48px and the strip at the bottom 43px.
 */
const LEAST_SPACE = 131;
/** Without the header the results keep 4px of padding at the top instead (see .nlk-head[hidden]+.nlk-results). */
const HEAD_SPACE = 36;
const FOOT_SPACE = 43;
/**
 * Model-driven forms run Microsoft's keyboard manager, Tabster, whose window keydown listener takes Tab on the rows of a
 * list inside the form and moves the focus to the next field. This asks it to leave Tab in the open list to the list
 * (see loop).
 */
const TABSTER_OWN_TAB = '{"focusable":{"ignoreKeydown":{"Tab":true}}}';

/**
 * The elements of `root` that Tab stops on, in document order. Inside the field an element is hidden from the keyboard by
 * [hidden] (display: none, see lookupStyles); the search row that Search row On hover or On click folds away stays a
 * stop, but only while the list is closed, when loop() does nothing. Only rows with tabindex 0 are read: one, however
 * many rows the list has.
 */
function tabStops(root: Element): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>("button:not([tabindex='-1']), input:not([tabindex='-1']), [tabindex]:not([tabindex='-1'])")).filter(
        (el) => el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[hidden]"),
    );
}

/** A new id prefix, unique in `doc` (also across bundles of this control on one page, see view.ts newInstanceId). */
function newInstanceId(doc: Document): string {
    const holder = doc as unknown as Record<symbol, number | undefined>;
    const key = Symbol.for("ntnms.lookupInstanceCount");
    const count = (holder[key] ?? 0) + 1;
    holder[key] = count;
    return `ntnlk-${count}`;
}

export class LookupDesignView {
    private readonly doc: Document;
    private readonly uid: string;
    private readonly root: HTMLDivElement;
    private readonly box: HTMLDivElement;
    private readonly line: HTMLDivElement;
    private readonly chipsList: HTMLUListElement;
    private readonly plus: HTMLButtonElement;
    private readonly inputRow: HTMLDivElement;
    private readonly input: HTMLInputElement;
    private readonly searchButton: HTMLButtonElement;
    /**
     * Magnifier = Always, in the bottom corner: the magnifier at the end of the chips, which shows while the search row
     * is hidden (see .nlk-corner in lookupStyles). For the mouse only: the search row's magnifier stays the one the
     * keyboard and screen readers use, so this one is out of the tab order and hidden from them.
     */
    private readonly cornerSearch?: HTMLButtonElement;
    private readonly emptyBox: HTMLDivElement;
    private readonly note: HTMLDivElement;
    private readonly noteText: HTMLSpanElement;
    private readonly dismissButton: HTMLButtonElement;
    private readonly caption: HTMLDivElement;
    private readonly live: HTMLDivElement;
    private readonly description: HTMLDivElement;
    private readonly detailsHint: HTMLDivElement;
    private readonly resizeObserver: ResizeObserver | null = null;

    private state: ViewState | null = null;
    /**
     * The last state render() drew to the end. A render can be cut short by the controller drawing again inside it (see
     * render): the next one then compares with what is really on screen, not with the state that was never drawn.
     */
    private painted: ViewState | null = null;
    /** The error under the field at the last render: only a new one closes the open list (see render). */
    private seenError: string | null = null;
    private selectedIds = new Set<string>();
    private selectedIdsFor: Item[] | null = null;
    /** The chip of each record shown, with what it was built from, so a change only touches the chips it concerns. */
    private readonly chipElements = new Map<string, { chip: HTMLLIElement; key: string }>();
    private expanded = false;
    /** The field had a size while the list was open (see place): losing it then closes the list. */
    private openedVisible = false;
    /** The open list's side: below the field (true) or above it; chosen as it opens, kept while it is open (see place). */
    private down?: boolean;
    /** A click in the empty search box opens the list a moment later (see wire): until then, this can cancel it. */
    private lateOpen: ReturnType<typeof setTimeout> | undefined;
    /** While text is in the search box: the listeners that drop it on a press outside the field (see watchText). */
    private textWatch?: AbortController;
    /** What a chip's name is described by: the field, and the message under it while one shows (see renderTexts). */
    private chipDescribedBy = "";
    /**
     * The user's own change is being drawn (see act: a pick, a tick, Select all, a removal, Dismiss): the focus that its
     * redraw moves (a chip that went, a search row, New or Dismiss that went) is brought into view; a change made
     * elsewhere moves it without scrolling.
     */
    private acting = false;
    /** The user's own change scheduled the coming "+N" fit (see fit): what it hides under the keyboard comes into view. */
    private fitActing = false;
    /** Tab was pressed in this task: a window blur that comes with it is the keyboard moving on (see watchText). */
    private tabbing = false;
    private destroyed = false;
    /** Quick create of New is open: the list stays closed until it is (see startCreate). */
    private creating = false;
    private focusAfterCreate = false;
    /** The search text as the controller last heard it (see setTerm). */
    private term = "";
    private fitFrame = 0;
    /** The chips or the line changed since "+N" last measured them (see fit). */
    private fitDue = false;

    // The open list (built when it opens, removed when it closes).
    private mode: Mode = "closed";
    private pop?: HTMLDivElement;
    /**
     * What the open list says to screen readers ("5 items found.", "Type to search..."). A region of its own, there from
     * the start: one that arrives already holding its text isn't reliably read out.
     */
    private readonly resultsStatus: HTMLDivElement;
    /** The scrolling containers around the field while the list is open, and the per-frame check (see followField). */
    private clippingAncestors: HTMLElement[] = [];
    private followFrame = 0;
    private lastPlacement = "";
    private head?: HTMLDivElement;
    private headText?: HTMLSpanElement;
    private headNote?: HTMLDivElement;
    private message?: HTMLSpanElement;
    private results?: HTMLDivElement;
    private list?: HTMLUListElement;
    private foot?: HTMLUListElement;
    private newButton?: HTMLButtonElement;
    private loadButton?: HTMLButtonElement;
    private listeners?: AbortController;
    /** The document listeners of the field's whole life (see holdSearchRow), and the timer that ends a hold. */
    private pressListeners?: AbortController;
    private holdTimer?: ReturnType<typeof setTimeout>;
    /** The listeners of keys held down after a pick (see swallowRepeats), each until its key is released. */
    private repeatListeners = new Set<AbortController>();
    /** The options the rows were built from, and the rows by record id. */
    private renderedOptions: Item[] | null = null;
    private renderedTerm = "";
    /** The table icon the rows were built with: a later icon (its metadata came after the rows) rebuilds them. */
    private renderedIcon = "";
    /** Pages loaded by themselves in a row without a new row to show, and the rows shown at the last one. */
    private autoLoads = 0;
    private autoBase = 0;
    private rowFor = new Map<string, HTMLLIElement>();
    /** The look each row was last drawn with (selected, blocked, saving, hidden), so a refresh only touches changed rows. */
    private drawn = new Map<string, string>();
    private allRow?: HTMLLIElement;
    private tailRow?: HTMLLIElement;
    /**
     * The rows of the list, kept while it is closed (see close): the next opening shows them again, built anew only if
     * the records, the text searched or the icon changed meanwhile (see syncRows), as the Classic design keeps its rows.
     */
    private kept?: { list: HTMLUListElement; rows: Map<string, HTMLLIElement>; drawn: Map<string, string>; options: Item[]; term: string; icon: string; allRow?: HTMLLIElement };
    /** The list shown again (see kept) goes back to its top once it shows, as the native list opens at its beginning. */
    private scrollHome = false;
    /** The row the keyboard was on when a message closed the list (see render): Enter opens the list there again. */
    private resumeRow: RowFocus | null = null;
    /** When a message last closed the list (see justClosed). */
    private messageClosedAt = -Infinity;
    private lastPopStatus = "";
    /** The check for the next page, once the list is drawn (see paintPop). */
    private loadMoreTimer: ReturnType<typeof setTimeout> | undefined;

    // Live region (see announce).
    private announcing: string[] = [];
    private announceBatchOpen = false;
    private announceTimer: ReturnType<typeof setTimeout> | undefined;

    constructor(
        private readonly container: HTMLDivElement,
        private readonly callbacks: ViewCallbacks,
        private readonly t: Strings,
        private readonly lt: LookupStrings,
        private readonly settings: LookupDesignSettings,
    ) {
        const doc = container.ownerDocument;
        this.doc = doc;
        ensureLookupStyles(doc);
        this.uid = newInstanceId(doc);

        this.root = h(doc, "div", { class: "nlk" });
        applyTheme(this.root, settings.theme);
        this.box = h(doc, "div", { class: "nlk-box" });
        this.chipsList = h(doc, "ul", { class: "nlk-chips", role: "list" });
        this.plus = h(doc, "button", { type: "button", class: "nlk-btn nlk-plus", "aria-haspopup": "tree", hidden: true });
        if (settings.cornerSearch) {
            this.cornerSearch = h(doc, "button", { type: "button", class: "nlk-btn nlk-search nlk-corner", title: lt.search, tabindex: -1, "aria-hidden": "true" }, h(doc, "i", null, icon(doc, "search")));
        }
        this.line = h(doc, "div", { class: "nlk-line", hidden: true }, this.chipsList, this.plus, this.cornerSearch);
        this.input = h(doc, "input", {
            class: "nlk-input",
            type: "text",
            role: "combobox",
            "aria-haspopup": "tree",
            "aria-expanded": "false",
            "aria-autocomplete": "list",
            autocomplete: "off",
            // As the native lookup's search box: an empty title, so that no tooltip shows over it.
            title: "",
        });
        this.searchButton = h(doc, "button", { type: "button", class: "nlk-btn nlk-search", title: lt.search, "aria-haspopup": "tree", "aria-expanded": "false" }, h(doc, "i", null, icon(doc, "search")));
        this.inputRow = h(doc, "div", { class: "nlk-inputrow" }, this.input, this.searchButton);
        this.emptyBox = h(doc, "div", { class: "nlk-empty-ro", hidden: true });
        this.box.append(this.line, this.inputRow, this.emptyBox);

        // Its own id: the search box and the chips are described by the message, without the Dismiss next to it.
        this.noteText = h(doc, "span", { id: `${this.uid}-error-text` });
        this.dismissButton = h(doc, "button", { type: "button", class: "nlk-dismiss" }, t.dismiss);
        this.note = h(doc, "div", { class: "nlk-note", id: `${this.uid}-error`, role: "alert", hidden: true }, this.noteText, this.dismissButton);
        this.caption = h(doc, "div", { class: "nlk-caption", id: `${this.uid}-hint`, hidden: true });
        this.live = h(doc, "div", { class: "nlk-sr", role: "status", "aria-atomic": "true" });
        this.resultsStatus = h(doc, "div", { class: "nlk-sr nlk-status", role: "status", "aria-atomic": "true" });
        this.description = h(doc, "div", { id: `${this.uid}-desc`, hidden: true });
        this.chipDescribedBy = this.description.id;
        this.detailsHint = h(doc, "div", { id: `${this.uid}-details`, hidden: true }, lt.detailsHint);
        this.root.append(this.box, this.note, this.caption, this.live, this.resultsStatus, this.description, this.detailsHint);
        container.appendChild(this.root);

        this.wire();
        const Observer = doc.defaultView?.ResizeObserver;
        if (Observer) {
            this.resizeObserver = new Observer(() => {
                this.scheduleFit();
                this.place();
            });
            this.resizeObserver.observe(this.root);
        }
    }

    // ---------------------------------------------------------------- rendering

    public render(state: ViewState): void {
        if (this.destroyed) return;
        this.state = state;
        // Emptied, or starting over on another record (drawn not ready first): new values start collapsed under +N, as
        // on a freshly opened form and as in the Classic design.
        if (this.expanded && (!state.ready || !!state.fatalError || state.selected.length === 0)) this.expanded = false;
        if (this.selectedIdsFor !== state.selected) {
            this.selectedIds = new Set(state.selected.map((i) => i.id));
            this.selectedIdsFor = state.selected;
        }

        // The keyboard was in the list: if this render closes it, the focus goes back to the field, not to the page.
        let inside = !!this.pop?.contains(this.doc.activeElement);
        const newError = !!state.error && state.error !== this.seenError;
        this.seenError = state.error;
        if (!this.editable()) this.resumeRow = null;
        // The search row goes (the field turned read-only, or is full without checkboxes, or starts over on another
        // record): text left in it goes with it, so that it can't come back later.
        const rowGoes = !this.searchRowShows(state) && this.hasText();
        if ((this.pop && !this.searchRowShows(state)) || rowGoes) {
            this.close("drop");
            // Dropping the text told the controller, which may have drawn again meanwhile.
            if (this.state !== state) {
                if (inside && !this.pop) this.home({ preventScroll: !this.acting });
                return;
            }
        } else if (this.pop && newError) {
            // A new error under the field while the list is open, a change that failed say (with checkboxes the list stays
            // open after a tick, right over the red note, and the tick that failed would just go away): the list closes,
            // so that the note shows why. The text typed stays; the keyboard on a row goes back to the search box first,
            // without scrolling, unless the user's own tick was refused at once (acting). Enter opens the list on that row
            // again: from the top, the same keys as before would reach Select all.
            const row = this.rowFocus();
            coverPlace(this.pop);
            if (inside) this.home({ preventScroll: !this.acting });
            inside = false;
            this.close("keep");
            this.resumeRow = row;
            this.messageClosedAt = performance.now();
        }

        const previous = this.painted;
        let chipWent = false;
        if (
            !previous ||
            previous.selected !== state.selected ||
            previous.disabled !== state.disabled ||
            previous.openRecords !== state.openRecords ||
            previous.ready !== state.ready ||
            previous.fatalError !== state.fatalError ||
            previous.tableName !== state.tableName ||
            previous.tableIconVector !== state.tableIconVector ||
            // Chip text turned off by a refused read (or on): the chips show it, or their names alone, at once.
            previous.chipText !== state.chipText
        ) {
            chipWent = this.renderChips(state);
        } else if (previous.pending !== state.pending) {
            for (const [id, kept] of this.chipElements) kept.chip.classList.toggle("nlk-saving", state.pending.has(id));
        }
        this.layout(state);
        this.renderTexts(state);
        // The chip the keyboard was on went (see renderChips): home, now that the search row and the search box are as this
        // state has them; a full field shows its search row again as a value goes, a failed pick taken back say.
        if (chipWent) this.home({ preventScroll: !this.acting });
        if (this.pop) this.paintPop();
        else if (inside) this.home({ preventScroll: !this.acting });
        this.idle();
        // "+N" measures the chips (forcing layout): only when they or the line changed, not after every write. It runs in the
        // next frame: whether the user's own change asked for it goes with it.
        if (this.fitDue) {
            this.fitActing ||= this.acting;
            this.scheduleFit();
        }
        this.painted = state;
    }

    /** Whether the field shows its search row in `s`: when it can be edited, unless it is full without checkboxes. */
    private searchRowShows(s: ViewState): boolean {
        const editable = s.ready && !s.disabled && !s.fatalError;
        const has = s.ready && !s.fatalError && s.selected.length > 0;
        return editable && (!has || !s.maxReached || this.settings.checkboxes);
    }

    /** Which parts of the box show: the chips, the search row, or the empty read-only box. */
    private layout(s: ViewState): void {
        // The search box or its magnifier.
        const hadFocus = this.inputRow.contains(this.doc.activeElement);
        // "+N" or Collapse goes with the chips' line (every value removed elsewhere): as when it hides by itself (see fit),
        // the keyboard stays in the field instead of falling to the page.
        const onPlus = this.doc.activeElement === this.plus;
        const editable = this.editable();
        const has = s.ready && !s.fatalError && s.selected.length > 0;
        const showInput = this.searchRowShows(s);
        if (this.line.hidden === has) this.fitDue = true;
        this.line.hidden = !has;
        this.inputRow.hidden = !showInput;
        this.emptyBox.hidden = has || showInput;
        const cls = this.box.classList;
        cls.toggle("nlk-readonly", !editable);
        cls.toggle("nlk-all", this.expanded || !this.settings.collapse);
        const hides = has && showInput && this.settings.searchRow !== "always";
        // The corner magnifier takes its place on the chips' line only while the search row can hide: "+N" counts again.
        if (this.cornerSearch && hides !== (cls.contains("nlk-on-hover") || cls.contains("nlk-on-click"))) this.fitDue = true;
        cls.toggle("nlk-on-hover", hides && this.settings.searchRow === "hover");
        cls.toggle("nlk-on-click", hides && this.settings.searchRow === "click");
        cls.toggle("nlk-active", !!this.pop);
        this.root.setAttribute("aria-busy", String(!s.ready && !s.fatalError));
        // The search row went away under the keyboard (the limit was reached, the field locked): the focus stays in the
        // field, also with "+N" off, whose fit doesn't look; without scrolling for a change made elsewhere
        // (see renderChips).
        if (hadFocus && !showInput) this.home({ preventScroll: !this.acting });
        else if (onPlus && this.line.hidden) this.home({ preventScroll: !this.acting });
    }

    private renderTexts(s: ViewState): void {
        const lt = this.lt;
        const description = lt.multiLabel(s.label);
        this.description.textContent = this.editable() ? description : lt.readonly(description);
        this.input.setAttribute("aria-label", description);
        this.input.tabIndex = s.ready ? 0 : -1;
        this.input.readOnly = !s.ready;
        this.input.disabled = s.disabled || !!s.fatalError;
        this.searchButton.setAttribute("aria-label", lt.searchLabel(s.label));
        this.chipsList.title = s.formLabel ?? s.label;
        this.chipsList.setAttribute("aria-label", this.t.selectedValuesFor(s.label));
        // A setup problem shows as a red note under the empty box (without Dismiss: it stays until
        // the setting is fixed); a write error with its Dismiss button.
        const note = s.fatalError ?? s.error;
        // The keyboard on Dismiss, read before it may go: a browser takes the focus off an element as it is hidden.
        const onDismiss = this.doc.activeElement === this.dismissButton;
        this.noteText.textContent = note ?? "";
        this.note.hidden = !note;
        this.dismissButton.hidden = !s.error || !!s.fatalError;
        // Dismiss went with the keyboard on it (the message cleared elsewhere, or by Dismiss itself): the focus goes back
        // to the field rather than to the page; without scrolling, unless the user pressed Dismiss.
        if (onDismiss && this.dismissButton.closest("[hidden]")) this.home({ preventScroll: !this.acting });
        this.caption.textContent = s.hint ?? "";
        this.caption.hidden = !s.hint;
        this.input.setAttribute("aria-invalid", String(!!s.error));
        // The host column is required now: screen readers say so, as the form's asterisk shows it.
        this.input.setAttribute("aria-required", String(!!s.required));
        // The message is read with the search box and with the chips: its text, not the Dismiss after it.
        const described = [this.description.id];
        if (note) described.push(this.noteText.id);
        if (s.hint) described.push(this.caption.id);
        this.input.setAttribute("aria-describedby", described.join(" "));
        const chipDescribedBy = note ? `${this.description.id} ${this.noteText.id}` : this.description.id;
        if (chipDescribedBy !== this.chipDescribedBy) {
            // Only when the message comes or goes, not on every pick: the chips built since have the old value too.
            this.chipDescribedBy = chipDescribedBy;
            for (const kept of this.chipElements.values()) kept.chip.querySelector(".nlk-chip-link")?.setAttribute("aria-describedby", chipDescribedBy);
        }
    }

    /** Builds the chips; true when the chip the keyboard was on went (render then sends the focus home). */
    private renderChips(s: ViewState): boolean {
        const shown = this.expanded || !this.settings.collapse ? s.selected : s.selected.slice(0, MAX_COLLAPSED_CHIPS);
        const readOnly = !this.editable();
        // The chip the keyboard is on, so that the focus stays with it when it is built again.
        const focusedId = this.chipsList.contains(this.doc.activeElement) ? ((this.doc.activeElement as HTMLElement).closest(".nlk-chip")?.getAttribute("data-id") ?? null) : null;
        const wanted = new Set<string>();
        const chips = (s.ready && !s.fatalError ? shown : []).map((item) => {
            const url = s.openRecords ? this.callbacks.recordUrl(item) : null;
            const key = JSON.stringify([this.chipText(item), url, readOnly, this.settings.showIcon ? `${s.tableName}|${s.tableIconVector ?? ""}` : ""]);
            let kept = this.chipElements.get(item.id);
            if (!kept || kept.key !== key) {
                kept?.chip.remove();
                kept = { chip: this.buildChip(item, url, readOnly), key };
                this.chipElements.set(item.id, kept);
            }
            wanted.add(item.id);
            kept.chip.classList.toggle("nlk-saving", s.pending.has(item.id));
            return kept.chip;
        });
        for (const [id, kept] of this.chipElements) {
            if (wanted.has(id)) continue;
            kept.chip.remove();
            this.chipElements.delete(id);
        }
        chips.forEach((chip, index) => {
            const there = this.chipsList.children[index];
            if (there !== chip) this.chipsList.insertBefore(chip, there ?? null);
            // Only the first chip is a tab stop; the arrow keys move between them (see chipKey).
            const link = chip.querySelector<HTMLElement>(".nlk-chip-link");
            const stop = index === 0 ? 0 : -1;
            if (link && link.tabIndex !== stop) link.tabIndex = stop;
        });
        this.fitDue = true;
        if (focusedId && !this.chipsList.contains(this.doc.activeElement)) {
            const link = this.chipElements.get(focusedId)?.chip.querySelector<HTMLElement>(".nlk-chip-link");
            // Built again (a new name, say): the focus moves to it, without scrolling, also in the user's own change (a
            // tick whose redraw builds the chip again mustn't move the form and the list from under the pointer).
            // Gone (removed): back to the field, once render has laid it out for this state (the search row may show
            // again); without scrolling for a change made elsewhere, which mustn't bring the form back to the field the
            // user scrolled away from; with scrolling for the user's own Backspace, Delete, x or tick (acting, see act).
            if (link) link.focus({ preventScroll: true });
            else if (this.editable()) return true;
        }
        return false;
    }

    /**
     * What a chip shows: the name, and with "Chip text columns" the values of those columns after it ("Accessibility -
     * Alex Wilber", or "Accessibility (Alex Wilber)" with brackets). The name alone when the record has none of them.
     */
    private chipText(item: Item): string {
        const parts = item.chipParts ?? [];
        // Off (none set, or turned off after Dataverse refused them): every chip shows its name alone, also those read
        // with the columns before they were turned off.
        if (!parts.length || !this.state?.chipText) return item.name;
        const separator = this.settings.chipSeparator ?? (this.settings.chipBrackets ? ", " : " - ");
        return this.settings.chipBrackets ? `${item.name} (${parts.join(separator)})` : [item.name, ...parts].join(separator);
    }

    private buildChip(item: Item, url: string | null, readOnly: boolean): HTMLLIElement {
        const doc = this.doc;
        const shown = this.chipText(item);
        const props = {
            class: url ? "nlk-chip-link" : "nlk-chip-link nlk-plain",
            role: "link",
            tabindex: -1,
            "data-id": item.id,
            title: shown,
            "aria-label": readOnly ? this.lt.readonly(shown) : shown,
            "aria-describedby": this.chipDescribedBy,
        };
        const text = h(doc, "div", { class: "nlk-chip-text" }, shown);
        // "Open selected records": the name opens the record (see the click handler). Like the native lookup's, it is a
        // div with role link, not an <a href>, which would show the record's address in the browser's status bar.
        // Without the setting it is still a link, as the native lookup's chips always are, marked unavailable: a name
        // on an element without a role is not reliably read out, and its ", Readonly" with it.
        const link = h(doc, "div", url ? { ...props, "data-url": url } : { ...props, "aria-disabled": "true" }, text);
        return h(
            doc,
            "li",
            { class: "nlk-chip", "data-id": item.id },
            this.settings.showIcon ? h(doc, "div", { class: "nlk-chip-icon" }, this.tableGlyph()) : undefined,
            link,
            readOnly
                ? undefined
                : h(doc, "button", { type: "button", class: "nlk-chip-del", tabindex: -1, "data-id": item.id, "aria-label": this.lt.remove(shown) }, icon(doc, "cancel", "nlk-x")),
        );
    }

    private tableGlyph(): HTMLElement {
        return tableIcon(this.doc, this.state?.tableName ?? "", this.state?.tableIconVector);
    }

    private scheduleFit(): void {
        const win = this.doc.defaultView;
        if (this.fitFrame || !win) return;
        this.fitFrame = win.requestAnimationFrame(() => {
            this.fitFrame = 0;
            if (!this.destroyed) this.fit();
        });
    }

    /**
     * "+N", as the native lookup does it: the chips that don't fit on the first line are hidden and counted on the button
     * at the end of that line (with the chips not built while collapsed). Expanded, every chip shows and the button
     * collapses them again.
     */
    private fit(): void {
        this.fitDue = false;
        const acting = this.fitActing;
        this.fitActing = false;
        const s = this.state;
        const plus = this.plus;
        const active = this.doc.activeElement;
        if (!s || !this.settings.collapse || this.line.hidden) {
            plus.hidden = true;
            return;
        }
        const chips = Array.from(this.chipsList.children) as HTMLLIElement[];
        chips.forEach((li) => (li.hidden = false));
        // The chips are measured without the button, taken out of the line rather than hidden: a browser
        // takes the focus off an element as it is hidden, and doesn't give it back when it shows again, so the keyboard
        // on "+N" or Collapse would fall to the page (Collapse has it right after an expand, which fits again).
        // An expanded field scrolled inside its 284 px: the measuring can shorten its scroll area for an instant, and the
        // browser then drops the position; it is put back after, when there is one to keep.
        const scrolled = this.expanded ? this.chipsList.scrollTop : 0;
        plus.style.position = "absolute";
        let hidden = Math.max(0, s.selected.length - chips.length);
        const label = (count: number): void => plus.replaceChildren(h(this.doc, "label", null, `+${count}`));
        if (!this.expanded && chips.length) {
            const wrapped = (li: HTMLLIElement): boolean => li.offsetTop > chips[0].offsetTop;
            if (hidden > 0 || chips.some(wrapped)) {
                plus.hidden = false;
                plus.style.position = "";
                label(hidden || chips.length);
                const first = chips.findIndex(wrapped);
                const end = first > 0 ? first : chips.length;
                chips.slice(end).forEach((li) => (li.hidden = true));
                hidden += chips.length - end;
                label(hidden);
                // The button takes room on the line: the chips it pushed off go too.
                for (let last = end - 1; last > 0 && wrapped(chips[last]); last--) {
                    chips[last].hidden = true;
                    label(++hidden);
                }
            }
        }
        // Expanded, Collapse shows only while some chips are on another line: once the rest fit on one line (values
        // removed, a wider field) it goes, as in the Classic design, and comes back if they wrap again.
        const wraps = this.expanded && chips.length > 0 && chips.some((li) => li.offsetTop > chips[0].offsetTop);
        plus.style.position = "";
        plus.hidden = this.expanded ? !wraps : hidden === 0;
        if (scrolled > 0 && this.chipsList.scrollTop !== scrolled) this.chipsList.scrollTop = scrolled;
        // The keyboard was on what this hid (+N or Collapse, or a chip pushed under +N by a narrower field, a wider chip or
        // a new one): it stays in the field instead of falling to the page. Without scrolling for a change made elsewhere
        // (a resize while the user has scrolled the form elsewhere mustn't bring the form back to the field); with it for
        // the user's own tick. The open list follows the form at once, in this frame: otherwise it shows a frame where
        // it was on the screen, away from its field.
        if (active && this.box.contains(active) && active.closest("[hidden]")) {
            this.home({ preventScroll: !acting });
            this.place();
        }
        if (this.expanded) plus.replaceChildren(icon(this.doc, "up"));
        plus.setAttribute("aria-label", this.expanded ? this.lt.collapse : this.lt.expand(hidden));
        plus.classList.toggle("nlk-end", this.expanded);
    }

    /** "---" in the empty box while the field is idle; the placeholder while it is hovered, focused or open. */
    private idle(): void {
        const s = this.state;
        const input = this.input;
        if (!s || this.inputRow.hidden) return;
        const active = this.box.matches(":hover") || this.box.contains(this.doc.activeElement) || !!this.pop || !s.ready;
        if (active) {
            if (input.classList.contains("nlk-dash")) input.value = "";
            input.classList.remove("nlk-dash");
            // The setting, or without one "Select or search options", as in the Classic design.
            // Placeholder = "Look for": the native lookup's "Look for <field>", in the user's language.
            input.placeholder = !s.ready ? "" : s.lookForPlaceholder && s.label ? this.lt.lookFor(s.formLabel ?? s.label) : s.placeholder;
        } else if (!input.value || input.classList.contains("nlk-dash")) {
            // "---" means no value: as in the native lookup, a box with chips never shows it (the search row stays blank).
            const empty = this.line.hidden;
            input.value = empty ? this.lt.empty : "";
            input.placeholder = "";
            input.classList.toggle("nlk-dash", empty);
        }
    }

    // ---------------------------------------------------------------- the open list

    private buildPop(): void {
        const doc = this.doc;
        const lt = this.lt;
        const pop = h(doc, "div", { class: "nlk-pop", id: `${this.uid}-pop`, "aria-label": lt.results, "data-tabster": TABSTER_OWN_TAB });
        this.headText = h(doc, "span", { class: this.settings.tooltipHeader && "nlk-head-clip" });
        this.headNote = h(doc, "div", { class: "nlk-head-note", hidden: !this.settings.checkboxes });
        this.head = h(doc, "div", { class: "nlk-head", role: "presentation", hidden: true }, h(doc, "div", { class: "nlk-head-text" }, this.headText), this.headNote);
        this.message = h(doc, "span", { class: "nlk-msg", hidden: true });
        // The rows of the last list come back (see kept); hidden until paintPop shows them, after the list is placed.
        const kept = this.kept;
        this.kept = undefined;
        this.list = kept?.list ?? this.buildList();
        this.list.hidden = true;
        this.scrollHome = !!kept;
        this.newButton = h(doc, "button", { type: "button", class: "nlk-cmd nlk-new" }, icon(doc, "add"), h(doc, "span", null, lt.newCommand));
        this.loadButton = h(doc, "button", { type: "button", class: "nlk-cmd nlk-load", "aria-label": lt.more }, h(doc, "span", null, lt.more));
        this.foot = h(doc, "ul", { class: "nlk-foot", role: "presentation" }, this.newButton, this.loadButton);
        this.results = h(doc, "div", { class: "nlk-results" }, this.message, this.list, h(doc, "div", { role: "presentation", tabindex: -1 }, this.foot));
        pop.append(this.head, this.results);
        this.pop = pop;
        this.autoLoads = this.autoBase = 0;
        this.renderedOptions = kept?.options ?? null;
        this.renderedTerm = kept?.term ?? "";
        this.renderedIcon = kept?.icon ?? "";
        this.rowFor = kept?.rows ?? new Map();
        this.drawn = kept?.drawn ?? new Map();
        this.allRow = kept?.allRow;
        this.tailRow = undefined;
        this.lastPopStatus = "";

        // Clicks in the list keep the focus where it is (the search box), except on its buttons and, without checkboxes,
        // on a row, which takes the focus before it is picked.
        pop.addEventListener("mousedown", (event) => {
            const target = event.target as Element;
            if (!target.closest(this.settings.checkboxes ? "button" : "button, .nlk-row")) event.preventDefault();
        });
        this.newButton.addEventListener("click", () => this.startCreate());
        this.loadButton.addEventListener("click", () => {
            this.home();
            // More... asks for the next page, and lets the list go on by itself again.
            this.autoLoads = 0;
            this.loadMore();
        });
        // Escape on New or More... closes the list; the focus goes back to the search box, and the text stays. The arrow
        // keys do nothing there, as on the native lookup's New (Tab and Shift+Tab move on, see loop).
        for (const command of [this.newButton, this.loadButton]) {
            command.addEventListener("keydown", (event) => {
                if (event.key !== "Escape") return;
                event.preventDefault();
                event.stopPropagation();
                this.close("keep");
                this.home();
            });
        }

        // Right after the field box, before the note under it: Tab goes from the field's stops to the list's in document
        // order, and loop takes it round while the list is open; the note's Dismiss is reached once Escape has closed it.
        this.box.after(pop);
        // While the list is open, Tab in the field is the field's too: Tabster, whose walk passes the hidden New and
        // More..., would otherwise take Tab from the magnifier to the next field when the list has no stop of its own
        // (Type to search, No records found, Loading...). Taken off again in close, so that a closed field's Tab is
        // Tabster's, as any field's.
        this.box.setAttribute("data-tabster", TABSTER_OWN_TAB);
        showLayer(pop);
        this.listeners = trackLayer(
            doc,
            pop,
            () => this.place(),
            // A press or the focus outside: the list closes; a press outside the field also drops the text (see watchText).
            () => this.close("keep"),
            (node) => pop.contains(node) || this.box.contains(node),
            () => this.windowBlurred(),
        );
        this.clippingAncestors = this.findClippingAncestors();
        this.lastPlacement = "";
        this.followField();
        this.box.classList.add("nlk-active");
        this.expandAria(true);
        // Placed now, before any row shows: the list has its width when they go in, so they are laid out once.
        this.place();
    }

    /** The list of rows, with its listeners: it stays from one opening to the next (see kept). */
    private buildList(): HTMLUListElement {
        const list = h(this.doc, "ul", {
            class: "nlk-list",
            id: `${this.uid}-tree`,
            role: "tree",
            "aria-label": this.lt.results,
            "aria-multiselectable": this.settings.checkboxes ? "true" : undefined,
            hidden: true,
        });
        list.addEventListener("click", (event) => {
            const li = (event.target as Element).closest<HTMLLIElement>("li.nlk-row");
            if (!li) return;
            if ((event.target as Element).closest(".nlk-row-more")) this.toggleDetails(li);
            else this.activateRow(li);
        });
        list.addEventListener("keydown", (event) => {
            const li = (event.target as Element).closest<HTMLLIElement>("li.nlk-row");
            if (li) this.rowKey(event, li);
        });
        list.addEventListener("scroll", () => this.maybeLoadMore());
        return list;
    }

    /** Elements around the field that cut off what's outside them (the form's scrolling body, sections). */
    private findClippingAncestors(): HTMLElement[] {
        const win = this.doc.defaultView;
        const found: HTMLElement[] = [];
        if (!win) return found;
        for (let el = this.root.parentElement; el && el !== this.doc.body && el !== this.doc.documentElement; el = el.parentElement) {
            const style = win.getComputedStyle(el);
            if (style.overflowX !== "visible" || style.overflowY !== "visible") found.push(el);
        }
        return found;
    }

    /** The part of the window the user can see (smaller than the window while a phone keyboard is up). */
    private visibleArea(): { top: number; bottom: number } {
        const win = this.doc.defaultView!;
        const vv = win.visualViewport;
        return vv ? { top: vv.offsetTop, bottom: vv.offsetTop + vv.height } : { top: 0, bottom: win.innerHeight };
    }

    /** Where the field can be seen: the visible window, cut down by the scrolling containers around it. */
    private clipArea(): { top: number; bottom: number } {
        const area = this.visibleArea();
        for (const ancestor of this.clippingAncestors) {
            const r = ancestor.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) continue;
            area.top = Math.max(area.top, r.top);
            area.bottom = Math.min(area.bottom, r.bottom);
        }
        return area;
    }

    /**
     * While the list is open, checks once a frame whether the field moved (a subgrid above it refreshed, a notification
     * appeared, the form scrolled) and places the list again, as the Classic design does: one rectangle read a frame.
     */
    private followField(): void {
        const win = this.doc.defaultView;
        if (!win?.requestAnimationFrame) return;
        const tick = (): void => {
            this.followFrame = 0;
            if (!this.pop || this.destroyed) return;
            const r = this.box.getBoundingClientRect();
            const area = this.clipArea();
            const key = `${r.top}|${r.left}|${r.width}|${r.height}|${area.top}|${area.bottom}`;
            if (key !== this.lastPlacement) {
                this.lastPlacement = key;
                this.place();
            }
            if (this.pop) this.followFrame = win.requestAnimationFrame(tick);
        };
        this.followFrame = win.requestAnimationFrame(tick);
    }

    /** Opens the list (or switches what it shows) as `mode`. */
    private openAs(mode: Mode): void {
        if (this.creating || !this.editable() || mode === "closed") return;
        this.resumeRow = null;
        this.mode = mode;
        if (!this.pop) {
            // A list opens now: a click's late one mustn't follow it (see wire).
            this.cancelLateOpen();
            this.buildPop();
            // The controller may load the records now ("Load the list: When the list is first opened") and draw again.
            this.callbacks.onOpen();
        } else if (mode === "list" && this.state?.optionsStatus === "error") {
            // The magnifier or Enter tries a load or a search that failed again.
            this.callbacks.onSearch(this.term);
        }
        this.paintPop();
    }

    /**
     * Closes the list. `how`, as in the native lookup, where text typed stays in the search box when its list closes:
     * "keep" (Escape, the focus outside, the field out of sight, a new error) leaves the text, and the controller's search
     * with it; "drop" (a pick, New, a press outside the field, the search row going) takes the text away, also when the
     * list isn't open, and tells the controller; "silent" from destroy (no word to the controller, which is going away).
     */
    private close(how: "keep" | "drop" | "silent"): void {
        if (!this.pop) {
            if (how === "drop") this.dropText();
            return;
        }
        this.openedVisible = false;
        this.down = undefined;
        this.listeners?.abort();
        this.listeners = undefined;
        const win = this.doc.defaultView;
        if (this.followFrame && win) win.cancelAnimationFrame(this.followFrame);
        this.followFrame = 0;
        this.clippingAncestors = [];
        hideLayer(this.pop);
        this.pop.remove();
        this.pop = undefined;
        // The rows stay for the next opening (see kept), as they were drawn; not the "Loading..." row at their end, nor
        // rows of which one had its details opened (built anew, they start with them closed).
        this.tailRow?.remove();
        const list = this.list;
        this.kept =
            how !== "silent" && list && this.renderedOptions && !list.querySelector("li[aria-expanded]")
                ? { list, rows: this.rowFor, drawn: this.drawn, options: this.renderedOptions, term: this.renderedTerm, icon: this.renderedIcon, allRow: this.allRow }
                : undefined;
        this.head = this.headText = this.headNote = this.message = this.results = this.list = this.foot = undefined;
        this.newButton = this.loadButton = this.allRow = this.tailRow = undefined;
        this.renderedOptions = null;
        this.rowFor = new Map();
        this.drawn = new Map();
        this.scrollHome = false;
        this.mode = "closed";
        this.lastPopStatus = "";
        this.resultsStatus.textContent = "";
        this.box.classList.remove("nlk-active");
        this.box.removeAttribute("data-tabster");
        this.expandAria(false);
        if (how === "silent") return;
        // The list goes first, then the text: its rows aren't drawn again for the empty text.
        if (how === "drop") this.dropText();
        this.idle();
    }

    /**
     * The list closes by itself (the field scrolled out of sight or a script hid it, the window lost the focus): the text
     * stays, and a focus that was in the list goes back to the search box without scrolling the form back to it, so that
     * the user comes back to it there, text and all.
     */
    private closeByItself(): void {
        if (this.pop?.contains(this.doc.activeElement)) this.home({ preventScroll: true });
        this.close("keep");
    }

    /**
     * The window lost the focus while the list was open. The user switched to another window (alt-tab): the list closes
     * by itself. Or clicked into a frame on the form (a web resource), which the page sees neither as a press nor as a
     * focusin, while the page keeps the focus, in the frame: as a press outside the field, the text goes (see watchText).
     */
    private windowBlurred(): void {
        if (this.clickedIntoFrame()) this.close("drop");
        else this.closeByItself();
    }

    /** The window's blur sent the focus into a frame on the page (a web resource): the page still has it, outside the field. */
    private intoFrame(): boolean {
        return this.doc.hasFocus() && !this.root.contains(this.doc.activeElement);
    }

    /**
     * The window's blur came from a click into a frame on the page, which counts as a press outside the field: not from
     * the keyboard moving into it (Tab into a web resource), which leaves the text as any keyboard exit does.
     */
    private clickedIntoFrame(): boolean {
        return this.intoFrame() && !this.tabbing;
    }

    /** Whether the search box holds text typed (spaces count), not the "---" of an empty field at rest. */
    private hasText(): boolean {
        return this.input.value !== "" && !this.input.classList.contains("nlk-dash");
    }

    /** The text in the search box goes, and the controller hears it (see close). */
    private dropText(): void {
        this.textWatch?.abort();
        this.textWatch = undefined;
        if (!this.input.classList.contains("nlk-dash")) this.input.value = "";
        this.setTerm("");
    }

    /**
     * While text is in the search box, a press outside the field drops it, the list open or closed, as in the native
     * lookup; the empty box then shows "---" at rest. So does a click into a frame on the form (a web resource), which the
     * page only sees as its window losing the focus while keeping it. A press in the field, its list or the message under
     * it keeps the text; the focus leaving by the keyboard keeps it too, into a frame as well (Tab marks the task it moves
     * the focus in, see clickedIntoFrame).
     */
    private watchText(): void {
        const win = this.doc.defaultView;
        if (this.textWatch || this.destroyed || !win) return;
        const watch = new AbortController();
        this.textWatch = watch;
        const drop = (): void => {
            this.close("drop");
            this.idle();
        };
        // Capturing: before the press reaches anything that could stop it. pointerdown, as for the list (lookupUi
        // trackLayer): touch scrolling and some taps never produce a mousedown.
        this.doc.addEventListener(
            "pointerdown",
            (event) => {
                if (!this.root.contains(event.target as Node)) drop();
            },
            { capture: true, signal: watch.signal },
        );
        // Tab, anywhere on the page: the browser moves the focus (into a frame, say) in this same task, and the window's
        // blur comes with it; a click into a frame comes in a task of its own.
        this.doc.addEventListener(
            "keydown",
            (event) => {
                if (event.key !== "Tab") return;
                this.tabbing = true;
                setTimeout(() => (this.tabbing = false));
            },
            { capture: true, signal: watch.signal },
        );
        win.addEventListener(
            "blur",
            () => {
                if (this.clickedIntoFrame()) drop();
            },
            { signal: watch.signal },
        );
    }

    /** A click's late opening of the list (see wire) won't happen. */
    private cancelLateOpen(): void {
        clearTimeout(this.lateOpen);
        this.lateOpen = undefined;
    }

    private expandAria(open: boolean): void {
        for (const el of [this.input, this.searchButton]) {
            el.setAttribute("aria-expanded", String(open));
            // The popup the combobox controls is the tree of results.
            if (open) el.setAttribute("aria-controls", `${this.uid}-tree`);
            else el.removeAttribute("aria-controls");
        }
    }

    /** Draws the open list from the state: a message, or the heading and the rows; New and More... at the bottom. */
    private paintPop(): void {
        const s = this.state;
        if (!s || !this.pop || !this.list || !this.message || !this.head) return;
        // The row the keyboard is on, if it is on one: its row may go now (see keepRowFocus).
        const onRow = this.rowFocus();
        const lt = this.lt;
        let message = "";
        let listed = false;
        if (this.mode === "prompt") {
            message = lt.typeToSearch;
        } else if (s.optionsStatus === "error") {
            message = s.optionsError || this.t.loadFailed;
        } else {
            this.syncRows(s);
            const visible = this.itemRowCount();
            if (visible > 0) listed = true;
            // The next page failed while nothing shows yet: its error, with More... to try again.
            else if (s.loadMoreError && s.hasMore && !s.loadingMore) message = s.loadMoreError;
            else if (s.optionsStatus !== "ready" || s.loadingMore || (this.waitsForMore(s) && this.autoLoads < AUTO_LOAD_LIMIT)) message = this.t.loading;
            // Without checkboxes, page after page held only records already picked: More... goes on.
            else if (this.waitsForMore(s)) message = lt.refine;
            else message = s.createLabel ? lt.noRecordsCreate : lt.noRecords;
        }
        this.message.textContent = message;
        this.message.hidden = !message;
        this.list.hidden = !listed;
        if (listed && this.scrollHome) {
            this.scrollHome = false;
            this.list.scrollTop = 0;
        }
        this.head.hidden = !listed || !!this.settings.hideHeader;
        this.results?.setAttribute("aria-label", lt.resultsFor(s.label));
        if (listed && this.headText && this.headNote) {
            const settings = this.settings;
            const label = settings.tooltipHeader ? s.label : (s.formLabel ?? s.label);
            this.headText.textContent = settings.blankHeader ? "" : settings.labelHeader ? label : settings.headerText || s.tablePlural || label;
            // Three lines at most (see nlk-head-clip): the tooltip has all of it.
            if (settings.tooltipHeader) this.headText.title = label;
            if (this.settings.checkboxes) {
                const count = s.selected.length;
                const max = s.maxSelections ?? 0;
                this.headNote.textContent = max > 0 && count <= max ? lt.selectedOf(count, max) : lt.selectedCount(count);
            }
        }
        // The keyboard on New or More... (Tab reaches them): read before they show or hide below.
        // The element itself, not a flag: a browser takes the focus off an element as it is hidden (Chromium at once).
        const command = this.foot?.contains(this.doc.activeElement) ? (this.doc.activeElement as HTMLElement) : null;
        if (this.newButton) {
            // No tooltip, as on the native New: the accessible name still says what it creates.
            this.newButton.hidden = !s.createLabel;
            this.newButton.setAttribute("aria-label", s.createLabel ?? lt.newCommand);
        }
        // More...: the next page failed (it tries again), or the list stopped going on by itself (see autoLoad).
        const stuck = this.mode === "list" && s.optionsStatus === "ready" && s.hasMore && !s.loadingMore && (!!s.loadMoreError || this.autoLoads >= AUTO_LOAD_LIMIT);
        if (this.loadButton) this.loadButton.hidden = !stuck;
        // The footer band stays even without a command in it, as the native lookup's does (43px, see .nlk-foot), unless
        // Show + New button says no strip: then it shows only to hold a command.
        if (this.foot) {
            const holds = [this.newButton, this.loadButton].some((button) => !!button && !button.hidden);
            this.foot.hidden = !!this.settings.hideEmptyFoot && !holds;
        }
        // The command the keyboard was on went (New once the limit is reached, More... once its page loads): the keyboard
        // goes back to the search box rather than to the page: without scrolling for a change made elsewhere (a page that
        // loaded, the limit reached elsewhere), with it for the user's own tick (acting).
        if (command?.closest("[hidden]")) this.home({ preventScroll: !this.acting });
        // A next page that failed shows at the end of the list, hidden from screen readers (see syncRows): while it does,
        // the status says its text instead of the count, so that it is read out.
        const failedPage = listed && !s.loadingMore ? s.loadMoreError : null;
        const status = failedPage || (listed ? (s.hasMore ? lt.foundMore(this.itemRowCount()) : lt.found(this.itemRowCount())) : message);
        if (status !== this.lastPopStatus) {
            this.lastPopStatus = status;
            this.resultsStatus.textContent = status;
        }
        if (onRow) this.keepRowFocus(onRow);
        this.place();
        // Not from inside a render: the controller draws again at once when a page starts loading. Not after a page
        // failed either: scrolling or More... tries again, as in the Classic design, rather than every render.
        if (this.mode === "list" && s.optionsStatus === "ready" && this.waitsForMore(s) && !s.loadingMore && this.autoLoads < AUTO_LOAD_LIMIT && this.loadMoreTimer === undefined) {
            this.loadMoreTimer = setTimeout(() => {
                this.loadMoreTimer = undefined;
                if (!this.destroyed && this.pop && this.mode === "list") this.autoLoad();
            }, 0);
        }
    }

    /**
     * Loads the next page by itself while the list shows no row (every record on the pages so far already picked) or
     * can't scroll yet, up to AUTO_LOAD_LIMIT pages in a row that show nothing new.
     */
    private autoLoad(): void {
        const s = this.state;
        const list = this.list;
        if (!s || !list || !this.waitsForMore(s) || s.loadingMore) return;
        const visible = this.itemRowCount();
        const atEnd = !list.hidden && list.clientHeight > 0 && list.scrollTop + list.clientHeight >= list.scrollHeight - 40;
        if (visible > 0 && !atEnd) return;
        if (visible > this.autoBase) this.autoLoads = 0;
        this.autoBase = visible;
        // At the limit the list already says so and offers More... (see paintPop), which arms nothing more.
        if (this.autoLoads >= AUTO_LOAD_LIMIT) return;
        this.autoLoads++;
        this.loadMore();
    }

    /** Builds the rows when the records listed changed, then gives each its look. */
    private syncRows(s: ViewState): void {
        const list = this.list!;
        const withAll = this.settings.checkboxes && s.canSelectAll && s.options.length > 0;
        const iconKey = this.settings.showIcon ? `${s.tableName}|${s.tableIconVector ?? ""}` : "";
        if (s.options !== this.renderedOptions || this.term !== this.renderedTerm || iconKey !== this.renderedIcon) {
            const previous = this.renderedOptions;
            // Another page of a large table only adds rows: keep those there and the scroll position.
            const appended =
                previous !== null &&
                this.term === this.renderedTerm &&
                iconKey === this.renderedIcon &&
                previous.length > 0 &&
                s.options.length >= previous.length &&
                previous.every((o, i) => s.options[i] === o);
            // Another list (a new search, say): the pages it loads by itself are counted from nought again.
            if (!appended) this.autoLoads = this.autoBase = 0;
            this.renderedIcon = iconKey;
            const focusedId = (this.doc.activeElement as HTMLElement | null)?.closest?.("li.nlk-row")?.getAttribute("data-id") ?? null;
            this.tailRow?.remove();
            this.tailRow = undefined;
            if (!appended) {
                list.textContent = "";
                this.rowFor.clear();
                this.drawn.clear();
                this.allRow = undefined;
            }
            const fragment = this.doc.createDocumentFragment();
            for (let index = appended ? previous!.length : 0; index < s.options.length; index++) {
                const item = s.options[index];
                const row = this.buildRow(item, index);
                this.rowFor.set(item.id, row);
                fragment.appendChild(row);
            }
            list.appendChild(fragment);
            this.renderedOptions = s.options;
            this.renderedTerm = this.term;
            if (!appended) list.scrollTop = 0;
            if (focusedId && !appended) this.rowFor.get(focusedId)?.focus();
        }
        // Select all, always first, comes and goes on its own (the last page of a search makes it possible, say): the
        // rows stay as they are, and so does the scroll position.
        if (withAll && !this.allRow) {
            this.allRow = this.buildAllRow();
            list.insertBefore(this.allRow, list.firstChild);
        } else if (!withAll && this.allRow) {
            // Only a change made elsewhere takes it away (values added in another place, past the limit): without scrolling.
            if (this.doc.activeElement === this.allRow) this.home({ preventScroll: !this.acting });
            this.allRow.remove();
            this.allRow = undefined;
        }
        // "Loading..." or the failed page at the end of the list, as in the Classic design.
        const tail = s.loadingMore ? this.t.loading : (s.loadMoreError ?? "");
        if (tail && !this.tailRow) {
            this.tailRow = h(this.doc, "li", { class: "nlk-msg", role: "presentation", "aria-hidden": "true" });
            list.appendChild(this.tailRow);
        }
        if (this.tailRow) {
            if (tail) this.tailRow.textContent = tail;
            else {
                this.tailRow.remove();
                this.tailRow = undefined;
            }
        }
        this.refreshRows(s);
    }

    private buildAllRow(): HTMLLIElement {
        const doc = this.doc;
        return h(
            doc,
            "li",
            { class: "nlk-row nlk-all-row nlk-noicon", role: "treeitem", tabindex: -1, "aria-selected": "false", "aria-label": this.t.selectAll, "data-all": "" },
            h(doc, "div", { class: "nlk-row-check", "aria-hidden": "true" }, h(doc, "span", { class: "nlk-cb" }, icon(doc, "check", "nlk-tick"))),
            h(doc, "div", { class: "nlk-row-info", role: "presentation" }, h(doc, "span", null, this.t.selectAll)),
            h(doc, "span", { class: "nlk-row-count", "aria-hidden": "true" }),
        );
    }

    private buildRow(item: Item, index: number): HTMLLIElement {
        const doc = this.doc;
        const title = item.name.trim() ? item.name : this.t.noName;
        const details = [...(item.detailParts?.length ? item.detailParts : item.details ? [item.details] : [])];
        // A search that matched one of the columns (Search the columns under each option): that column comes first, on
        // the line that shows. Compared as the search compares (searchKey: case and accents folded),
        // so the column that made "resume" find "Résumé" is the one that shows.
        const term = searchKey(this.term.trim());
        const hit = term ? details.findIndex((detail) => searchKey(detail).includes(term)) : -1;
        if (hit > 0 && !searchKey(title).includes(term)) details.unshift(...details.splice(hit, 1));
        const more =
            details.length > 1
                ? h(doc, "button", { type: "button", class: "nlk-row-more", tabindex: -1, "aria-label": this.lt.moreDetails(title), "aria-expanded": "false" }, icon(doc, "down"))
                : undefined;
        return h(
            doc,
            "li",
            {
                class: this.settings.showIcon ? "nlk-row" : "nlk-row nlk-noicon",
                role: "treeitem",
                tabindex: -1,
                "aria-selected": "false",
                "aria-label": [title, ...details].join(", "),
                "aria-describedby": more ? this.detailsHint.id : undefined,
                "data-id": item.id,
                "data-index": index,
            },
            this.settings.checkboxes ? h(doc, "div", { class: "nlk-row-check", "aria-hidden": "true" }, h(doc, "span", { class: "nlk-cb" }, icon(doc, "check", "nlk-tick"))) : undefined,
            this.settings.showIcon ? h(doc, "div", { class: "nlk-row-icon", "aria-hidden": "true" }, this.tableGlyph()) : undefined,
            h(doc, "div", { class: "nlk-row-info", role: "presentation" }, this.highlighted(title), ...details.map((detail, j) => h(doc, "span", { hidden: j > 0 }, detail))),
            more,
        );
    }

    /** The name with the typed text in bold, where it appears in it. */
    private highlighted(name: string): HTMLSpanElement {
        // Matched and cut in lower case: a letter whose lower case is longer (a capital dotted İ) counts as it is matched.
        const lower = this.term.trim().toLocaleLowerCase();
        const at = lower ? name.toLocaleLowerCase().indexOf(lower) : -1;
        if (at < 0 || name.toLocaleLowerCase().length !== name.length) return h(this.doc, "span", null, name);
        return h(this.doc, "span", null, name.slice(0, at), h(this.doc, "b", null, name.slice(at, at + lower.length)), name.slice(at + lower.length));
    }

    /** Gives each row the look of its record: ticked, blocked by the limit, being saved, or hidden once picked. */
    private refreshRows(s: ViewState): void {
        const checks = this.settings.checkboxes;
        for (const item of s.options) {
            const row = this.rowFor.get(item.id);
            if (!row) continue;
            const selected = this.selectedIds.has(item.id);
            const blocked = s.maxReached && !selected && !holdsPlace(s, item.id);
            const saving = s.pending.has(item.id);
            // Without checkboxes, a picked record leaves the list, as in the native lookup.
            const gone = !checks && selected;
            const look = `${selected}|${blocked}|${saving}|${gone}`;
            if (this.drawn.get(item.id) === look) continue;
            this.drawn.set(item.id, look);
            row.setAttribute("aria-selected", String(selected));
            row.setAttribute("aria-disabled", String(blocked));
            row.classList.toggle("nlk-saving", saving);
            row.hidden = gone;
            row.querySelector(".nlk-cb")?.classList.toggle("nlk-sel", selected);
        }
        if (this.allRow) {
            const all = s.options.length > 0 && s.options.every((o) => this.selectedIds.has(o.id));
            this.allRow.setAttribute("aria-selected", String(all));
            this.allRow.querySelector(".nlk-cb")?.classList.toggle("nlk-sel", all);
            const count = this.allRow.querySelector(".nlk-row-count");
            if (count) setText(count, this.t.itemCount(s.options.length));
        }
        // Exactly one row is a tab stop: the one with the focus, or the first. Only the rows that change are touched: the
        // controller draws again after every write, over thousands of rows in a large table.
        const rows = this.rowElements();
        const focused = rows.find((li) => li === this.doc.activeElement);
        rows.forEach((li, i) => {
            const stop = (focused ? li === focused : i === 0) ? 0 : -1;
            if (li.tabIndex !== stop) li.tabIndex = stop;
        });
    }

    /** The rows in the list (Select all among them, picked records not), whether or not the list shows yet. */
    private rowElements(): HTMLLIElement[] {
        if (!this.list) return [];
        return (Array.from(this.list.children) as HTMLLIElement[]).filter((li) => li.classList.contains("nlk-row") && !li.hidden);
    }

    /** The rows the keyboard can reach: none while the list shows a message instead. */
    private visibleRows(): HTMLLIElement[] {
        return this.list && !this.list.hidden ? this.rowElements() : [];
    }

    /**
     * A press at the place of the corner magnifier (Magnifier = Always, in the bottom corner). While the search row is open
     * the magnifier is down in it, but the corner keeps its place, unseen, so its rectangle is still where the user saw
     * the magnifier. False without the setting, and where the corner takes no place (Search row Always, no value).
     */
    private inCorner(event: MouseEvent): boolean {
        const corner = this.cornerSearch;
        if (!corner) return false;
        const r = corner.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
    }

    /** The row the keyboard is on (or on a button in it), and its place among the rows that show; null when on none. */
    private rowFocus(): RowFocus | null {
        const active = this.doc.activeElement;
        const li = active && this.list?.contains(active) ? active.closest<HTMLLIElement>("li.nlk-row") : null;
        if (!li) return null;
        return { id: li.getAttribute("data-id"), all: li === this.allRow, index: this.visibleRows().indexOf(li) };
    }

    /**
     * The row the keyboard was on went while the list was drawn again (its record picked meanwhile and hidden, or another
     * list without it): the keyboard goes to the same record if it still shows, or to the row now in its place (the last
     * one past the end), or back to the search box when no row shows, rather than to the page. Focus that is somewhere
     * that still shows (the search box, the same row) is left where it is.
     */
    private keepRowFocus(was: RowFocus): void {
        const rows = this.visibleRows();
        const active = this.doc.activeElement as HTMLElement | null;
        const lost = !active || active === this.doc.body || !active.isConnected || (!!this.list?.contains(active) && !rows.some((li) => li.contains(active)));
        if (!lost) return;
        const target = this.rowLike(was, rows);
        if (!target) {
            // No row left (a change made elsewhere, or a message instead of the rows): without scrolling.
            this.home({ preventScroll: !this.acting });
            return;
        }
        rows.forEach((li) => (li.tabIndex = li === target ? 0 : -1));
        // Without scrolling: the list stays where the user put it (the next arrow key brings the row into view).
        target.focus({ preventScroll: true });
    }

    /** Among `rows`, the row of the same record, or else the one now in its place (the last one past the end). */
    private rowLike(was: RowFocus, rows: HTMLLIElement[]): HTMLLIElement | undefined {
        const same = was.all ? rows.find((li) => li === this.allRow) : rows.find((li) => li !== this.allRow && li.getAttribute("data-id") === was.id);
        return same ?? rows[Math.min(Math.max(was.index, 0), rows.length - 1)];
    }

    private itemRowCount(): number {
        return this.rowElements().filter((li) => li !== this.allRow).length;
    }

    /** A large table has more records to load, and loading them hasn't failed. */
    private waitsForMore(s: ViewState): boolean {
        return s.hasMore && !s.loadMoreError;
    }

    /** Loads the next page when the list is scrolled to its end, or can't scroll at all yet. */
    private maybeLoadMore(): void {
        const list = this.list;
        const s = this.state;
        if (!list || !s || list.hidden || !list.clientHeight || !s.hasMore || s.loadingMore) return;
        if (list.scrollTop + list.clientHeight >= list.scrollHeight - 40) this.loadMore();
    }

    private loadMore(): void {
        const s = this.state;
        if (s && s.hasMore && !s.loadingMore) this.callbacks.onLoadMore();
    }

    private place(): void {
        const pop = this.pop;
        const win = this.doc.defaultView;
        if (!pop || !win) return;
        const field = this.box.getBoundingClientRect();
        // No longer laid out (a script hid its section or tab while the list was open): the list closes by itself, as when
        // the field scrolls out of sight. A field never laid out while open is left as it is.
        if (field.width === 0 && field.height === 0) {
            if (this.openedVisible) this.closeByItself();
            return;
        }
        this.openedVisible = true;
        // The field scrolled out of sight, under the form's header or command bar too (they sit outside its scrolling
        // area): the list closes by itself, and the text typed stays.
        const clip = this.clipArea();
        if (field.bottom <= clip.top + 1 || field.top >= clip.bottom - 1) {
            this.closeByItself();
            return;
        }
        const view = this.visibleArea();
        const style = pop.style;
        const rtl = this.rtl();
        // The room below the field (under the list's 1px margin) and above it (the list overlaps the field's top pixel).
        const room = (down: boolean): number => (down ? view.bottom - field.bottom - 1 : field.top - view.top + 1);
        // A list without its header or its strip (List header none, Show + New button with no strip) needs less.
        const least = LEAST_SPACE - (this.settings.hideHeader ? HEAD_SPACE : 0) - (this.settings.hideEmptyFoot ? FOOT_SPACE : 0);
        // As the native list: below while the field's top is in the upper half of the visible window (the phone keyboard's
        // visual viewport included), above in the lower half, whatever the list's height; so a field with several lines of
        // chips opens it below, next to the search box. The side stays while the list is open, also when the form scrolls or
        // a tick grows the field, and is chosen again only once it has less room than the header, one record and the strip.
        // Each opening chooses anew (see close).
        if (this.down === undefined || room(this.down) < least) {
            const half = view.bottom - field.top >= field.top - view.top;
            this.down = room(half) >= least || room(half) >= room(!half) ? half : !half;
        }
        const down = this.down;
        // As wide as the field, at least 350px, at most the window without its scrollbar (clientWidth). It
        // starts at the field's start edge; where it would cross the window's edge there, it lines up with the field's far
        // edge, as the native list does; where neither fits, it slides just inside the window.
        const across = this.doc.documentElement.clientWidth || win.innerWidth;
        const width = Math.min(Math.max(field.width, POP_MIN_WIDTH), across);
        const start = rtl ? field.right - width : field.left;
        const end = rtl ? field.left : field.right - width;
        const fits = (left: number): boolean => left >= 0 && left + width <= across;
        // Whole pixels, as the native list: on a fractional position Chrome draws the list's text without ClearType.
        style.left = `${Math.round(fits(start) ? start : fits(end) ? end : Math.max(0, Math.min(start, across - width)))}px`;
        style.width = `${width}px`;
        style.top = down ? `${Math.round(field.bottom)}px` : "";
        // position: fixed is measured against the layout viewport, which is what clientHeight reports. Opened above,
        // the native list overlaps the field's top pixel row (below, its 1px margin leaves a gap under the field).
        style.bottom = down ? "" : `${Math.round(this.doc.documentElement.clientHeight - field.top - 1)}px`;
        style.maxHeight = `${Math.max(0, room(down))}px`;
    }

    // ---------------------------------------------------------------- interaction

    private wire(): void {
        const box = this.box;
        this.holdSearchRow();
        // Escape on a chip or on +N while the list is open closes it, as Escape in the search box does (and the Classic
        // design does from its values); the focus stays where it is.
        this.line.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && this.pop) {
                event.preventDefault();
                event.stopPropagation();
                this.close("keep");
            }
        });
        box.addEventListener("mouseenter", () => this.idle());
        box.addEventListener("mouseleave", () => this.idle());
        box.addEventListener("focusin", () => this.idle());
        // The focus leaving the field leaves the text in the search box, as in the native lookup: a press outside the
        // field drops it (see watchText). Only the look at rest follows.
        box.addEventListener("focusout", (event) => {
            if (!this.root.contains(event.relatedTarget as Node | null)) this.resumeRow = null;
            setTimeout(() => {
                if (!this.destroyed) this.idle();
            });
        });
        const searchClick = (): void => {
            if (!this.editable()) return;
            this.input.focus();
            this.browse(this.typedTerm());
        };
        // With the search row hidden, or "Open list on click", a click anywhere in the box (but on a chip or button)
        // goes to the search box, and opens the list as a click in the search box does.
        box.addEventListener("mousedown", (event) => {
            const s = this.state;
            const pressed = event.target as Element;
            // While the list is open, a press on a part of the field that takes no focus (beside the chips, a chip's icon,
            // the edge of the search row), with any button, would send the focus to the page: Escape, the arrow keys and
            // typing would no longer reach the list, which stays open. The focus stays where it is, on a row too; nothing
            // else happens.
            if (this.pop) {
                if (!pressed.closest("button, input, .nlk-chip-link")) event.preventDefault();
                return;
            }
            if (!s || event.button || !this.editable() || this.inputRow.hidden) return;
            if (pressed.closest("button, input, .nlk-chip")) return;
            if (!box.classList.contains("nlk-on-hover") && !box.classList.contains("nlk-on-click") && !s.openOnClick) return;
            event.preventDefault();
            // Magnifier in the bottom corner, Search row On hover: the magnifier moved down into the search row as the
            // mouse came over the field, so a press where it was is the press the user aimed at it (see cornerSearch).
            if (this.inCorner(event)) {
                searchClick();
                return;
            }
            this.input.focus();
            // Text left in the search box: the press only brings the focus back to it, as in the native lookup. So does one on
            // the scroll bar of the chips.
            if (!this.typedTerm() && !onScrollBar(this.chipsList, event)) this.start();
        });
        this.input.addEventListener("mousedown", (event) => {
            // Only the primary button opens the list (and may load the records), as in the box: not a right click (to
            // paste, say), whose menu would cover it, nor a middle click. Nor a click on text left in the search box: it
            // only places the caret, as in the native lookup.
            if (event.button || this.pop || !this.editable() || this.typedTerm()) return;
            // The press moves the focus here first; the list opens right after, only if the focus is still
            // in the field and no list opened meanwhile: on a busy computer a quick Escape, pick or click elsewhere could
            // otherwise come before it, and the list would open after them.
            this.cancelLateOpen();
            this.lateOpen = setTimeout(() => {
                this.lateOpen = undefined;
                if (!this.pop && !this.destroyed && this.editable() && !this.inputRow.hidden && this.box.contains(this.doc.activeElement)) this.start();
            });
        });
        this.input.addEventListener("input", (event) => {
            if (!this.editable()) return;
            this.input.classList.remove("nlk-dash");
            // Text in the search box: a press outside the field will drop it (see watchText).
            if (this.input.value) this.watchText();
            // Spaces alone, or around the same text, change nothing while the list is open: a list of every record stays,
            // rather than giving way to the prompt.
            const term = this.input.value.trim();
            if (this.pop && term === this.term) return;
            // A space after the text, once a message closed the list under a row, is meant for the row as well (see inputKey).
            if (this.resumeRow && term === this.term && (event as InputEvent).data === " ") this.browseInView(term);
            else this.search(term);
        });
        this.input.addEventListener("keydown", (event) => this.inputKey(event));
        // With the list closed, the press leaves the focus where it is (the click sends it to the search box): Safari gives
        // a pressed button no focus, and a search row that shows only with the focus in the field would go before the click.
        this.searchButton.addEventListener("mousedown", (event) => {
            if (!this.pop) event.preventDefault();
        });
        this.searchButton.addEventListener("click", searchClick);
        if (this.cornerSearch) {
            // The press doesn't move the focus to the corner button: the click sends it to the search box, which opens the
            // search row (where the magnifier then is), and opens the list as the search row's magnifier does.
            this.cornerSearch.addEventListener("mousedown", (event) => event.preventDefault());
            this.cornerSearch.addEventListener("click", searchClick);
        }
        // On the magnifier, ↓ and Escape as in the search box. Tab goes on into the list, or round (see loop).
        this.searchButton.addEventListener("keydown", (event) => this.navKey(event));
        // Escape anywhere in the field cancels a click's late opening (see the search box's mousedown), before anything
        // handles the key.
        this.root.addEventListener(
            "keydown",
            (event) => {
                if (event.key === "Escape") this.cancelLateOpen();
            },
            true,
        );
        this.root.addEventListener("keydown", (event) => {
            // Enter held down on a button of the field or its list (+N, the magnifier, Dismiss, New, More...) clicks it once:
            // the browser clicks it again on every repeat, so +N would expand and collapse again and again.
            if (event.repeat && event.key === "Enter" && (event.target as Element).closest("button")) event.preventDefault();
            this.loop(event);
        });
        this.plus.addEventListener("click", () => {
            this.expanded = !this.expanded;
            if (this.state) {
                this.renderChips(this.state);
                this.layout(this.state);
            }
            this.fit();
            (this.expanded ? this.plus : this.inputRow.hidden ? this.firstChip() : this.input)?.focus();
        });
        this.chipsList.addEventListener("click", (event) => {
            const target = event.target as Element;
            const del = target.closest<HTMLElement>(".nlk-chip-del");
            if (del) {
                const item = this.itemOf(del);
                if (item) this.remove(item);
                return;
            }
            // The name is a div with role link, as in the native lookup (a real link would show its address in the
            // browser's status bar): a click opens the record. Where links can't be followed (the mobile app, offline),
            // and with In a dialog for a plain click, the controller opens it; otherwise it opens in a new tab, which is
            // also what Ctrl, Shift or Cmd with the click asks for.
            const link = target.closest<HTMLElement>(".nlk-chip-link[data-url]");
            const item = link && this.itemOf(link);
            // A double-click opens the record once: its second click opens nothing, on whichever chip it lands.
            if (!link || !item || event.detail > 1) return;
            event.preventDefault();
            if (this.state?.interceptLinks || (this.state?.openInDialog && plainClick(event))) this.callbacks.onOpenRecord(item);
            else this.openInNewTab(link);
        });
        // Chrome and Edge on Windows start scrolling on a middle press, and then report no middle click.
        this.chipsList.addEventListener("mousedown", (event) => {
            if (event.button === 1 && (event.target as Element).closest(".nlk-chip-link[data-url]")) event.preventDefault();
        });
        // A middle click opens a new tab, as it does on a link; a middle double-click opens one tab, not two.
        this.chipsList.addEventListener("auxclick", (event) => {
            if (event.button !== 1 || event.detail > 1 || this.state?.interceptLinks) return;
            const link = (event.target as Element).closest<HTMLElement>(".nlk-chip-link[data-url]");
            if (!link) return;
            event.preventDefault();
            this.openInNewTab(link);
        });
        this.chipsList.addEventListener("keydown", (event) => {
            const link = (event.target as Element).closest<HTMLElement>(".nlk-chip-link");
            if (link) this.chipKey(event, link);
        });
        this.dismissButton.addEventListener("click", () => {
            const hadFocus = this.doc.activeElement === this.dismissButton;
            // The user's own: the redraw that hides Dismiss under the keyboard brings the field into view (see renderTexts).
            this.act(() => this.callbacks.onDismissError());
            if (hadFocus) this.home();
        });
    }

    private itemOf(el: Element): Item | undefined {
        const id = el.closest<HTMLElement>("[data-id]")?.dataset.id;
        return this.state?.selected.find((i) => i.id === id);
    }

    /** The record of a chip's name in a new tab: what a link would do (the name is not one, see buildChip). */
    private openInNewTab(link: HTMLElement): void {
        const url = link.dataset.url;
        if (url) this.doc.defaultView?.open(url, "_blank", "noopener,noreferrer");
    }

    private inputKey(event: KeyboardEvent): void {
        if (event.isComposing || event.keyCode === 229) return;
        // Space ticks a row as Enter does: after a message closed the list under it (see resumeRow), so does it here. After
        // a text it is typed first (see wire): more of the text may follow.
        const meantForRow = event.key === " " && !!this.resumeRow && !this.typedTerm();
        if (event.key !== "Enter" && !meantForRow) {
            this.navKey(event);
            return;
        }
        event.preventDefault();
        // Enter held down: once. Each pick sends the focus back here, so its repeats would list every record, pick the
        // first one, and so on.
        if (!this.editable() || event.repeat) return;
        const first = this.mode === "list" ? this.visibleRows().find((li) => li !== this.allRow) : undefined;
        const item = first ? this.optionOf(first) : undefined;
        if (item) {
            // With checkboxes, Enter ticks the first record, and never unticks it.
            if (!this.settings.checkboxes || !this.selectedIds.has(item.id)) this.choose(item);
        } else if (!this.typedTerm() || this.resumeRow || (this.pop && this.state?.optionsStatus === "error")) {
            this.browseInView(this.typedTerm());
        }
        // Text left in the search box after its list closed: Enter does nothing, as in the native lookup (the magnifier
        // searches it, and typing does), unless a message closed it (see resumeRow).
    }

    /**
     * Enter in the empty search box: every record, with the field brought into view first. The form may have been
     * scrolled since the search box got the focus, and a list opened on a field out of sight closes at once (see place):
     * the key would do nothing. The mouse needs none of this: the field is where it was pressed.
     */
    private browseInView(term = ""): void {
        this.input.scrollIntoView?.({ block: "nearest" });
        const was = this.resumeRow;
        this.browse(term);
        if (!was) return;
        const rows = this.visibleRows();
        const row = this.rowLike(was, rows);
        if (row) this.focusRow(rows.indexOf(row));
    }

    /**
     * Search row On hover or On click: the search row hides once the focus has left the field and the list is closed. A
     * press outside the field (and its list) moves the focus at once, so without this the row would hide and everything
     * below the field move up under the pointer before the release, and the click land elsewhere. While such a press is
     * held, the box keeps the row (nlk-hold, see lookupStyles.ts); it goes with the click, before what was clicked hears of
     * it where a list may open, which then finds its place (see mayOpenList). Without a click, it goes 50 ms after a mouse's
     * release, and 600 ms after a touch's, whose click comes later. A press still held keeps the row however long it lasts.
     * A release the page never sees (a context menu on macOS takes it, or another window comes to the front during the
     * press) ends the hold at the next move of that pointer over the page with no button pressed, or when the window loses
     * the focus.
     * The box keeps the row as well while the window is without the focus that the field has in it: the press that brings the
     * user back may be on something below the field.
     */
    private holdSearchRow(): void {
        this.pressListeners = new AbortController();
        const options = { capture: true, signal: this.pressListeners.signal };
        let pointer: number | undefined;
        const end = (): void => {
            clearTimeout(this.holdTimer);
            this.box.classList.remove("nlk-hold");
        };
        // Only the press that holds the row ends it: not a touch elsewhere lifted or cancelled while it is held.
        const seen = (then: (event: PointerEvent) => void) => (event: PointerEvent): void => {
            if (event.pointerId !== pointer) return;
            pointer = undefined;
            then(event);
        };
        this.doc.addEventListener(
            "pointerdown",
            (event) => {
                const target = event.target as Node;
                const cls = this.box.classList;
                if (!cls.contains("nlk-on-hover") && !cls.contains("nlk-on-click")) return;
                if (this.box.contains(target) || this.pop?.contains(target)) return;
                if (!this.pop && !this.box.contains(this.doc.activeElement)) return;
                clearTimeout(this.holdTimer);
                cls.add("nlk-hold");
                pointer = event.pointerId;
            },
            options,
        );
        // A mouse's click comes with the release, and the middle button has none; a touch's comes some time after it.
        const released = seen((event) => {
            clearTimeout(this.holdTimer);
            this.holdTimer = setTimeout(end, event.pointerType === "mouse" ? 50 : 600);
        });
        const clicked = (event: Event): void => {
            clearTimeout(this.holdTimer);
            if (!this.box.classList.contains("nlk-hold") || mayOpenList(event.target as Element)) end();
            else this.holdTimer = setTimeout(end);
        };
        this.doc.addEventListener("pointerup", released, options);
        this.doc.addEventListener("pointercancel", seen(end), options);
        this.doc.addEventListener("click", clicked, options);
        this.doc.addEventListener(
            "pointermove",
            (event) => {
                if (event.pointerId === pointer && !event.buttons) end();
            },
            options,
        );
        const signal = this.pressListeners.signal;
        const win = this.doc.defaultView;
        win?.addEventListener(
            "blur",
            () => {
                end();
                const active = this.doc.activeElement;
                if (this.box.contains(active) || this.pop?.contains(active)) this.box.classList.add("nlk-hold");
            },
            { signal },
        );
        win?.addEventListener("focus", end, { signal });
    }

    /**
     * Keys in the search box and on the magnifier. With the list closed they do nothing here: text left in the search box
     * is searched by neither Down nor Escape, which goes on to the form, as in the native lookup. Not the Escape meant for
     * the list a message has just closed (see resumeRow and justClosed).
     */
    private navKey(event: KeyboardEvent): void {
        if (event.key === "ArrowDown" && this.mode === "list" && this.visibleRows().length) {
            event.preventDefault();
            this.focusRow(0);
        } else if (event.key === "ArrowDown" && this.pop) {
            // No rows (Type to search, Loading..., No records found, a message): Down stays in the search box, as in the
            // native lookup; Tab reaches New and More... (see loop). Prevented: the
            // caret doesn't jump, and Down on the magnifier doesn't scroll the form.
            event.preventDefault();
        } else if (event.key === "Escape" && (this.pop || this.resumeRow || justClosed(this.messageClosedAt))) {
            event.preventDefault();
            event.stopPropagation();
            this.resumeRow = null;
            this.messageClosedAt = -Infinity;
            this.close("keep");
        }
    }

    /**
     * While the list is open, Tab and Shift+Tab stay in the field and its list, as the native lookup's do: past the list's
     * last stop, Tab goes round to the field's first (the first chip, or the search box), and Shift+Tab from the field's
     * first goes to the list's last; between them the browser moves the focus, the list coming right after the box (see
     * buildPop). Escape closes the list, and Tab then leaves the field. Not with Ctrl, Alt or Cmd, nor while an input
     * method composes text (it may use Tab), nor once something else took the key.
     */
    private loop(event: KeyboardEvent): void {
        if (event.key !== "Tab" || !this.pop || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.keyCode === 229) return;
        const stops = [...tabStops(this.box), ...tabStops(this.pop)];
        const target = event.target as Node;
        const side = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
        if (!stops.length || stops.some((stop) => target.compareDocumentPosition(stop) & side)) return;
        event.preventDefault();
        stops[event.shiftKey ? stops.length - 1 : 0].focus();
    }

    private chipKey(event: KeyboardEvent, link: HTMLElement): void {
        const item = this.itemOf(link);
        if (!item) return;
        const links = (Array.from(this.chipsList.querySelectorAll<HTMLElement>(".nlk-chip-link")) as HTMLElement[]).filter((l) => !l.closest("li")?.hidden);
        const at = links.indexOf(link);
        const step = this.rtl() ? -1 : 1;
        if ((event.key === "Backspace" || event.key === "Delete") && this.editable()) {
            event.preventDefault();
            if (!event.repeat) this.remove(item);
        } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            const to = links[at + (event.key === "ArrowRight" ? step : -step)];
            if (to) {
                event.preventDefault();
                to.focus();
            }
        } else if (event.key === "Enter" && this.state?.openRecords) {
            event.preventDefault();
            // Held down: the record opens once, not once more on every repeat.
            if (event.repeat) return;
            // Ctrl, Cmd or Shift with Enter: a new tab, as with a click; where links can't be
            // followed (the mobile app, offline), the controller opens it.
            if ((event.ctrlKey || event.metaKey || event.shiftKey) && !this.state.interceptLinks && link.dataset.url) this.openInNewTab(link);
            else this.callbacks.onOpenRecord(item);
        }
        // Tab and Shift+Tab are the browser's: only the first chip is a tab stop, so Shift+Tab from a later chip goes to the
        // first, as in the native lookup (and round the open list, see loop).
    }

    private rowKey(event: KeyboardEvent, li: HTMLLIElement): void {
        if (event.isComposing || event.keyCode === 229) return;
        const rows = this.visibleRows();
        const i = rows.indexOf(li);
        const forward = this.rtl() ? "ArrowLeft" : "ArrowRight";
        switch (event.key) {
            case "ArrowDown":
                event.preventDefault();
                if (rows[i + 1]) this.focusRow(i + 1);
                // Past the last record: the next page of a large table; otherwise Down stays, as in the native lookup (Tab
                // reaches New and More..., see loop).
                else if (this.state?.hasMore) this.loadMore();
                return;
            case "ArrowUp":
                event.preventDefault();
                if (i > 0) this.focusRow(i - 1);
                else this.home();
                return;
            case "ArrowRight":
            case "ArrowLeft":
                event.preventDefault();
                this.toggleDetails(li, event.key === forward);
                return;
            case "Enter":
            case " ":
                event.preventDefault();
                // Held down: once, not a pick or a tick on every repeat.
                if (event.repeat) return;
                // On the More details arrow (a click on it leaves the focus there): the arrow's own action.
                if ((event.target as Element).closest(".nlk-row-more")) {
                    this.toggleDetails(li);
                    return;
                }
                this.activateRow(li);
                // Without checkboxes, the key's repeats are swallowed from now on (see swallowRepeats); set up after the
                // pick, so that the pick takes no longer.
                if (!this.settings.checkboxes) this.swallowRepeats(event.key);
                return;
            case "Escape":
                event.preventDefault();
                event.stopPropagation();
                this.close("keep");
                this.home();
                return;
            default:
                // Typing goes back to the search box, which takes the key, at the end of its text, as in the native
                // lookup: any one character, one typed with AltGr too (@ or € on a French or German keyboard, which
                // Windows reports as Ctrl+Alt), but no shortcut with Ctrl, Alt or Cmd.
                if (!this.inputRow.hidden && /^.$/u.test(event.key) && (event.getModifierState("AltGraph") || !(event.ctrlKey || event.altKey || event.metaKey))) {
                    const end = this.input.value.length;
                    this.input.focus();
                    this.input.setSelectionRange(end, end);
                }
        }
    }

    /**
     * A row picked by key without checkboxes: the list closes and the focus goes back to the search box (or to the first
     * chip), where the key still held down would go on, Space typing in the search box and opening the list again. Its
     * repeats are swallowed until it is released, or until the window loses the focus (the release may then never reach
     * the page), or until the field goes (see destroy).
     */
    private swallowRepeats(key: string): void {
        // The pick made the field go (see destroy): nothing is left to guard.
        if (this.destroyed) return;
        const listeners = new AbortController();
        this.repeatListeners.add(listeners);
        listeners.signal.addEventListener("abort", () => this.repeatListeners.delete(listeners));
        const options = { capture: true, signal: listeners.signal };
        this.doc.addEventListener(
            "keydown",
            (event) => {
                if (event.key === key && event.repeat) event.preventDefault();
            },
            options,
        );
        this.doc.addEventListener(
            "keyup",
            (event) => {
                if (event.key === key) listeners.abort();
            },
            options,
        );
        this.doc.defaultView?.addEventListener("blur", () => listeners.abort(), { signal: listeners.signal });
    }

    private focusRow(i: number): void {
        const rows = this.visibleRows();
        rows.forEach((li, j) => (li.tabIndex = j === i ? 0 : -1));
        rows[i]?.focus();
        if (i >= rows.length - 3) this.loadMore();
    }

    private toggleDetails(li: HTMLElement, force?: boolean): void {
        const button = li.querySelector(".nlk-row-more");
        if (!button) return;
        const open = force ?? button.getAttribute("aria-expanded") !== "true";
        button.setAttribute("aria-expanded", String(open));
        li.setAttribute("aria-expanded", String(open));
        button.replaceChildren(icon(this.doc, open ? "up" : "down"));
        Array.from(li.querySelectorAll<HTMLElement>(".nlk-row-info > span"))
            .slice(2)
            .forEach((span) => (span.hidden = !open));
        this.place();
    }

    private optionOf(li: HTMLElement): Item | undefined {
        const s = this.state;
        const index = Number(li.dataset.index);
        const item = s?.options[index];
        return item && item.id === li.dataset.id ? item : undefined;
    }

    private activateRow(li: HTMLLIElement): void {
        if (li === this.allRow) {
            this.toggleAll();
            return;
        }
        const item = this.optionOf(li);
        if (item) this.choose(item);
    }

    private choose(item: Item): void {
        if (!this.editable()) return;
        if (this.settings.checkboxes) this.toggle(item);
        else this.pick(item);
    }

    /** Without checkboxes: the record is added, the list closes and the search box is ready for the next one. */
    private pick(item: Item): void {
        const s = this.state!;
        if (this.selectedIds.has(item.id)) return;
        if (s.maxReached && !holdsPlace(s, item.id)) {
            if (s.note) this.announce(s.note);
            return;
        }
        // The text typed goes with the list, before the pick (the controller searches nothing more).
        this.close("drop");
        // The user's own (see act): a pick that fills the field hides the search row, and the first chip that takes the
        // keyboard comes into view; the home() after it can't do that, the browser ignores a focus() on the element
        // that already has the focus.
        this.act(() => this.callbacks.onToggle(item, true));
        // As its chip reads (with Chip text columns, the name alone may not tell two records apart); only when it was
        // added: a pick refused at once says nothing.
        if (this.selectedIds.has(item.id)) this.announce(this.t.announceSelected(this.chipText(item)));
        this.home();
    }

    /** With checkboxes: the record is ticked or unticked, and the list stays open. */
    private toggle(item: Item): void {
        const s = this.state!;
        const on = this.selectedIds.has(item.id);
        if (!on && s.maxReached && !holdsPlace(s, item.id)) {
            if (s.note) this.announce(s.note);
            return;
        }
        // The user's own (see act): a tick that takes away the chip the keyboard was on brings the search box into view,
        // as Delete on that chip does.
        this.act(() => this.callbacks.onToggle(item, !on));
        // Only what happened: a tick refused at once says nothing.
        if (this.selectedIds.has(item.id) !== on) this.announce(on ? this.t.announceRemoved(this.chipText(item)) : this.t.announceSelected(this.chipText(item)));
    }

    private toggleAll(): void {
        const s = this.state;
        if (!s || !this.editable() || !s.canSelectAll || s.options.length === 0) return;
        const all = s.options.every((o) => this.selectedIds.has(o.id));
        // The user's own, as a tick (see act).
        this.act(() => this.callbacks.onToggleAll(s.options, !all));
        this.announce(all ? this.t.announceAllRemoved(s.options.length) : this.t.announceAllSelected(s.options.length));
    }

    private remove(item: Item): void {
        if (!this.editable()) return;
        // The user's own: the redraw that takes the chip away under the keyboard brings the field into view (see
        // renderChips), as the focus going home after it does when the chip didn't have it.
        this.act(() => this.callbacks.onToggle(item, false));
        // Only when the value went: a removal refused or held back at once says nothing.
        if (!this.selectedIds.has(item.id)) this.announce(this.t.announceRemoved(this.chipText(item)));
        this.home();
    }

    /**
     * Runs the user's own change (a pick, a tick, Select all, a removal, Dismiss): the focus its redraw moves comes into
     * view (see acting). The controller draws inside the call.
     */
    private act(action: () => void): void {
        this.acting = true;
        try {
            action();
        } finally {
            this.acting = false;
        }
    }

    /** A click in the empty search box: the prompt to type, or every record with "Open list on click". */
    private start(): void {
        if (this.state?.openOnClick) this.browse();
        else this.openAs("prompt");
    }

    /** Typing: the records that match (the prompt again once the text is cleared). */
    private search(term: string): void {
        // The controller hears the text first: the list opens on the records that match, not on all of them.
        this.setTerm(term);
        this.openAs(term ? "list" : "prompt");
    }

    /** Enter in the empty box, or the magnifier: every record (that matches the text typed, from the magnifier). */
    private browse(term = ""): void {
        if (!this.editable()) return;
        if (!term && !this.input.classList.contains("nlk-dash")) this.input.value = "";
        this.setTerm(term);
        this.openAs("list");
    }

    /** Tells the controller the search text, once per change (it filters the records, or asks the server). */
    private setTerm(term: string): void {
        if (term === this.term) return;
        this.term = term;
        this.callbacks.onSearch(term);
    }

    private typedTerm(): string {
        return this.input.classList.contains("nlk-dash") ? "" : this.input.value.trim();
    }

    /** Where the focus goes back to: the search box, or the first chip when the search box isn't there. */
    private home(options?: FocusOptions): void {
        if (!this.inputRow.hidden && !this.input.disabled) this.input.focus(options);
        else this.firstChip()?.focus(options);
    }

    private firstChip(): HTMLElement | undefined {
        return this.chipsList.querySelector<HTMLElement>("li:not([hidden]) .nlk-chip-link") ?? undefined;
    }

    /** New: quick create opens; the list stays closed until it has closed (see createDone). The text typed goes. */
    private startCreate(): void {
        if (this.creating || !this.editable() || !this.state?.createLabel) return;
        this.focusAfterCreate = true;
        this.creating = true;
        this.close("drop");
        this.callbacks.onCreate();
    }

    public createDone(): void {
        if (!this.creating || this.destroyed) return;
        this.creating = false;
        // Text typed before quick create took the focus didn't search: it goes.
        this.dropText();
        if (this.focusAfterCreate) this.home();
        this.focusAfterCreate = false;
    }

    private editable(): boolean {
        const s = this.state;
        return !!s && s.ready && !s.disabled && !s.fatalError;
    }

    private rtl(): boolean {
        try {
            return this.doc.defaultView?.getComputedStyle(this.root).direction === "rtl";
        } catch {
            return false;
        }
    }

    /** Says `message` (several made in one go are read together, see view.ts announce). */
    private announce(message: string): void {
        if (this.announceBatchOpen) {
            if (!this.announcing.includes(message)) this.announcing.push(message);
            return;
        }
        this.announcing = [message];
        this.announceBatchOpen = true;
        queueMicrotask(() => {
            this.announceBatchOpen = false;
        });
        this.live.textContent = "";
        clearTimeout(this.announceTimer);
        this.announceTimer = setTimeout(() => {
            if (!this.destroyed) this.live.textContent = this.announcing.join(". ");
        }, 30);
    }

    /** The control's root element (used by the form bridge to find quick create panes and dialogs). */
    public element(): HTMLElement {
        return this.root;
    }

    public destroy(): void {
        this.close("silent");
        // The text's watch and a click's late opening go too (no word to the controller, which is going away).
        this.textWatch?.abort();
        this.textWatch = undefined;
        this.cancelLateOpen();
        this.pressListeners?.abort();
        for (const listeners of [...this.repeatListeners]) listeners.abort();
        clearTimeout(this.holdTimer);
        this.kept = undefined;
        this.destroyed = true;
        clearTimeout(this.announceTimer);
        clearTimeout(this.loadMoreTimer);
        this.resizeObserver?.disconnect();
        const win = this.doc.defaultView;
        if (this.fitFrame && win) win.cancelAnimationFrame(this.fitFrame);
        this.root.remove();
    }
}

/** Whether a record that isn't selected still takes a place toward the limit (see ViewState.held), or is being removed. */
function holdsPlace(state: ViewState, id: string): boolean {
    return state.pending.has(id) || !!state.held?.has(id);
}
