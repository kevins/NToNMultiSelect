import { Strings } from "./strings";
import { GLYPH, ensureStyles } from "./styles";
import { Item } from "./types";

export type OptionsStatus = "idle" | "loading" | "ready" | "error";

export interface ViewState {
    /** Current (desired) selection, sorted. */
    selected: Item[];
    /** Items whose change is still being written. */
    pending: Set<string>;
    /** Rows to list in the menu (already filtered by the search term). */
    options: Item[];
    optionsStatus: OptionsStatus;
    optionsError: string | null;
    /** More rows can be loaded by scrolling (server mode). */
    hasMore: boolean;
    loadingMore: boolean;
    /** A "load more" page failed; shown at the end of the list (scrolling retries). */
    loadMoreError: string | null;
    /** Show the "Select all" row (every matching row is loaded and the form's settings allow it). */
    canSelectAll: boolean;
    /** The "Maximum selections" setting is reached: unselected rows can't be picked until something is removed. */
    maxReached: boolean;
    /**
     * Records that take a place toward the limit without being selected (a removal on its way, an add whose outcome
     * isn't known yet): picking one of them again takes no new place, so it isn't blocked at the limit.
     */
    held?: ReadonlySet<string>;
    /** Short hint shown at the top of the list (used for the selection limit), or null. */
    note: string | null;
    /** False until metadata and the saved values are loaded (the field shows blank instead of a misleading "---"). */
    ready: boolean;
    disabled: boolean;
    /** The field's label and the column's description, as the app joins them (mode.label): for screen readers. */
    label: string;
    /** The label alone, as the form shows it (see withoutDescription): for every text that shows. */
    formLabel?: string;
    placeholder: string;
    /**
     * The Placeholder setting is "Look for" (see isLookForPlaceholder): Design = Lookup shows the native lookup's "Look for
     * <field>" instead of placeholder.
     */
    lookForPlaceholder?: boolean;
    /** Last write error (shown under the field until dismissed or the next successful change). */
    error: string | null;
    /** Grey text under the field, e.g. "Your selections are linked when you save the record." */
    hint: string | null;
    /** Configuration/metadata problem: the control cannot work at all. */
    fatalError: string | null;
    /** Text of the optional "+ New ..." button; null hides it. */
    createLabel: string | null;
    /** Clicking into the box opens the list (off by default: the native control opens it from the chevron only). */
    openOnClick: boolean;
    /** "Open selected records": each selected value is a link that opens its record in a new tab. */
    openRecords: boolean;
    /**
     * The links can't simply be followed here (the mobile app, Outlook, offline): a click on one goes to onOpenRecord
     * instead of the browser.
     */
    interceptLinks: boolean;
    /**
     * "Open selected records" = In a dialog: a plain click on a link goes to onOpenRecord, which opens the record in a
     * dialog over the form. Ctrl, Shift or Cmd with the click (and the middle button) still open a new tab, as for any link.
     */
    openInDialog?: boolean;
    /**
     * "Columns under each option" is on: a row whose item has details shows them on a second line, and the list shows
     * four such rows, with or without Select all.
     */
    withDetails?: boolean;
    /** Design = Lookup: plural display name of the related table, the heading of the results list (e.g. "Skills"). */
    tablePlural?: string;
    /** Design = Lookup: logical name of the related table and its vector icon web resource, for the record icons. */
    tableName?: string;
    tableIconVector?: string | null;
    /**
     * Design = Lookup: the chips show their chip text columns (Item.chipParts). Off when none are set, or once a read
     * has turned them off: then every chip shows its name alone.
     */
    chipText?: boolean;
    /** Design = Lookup: the "Maximum selections" setting (0 or null: no limit), for "2 of 5 selected". */
    maxSelections?: number | null;
    /** The host column is required now, as the form's asterisk shows it (see HostField.isRequired): screen readers hear it. */
    required?: boolean;
}

/** What the controller needs from a view: the Classic MultiSelectView and the Lookup design's LookupDesignView. */
export interface ControlView {
    render(state: ViewState): void;
    createDone(): void;
    element(): HTMLElement;
    destroy(): void;
}

export interface ViewCallbacks {
    onToggle(item: Item, select: boolean): void;
    onToggleAll(items: Item[], select: boolean): void;
    onSearch(term: string): void;
    onOpen(): void;
    onLoadMore(): void;
    onDismissError(): void;
    onCreate(): void;
    /** Address of the item's record for "Open selected records", or null when it can't be linked to. */
    recordUrl(item: Item): string | null;
    /** Opens the item's record in a new tab: Enter on a highlighted chip, and link clicks while interceptLinks is set. */
    onOpenRecord(item: Item): void;
}

const ERROR_ICON =
    '<svg class="ntnms-error-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="7.5" fill="#a4262c"/><path d="M8 4v5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.6" r="1" fill="#fff"/></svg>';

/** Height of the list's scrolling part: four 35px rows under Select all, the same as the native control. */
const LIST_MAX_HEIGHT = 140;
/** Height of a row: without Select all, the list takes its place and shows five (see listMaxHeight). */
const ROW_HEIGHT = 35;
/** Height of a row with a second line ("Columns under each option"). */
const DETAILS_ROW_HEIGHT = 51;
/**
 * The scrolling part with columns under each option: four such rows, with or without Select all (whole rows, and no
 * taller list: a fifth would not fit in the room Select all leaves).
 */
const DETAILS_LIST_MAX_HEIGHT = 4 * DETAILS_ROW_HEIGHT;

/** Tallest the whole list can get (padding, Select all, note, rows, + New, borders); used to pick a side once. */
function menuMaxHeight(withDetails: boolean): number {
    return 13 + 35 + 22 + (withDetails ? DETAILS_LIST_MAX_HEIGHT : LIST_MAX_HEIGHT) + 35 + 2;
}
/** Chips rendered while the field is collapsed. More are only built when the user expands the field. */
const MAX_COLLAPSED_CHIPS = 50;
/** Names spelled out for screen readers before switching to just the count. */
const MAX_SPOKEN_NAMES = 10;
/**
 * Keys kept while the open list waits for its rows (see MultiSelectView.pendingKeys): at most this many runs of the same
 * key. A key held down repeats some 30 times a second; a run only counts its presses, however many.
 */
const MAX_PENDING_RUNS = 200;
/** Rows a page key moves the highlight by. */
const PAGE_STEP = 4;

/** What a key does to the highlight of the open list: Down, Up, Page Down, Page Up, Ctrl+Home, Ctrl+End. */
type NavigationKey = "next" | "previous" | "pageDown" | "pageUp" | "first" | "last";
/** Keys kept while the list waits (see MultiSelectView.pendingKeys): the same key pressed `count` times in a row. */
interface PendingKeys {
    key: NavigationKey;
    count: number;
}


/**
 * Whether `key` goes from the record `current` past the last of the `count` records loaded: Down from the last one, or
 * Page Down from one of the last few. Ctrl+End doesn't (it would load every page of a large table).
 */
function passesLoaded(current: number | null, key: NavigationKey, count: number): boolean {
    if (current !== null && current >= count) return false;
    if (key === "next") return current === count - 1;
    if (key === "pageDown") return (current ?? 0) + PAGE_STEP > count - 1;
    return false;
}

/**
 * Where `key` moves the highlight from `current` (null: nothing highlighted yet), in a list whose keyboard stops run from
 * `first` to `last` (see MultiSelectView.highlightStops). A list without stops (no rows and no "+ New") keeps it where it is.
 */
function moveHighlight(current: number | null, key: NavigationKey, first: number, last: number): number | null {
    if (last < 0) return current;
    switch (key) {
        case "next":
            return current === null ? first : Math.max(first, Math.min(current + 1, last));
        case "previous":
            return current === null ? last : Math.min(last, Math.max(current - 1, first));
        case "pageDown":
            return Math.max(first, Math.min(last, (current ?? 0) + PAGE_STEP));
        case "pageUp":
            return Math.max(first, Math.min(last, (current ?? 0) - PAGE_STEP));
        case "first":
            return first;
        case "last":
            return last;
    }
}

/**
 * What the list rows were last drawn with, so the next refresh only has to touch the rows that changed since. The sets
 * are kept as they are, not copied: the controller passes new ones when the selection or the writes change, and the
 * view starts a new visitedRows set when the selection changes.
 */
interface DrawnRows {
    selected: ReadonlySet<string>;
    pending: ReadonlySet<string>;
    held: ReadonlySet<string>;
    visited: ReadonlySet<string>;
    maxReached: boolean;
    /** Row with the keyboard highlight: an index into state.options, or null. */
    current: number | null;
}

/**
 * A new prefix for the ids of one control's elements, unique in `doc`: the count is kept on the document, so that the
 * controls of another bundle on the same page (another publisher's build of this control, or another version with this scheme) never get the same
 * ids. Versions before it numbered "ntnms1", "ntnms2"... per bundle: the dash keeps clear of those too.
 */
function newInstanceId(doc: Document): string {
    const holder = doc as unknown as Record<symbol, number | undefined>;
    const key = Symbol.for("ntnms.instanceCount");
    const count = (holder[key] ?? 0) + 1;
    holder[key] = count;
    return `ntnms-${count}`;
}

/** Renders the control with plain DOM (no framework) so it is tiny, fast and has no style conflicts. */
export class MultiSelectView {
    private readonly uid: string;
    private readonly root: HTMLDivElement;
    private readonly viewText: HTMLDivElement;
    private readonly chipsList: HTMLUListElement;
    private readonly moreWrap: HTMLDivElement;
    private readonly moreButton: HTMLButtonElement;
    private readonly input: HTMLInputElement;
    private readonly caretButton: HTMLButtonElement;
    private readonly caretGlyph: HTMLSpanElement;
    private readonly summary: HTMLSpanElement;
    private readonly menu: HTMLDivElement;
    private readonly selectAllRow: HTMLDivElement;
    private readonly selectAllCheck: HTMLSpanElement;
    private readonly countText: HTMLDivElement;
    private readonly note: HTMLDivElement;
    private readonly list: HTMLUListElement;
    private readonly status: HTMLDivElement;
    private readonly createButton: HTMLButtonElement;
    private readonly live: HTMLDivElement;
    private readonly errorBox: HTMLDivElement;
    private readonly errorText: HTMLSpanElement;
    private readonly hint: HTMLDivElement;

    private state: ViewState | null = null;
    private selectedIds = new Set<string>();
    /** The chip of each record shown, with what it was built from (see renderChips). */
    private readonly chipElements = new Map<string, { chip: HTMLLIElement; key: string }>();
    /**
     * Selected rows the mouse has left since the selection last changed. The native list draws them lighter until it
     * is drawn again, which it does on every change of the selection. The mouse only adds to this set (and draws that
     * row itself); a change of the selection replaces it, so refreshRows can tell which rows to draw again.
     */
    private visitedRows = new Set<string>();
    private renderedOptions: Item[] | null = null;
    private optionRows = new Map<string, HTMLLIElement>();
    /** Null while the rows have not been drawn since they were built (the next refresh draws them all). */
    private drawnRows: DrawnRows | null = null;
    private active = false;
    private focused = false;
    private open = false;
    private expanded = false;
    /** Highlighted menu row: an index into state.options, -1 = "Select all", options.length = "+ New", null = none. */
    private current: number | null = null;
    /**
     * Id of the highlighted chip's record when navigating chips with the keyboard. An id, not a position: the highlight
     * stays on its record when the selection changes around it.
     */
    private chipCurrent: string | null = null;
    /** Quick create is open for "+ New": the field keeps its focused look while it is (see startCreate). */
    private creating = false;
    private searchTerm = "";
    private destroyed = false;
    private lastStatus = "";
    private measureFrame = 0;
    /**
     * Arrow keys pressed while the open list was waiting for its rows (see waitingForRows), however it was opened: they
     * move the highlight once the rows arrive, as they would have in the loaded list. So Down, Down ends on the first
     * record, as in a loaded list, and not on Select all or "+ New", the only stop while there are no rows.
     */
    private pendingKeys: PendingKeys[] = [];
    /** A key couldn't be kept (see queueKey): the later ones aren't either, until the keys kept are used or dropped. */
    private pendingFull = false;
    /** Side of the field the open list is on. Chosen once per opening so the list never jumps while in use. */
    private placeAbove = false;
    /** The field had a size when the list opened. If it didn't (not laid out), the out-of-view check is skipped. */
    private openedVisible = false;
    /** Scrolling containers around the field (the form body, sections): the field is only visible inside them. */
    private clippingAncestors: HTMLElement[] = [];
    /** The current highlight came from the keyboard, so it gets the black focus outline (mouse clicks don't). */
    private keyboardHighlight = false;
    /** requestAnimationFrame loop that keeps the open list attached to the field (see followField). */
    private followFrame = 0;
    private lastPlacementKey = "";
    /** The selection the read-only value was last drawn as links for (see renderViewLinks); null while it is plain text. */
    private viewLinksFor: Item[] | null = null;
    /**
     * The chips were already showing when the current press started (pointerdown). A tap on the idle names shows them
     * only on its way in (the browser's emulated mouseenter), then lands on a chip link, an x or the +N button the user
     * never saw. A mouse always sees them first.
     */
    private chipsShownAtPress = true;
    /** The chip link, x or +N button such a tap landed on: the tap only focuses the box, so its click is ignored. */
    private tapped: Element | null = null;
    /** Measures the chips again when the field changes size; null where ResizeObserver is missing. */
    private resizeObserver: ResizeObserver | null = null;
    /** Enter just opened the highlighted chip's record, whose new tab takes the window's focus (see the focusout handler). */
    private openedRecord = false;
    /** A press outside the field is on its way: the field keeps its focused look until the click is over (see holdLook). */
    private held = false;
    private holdTimer: ReturnType<typeof setTimeout> | undefined;
    /** The document listeners of holdLook, for the field's whole life. */
    private readonly pressListeners = new AbortController();
    /** The row the keys were on when a message closed the list (see render): the next key that opens it goes on from there. */
    private resumeAt: number | null = null;
    /** When a message last closed the list (see justClosed). */
    private messageClosedAt = -Infinity;
    /** The message that already showed as the list opened, if any: only another one closes the list (see render). */
    private seenError: string | null = null;
    /** Messages waiting to be said together, and whether more can still join them (see announce). */
    private announcing: string[] = [];
    private announceBatchOpen = false;
    private announceTimer: ReturnType<typeof setTimeout> | undefined;
    /** The next page asked for by keys waiting past the rows loaded (see applyPendingKeys), until it is asked. */
    private loadMoreTimer: ReturnType<typeof setTimeout> | undefined;

    private readonly onDocumentPointerDown = (event: Event): void => {
        const target = event.target as Node;
        if (this.open && !this.root.contains(target) && !this.menu.contains(target)) {
            this.closeMenu();
        }
    };

    constructor(
        private readonly container: HTMLDivElement,
        private readonly callbacks: ViewCallbacks,
        private readonly t: Strings,
    ) {
        ensureStyles(container.ownerDocument);
        const doc = container.ownerDocument;
        this.uid = newInstanceId(doc);
        const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] => {
            const node = doc.createElement(tag);
            if (className) node.className = className;
            return node;
        };

        this.root = el("div", "ntnms is-empty");

        // Idle presentation: bold comma separated values.
        const view = el("div", "ntnms-view");
        this.viewText = el("div", "ntnms-view-text");
        view.appendChild(this.viewText);

        // Selected values as chips.
        const chipsRow = el("div", "ntnms-chips-row");
        this.chipsList = el("ul", "ntnms-chips");
        this.chipsList.setAttribute("role", "list");
        // Takes the focus after a value is removed with its x (see removeWithX), never with Tab.
        this.chipsList.tabIndex = -1;
        this.moreWrap = el("div", "ntnms-more is-hidden");
        this.moreButton = el("button", "ntnms-more-button");
        this.moreButton.type = "button";
        this.moreButton.tabIndex = -1;
        this.moreWrap.appendChild(this.moreButton);
        chipsRow.append(this.chipsList, this.moreWrap);

        // Search box + chevron.
        const inner = el("div", "ntnms-inner");
        const inputWrap = el("div", "ntnms-input-wrap");
        this.input = el("input", "ntnms-input");
        this.input.type = "text";
        this.input.autocomplete = "off";
        this.input.spellcheck = false;
        this.input.setAttribute("role", "combobox");
        this.input.setAttribute("aria-autocomplete", "list");
        this.input.setAttribute("aria-expanded", "false");
        this.input.setAttribute("aria-controls", `${this.uid}-list`);
        inputWrap.appendChild(this.input);
        const caret = el("div", "ntnms-caret");
        this.caretButton = el("button", "ntnms-caret-button");
        this.caretButton.type = "button";
        this.caretButton.tabIndex = -1;
        this.caretButton.setAttribute("aria-label", t.showOptions);
        this.caretGlyph = el("span", "ntnms-glyph");
        this.caretGlyph.setAttribute("aria-hidden", "true");
        this.caretGlyph.textContent = GLYPH.chevronDown;
        this.caretButton.appendChild(this.caretGlyph);
        caret.appendChild(this.caretButton);
        inner.append(inputWrap, caret);

        // What a screen reader hears about the current selection (the input's own name stays the field label).
        this.summary = el("span", "ntnms-a11y");
        this.summary.id = `${this.uid}-summary`;

        // Drop-down list. The whole layer is the listbox, so "Select all", the records and "+ New" are all options
        // of one list (the keyboard highlight moves between them with aria-activedescendant).
        this.menu = el("div", "ntnms-menu");
        this.menu.id = `${this.uid}-list`;
        this.menu.setAttribute("role", "listbox");
        this.menu.setAttribute("aria-multiselectable", "true");
        this.selectAllRow = el("div", "ntnms-option ntnms-select-all");
        this.selectAllRow.id = `${this.uid}-all`;
        this.selectAllRow.setAttribute("role", "option");
        this.selectAllRow.setAttribute("aria-selected", "false");
        this.selectAllCheck = el("span", "ntnms-check");
        this.selectAllCheck.setAttribute("aria-hidden", "true");
        this.selectAllCheck.textContent = GLYPH.unchecked;
        const selectAllText = el("div", "ntnms-option-text");
        selectAllText.textContent = t.selectAll;
        this.countText = el("div", "ntnms-count");
        this.selectAllRow.append(this.selectAllCheck, selectAllText, this.countText);
        // Screen readers hear these through the live region instead (status changes such as "No entries found", and the
        // limit note when a pick is refused), so the elements themselves are hidden from the accessibility tree.
        this.note = el("div", "ntnms-note");
        this.note.style.display = "none";
        this.note.setAttribute("aria-hidden", "true");
        this.status = el("div", "ntnms-status");
        this.status.setAttribute("aria-hidden", "true");
        this.list = el("ul", "ntnms-list");
        this.list.setAttribute("role", "group");
        this.createButton = el("button", "ntnms-create");
        this.createButton.type = "button";
        this.createButton.tabIndex = -1;
        this.createButton.id = `${this.uid}-create`;
        this.createButton.setAttribute("role", "option");
        this.createButton.setAttribute("aria-selected", "false");
        this.createButton.style.display = "none";
        this.menu.append(this.selectAllRow, this.note, this.status, this.list, this.createButton);

        this.live = el("div", "ntnms-a11y");
        this.live.setAttribute("aria-live", "polite");
        this.live.setAttribute("aria-atomic", "true");

        this.root.append(view, chipsRow, inner, this.summary, this.live);
        // The list lives in a layer on <body>: form sections clip overflow, so it could not drop down otherwise.
        this.menu.setAttribute("data-ntnms-owner", this.uid);
        doc.body.appendChild(this.menu);

        this.errorBox = el("div", "ntnms-error");
        this.errorBox.id = `${this.uid}-error`;
        this.errorBox.hidden = true;
        this.errorBox.setAttribute("role", "alert");
        this.errorBox.innerHTML = ERROR_ICON;
        this.errorText = el("span");
        const dismiss = el("button", "ntnms-error-dismiss");
        dismiss.type = "button";
        dismiss.textContent = t.dismiss;
        dismiss.addEventListener("click", () => {
            // The button disappears with the message: the focus goes back to the field instead of to the page.
            if (doc.activeElement === dismiss && this.editable()) this.input.focus();
            this.callbacks.onDismissError();
        });
        this.errorBox.append(this.errorText, dismiss);

        this.hint = el("div", "ntnms-hint");
        this.hint.id = `${this.uid}-hint`;
        this.hint.hidden = true;

        container.append(this.root, this.errorBox, this.hint);
        this.wireEvents();
        // A narrower field (a resized window, a rotated phone) wraps chips under the first line: "+N" has to count them.
        const Observer = doc.defaultView?.ResizeObserver;
        if (Observer) {
            this.resizeObserver = new Observer(() => this.scheduleMeasure());
            this.resizeObserver.observe(this.root);
        }
    }

    // ---------------------------------------------------------------- rendering

    public render(state: ViewState): void {
        if (this.destroyed) {
            return;
        }
        const previous = this.state;
        this.state = state;
        if (!previous || previous.selected !== state.selected) {
            this.selectedIds = new Set(state.selected.map((i) => i.id));
            if (this.visitedRows.size) this.visitedRows = new Set();
        }

        if (state.disabled && (this.open || this.focused)) {
            this.closeMenu();
            this.focused = false;
        }
        if (!this.editable()) {
            this.closeMenu(); // e.g. the control is reloading after a record change
            this.resumeAt = null;
        }
        // A new error (a change that was refused, say): the open list lies over the message, and the next pick would take it
        // away unseen. The list closes, as in the Lookup design, and the text typed stays. The further failures of one batch
        // close it once, at the batch's end, and a message that comes while keys wait for the rows, after them.
        const batchGoesOn = !!previous?.error && state.pending.size > 1;
        if (!state.error) this.seenError = null;
        else if (this.open && state.error !== this.seenError && !batchGoesOn && this.pendingKeys.length === 0) {
            const at = this.current;
            coverPlace(this.menu);
            this.closeMenu(false);
            this.resumeAt = at;
            this.messageClosedAt = performance.now();
        }
        // The box already had focus while the control was loading (e.g. the record changed): show the focused look
        // now that it can be used.
        if (this.editable() && !this.focused && this.container.ownerDocument.activeElement === this.input) {
            this.focused = true;
        }

        const names = state.selected.map((i) => i.name).join(", ");
        const viewText = state.fatalError ? state.fatalError : names || (state.ready ? "---" : "");
        if (this.showsViewLinks(state)) {
            // The same text, as links: looked at again only when the selection may have changed, never on every render.
            if (this.viewLinksFor !== state.selected) this.renderViewLinks(state);
            // The links are tab stops, and the box and the chips that carry the field's label are hidden: name the field
            // they belong to.
            this.viewText.setAttribute("role", "group");
            this.viewText.setAttribute("aria-label", this.t.selectedValuesFor(state.label));
        } else {
            if (this.viewLinksFor) {
                this.viewLinksFor = null;
                this.viewText.scrollLeft = 0;
                this.viewText.removeAttribute("role");
                this.viewText.removeAttribute("aria-label");
            }
            this.viewText.textContent = viewText;
        }
        this.viewText.title = viewText;
        this.input.placeholder = state.placeholder;
        this.input.disabled = state.disabled || !!state.fatalError;
        // While loading, the box can't be used yet: keep it out of the tab order and don't accept typing.
        this.input.tabIndex = state.ready ? 0 : -1;
        this.input.readOnly = !state.ready;
        this.root.setAttribute("aria-busy", String(!state.ready && !state.fatalError));
        this.input.setAttribute("aria-label", state.label);
        this.summary.textContent = this.spokenSelection(state.selected);
        this.chipsList.setAttribute("aria-label", this.t.selectedValuesFor(state.label));
        this.menu.setAttribute("aria-label", state.label);

        if (!previous || previous.selected !== state.selected || previous.disabled !== state.disabled || previous.openRecords !== state.openRecords) {
            this.renderChips(state);
        } else if (previous.pending !== state.pending) {
            this.updateChipStates(state);
        }
        this.renderMenu(state, previous);

        const createText = state.createLabel ? `+ ${state.createLabel}` : "";
        setText(this.createButton, createText);
        // As on the rows, the tooltip has all of a text that a narrow list cuts short.
        this.createButton.title = createText;
        this.createButton.style.display = state.createLabel ? "" : "none";

        this.errorText.textContent = state.error ?? "";
        this.errorBox.hidden = !state.error;
        this.input.setAttribute("aria-invalid", String(!!state.error));
        this.input.setAttribute("aria-required", String(!!state.required));
        // Screen readers hear the hint as well: for a new record, it is the only sign that the picks wait for the save.
        const described = [`${this.uid}-summary`];
        if (state.error) described.push(`${this.uid}-error`);
        if (state.hint) described.push(`${this.uid}-hint`);
        this.input.setAttribute("aria-describedby", described.join(" "));
        this.hint.textContent = state.hint ?? "";
        this.hint.hidden = !state.hint;

        this.applyClasses();
        this.scheduleMeasure();
    }

    private spokenSelection(selected: Item[]): string {
        const names = selected.length <= MAX_SPOKEN_NAMES ? selected.map((i) => i.name) : [];
        return this.t.selectionSummary(selected.length, names);
    }

    private applyClasses(): void {
        const s = this.state;
        const cls = this.root.classList;
        cls.toggle("is-empty", !s || s.selected.length === 0);
        cls.toggle("is-disabled", !!s && (s.disabled || !!s.fatalError));
        cls.toggle("is-active", this.active && this.editable());
        cls.toggle("is-focused", this.focused || this.held);
        cls.toggle("is-open", this.open);
        this.menu.classList.toggle("is-open", this.open);
        cls.toggle("is-expanded", this.expanded);
        this.input.setAttribute("aria-expanded", String(this.open));
        this.caretGlyph.textContent = this.open ? GLYPH.chevronUp : GLYPH.chevronDown;
    }

    private renderChips(state: ViewState): void {
        // A record can have hundreds of links; only build what can be seen unless the user expanded the field, or the
        // keyboard highlight is on a chip past the first ones.
        const currentIndex = this.chipCurrent === null ? -1 : state.selected.findIndex((i) => i.id === this.chipCurrent);
        const shown = this.expanded || currentIndex >= MAX_COLLAPSED_CHIPS ? state.selected : state.selected.slice(0, MAX_COLLAPSED_CHIPS);
        // The keyboard highlight stays on its record; once that record is no longer selected, the chip navigation ends.
        if (this.chipCurrent !== null && !state.selected.some((i) => i.id === this.chipCurrent)) this.chipCurrent = null;
        // A chip is kept while its record stays shown with the same name and link, so that a change touches only the
        // chips it adds or removes: an expanded field can show thousands.
        const wanted = new Set<string>();
        const chips = shown.map((item) => {
            const url = state.openRecords ? this.callbacks.recordUrl(item) : null;
            const key = JSON.stringify([item.name, url, state.disabled, !!state.openInDialog]);
            let kept = this.chipElements.get(item.id);
            if (!kept || kept.key !== key) {
                kept?.chip.remove();
                kept = { chip: this.buildChip(item, url, state.disabled), key };
                this.chipElements.set(item.id, kept);
            }
            wanted.add(item.id);
            kept.chip.classList.toggle("is-saving", state.pending.has(item.id));
            kept.chip.classList.toggle("is-current", item.id === this.chipCurrent);
            return kept.chip;
        });
        for (const [id, kept] of this.chipElements) {
            if (wanted.has(id)) continue;
            kept.chip.remove();
            this.chipElements.delete(id);
        }
        // In the order shown, moving only the chips that are out of place.
        chips.forEach((chip, index) => {
            const there = this.chipsList.children[index];
            if (there !== chip) this.chipsList.insertBefore(chip, there ?? null);
        });
    }

    /** The chip of `item`: its name (a link to `url`, when given) and, unless `disabled`, its x. */
    private buildChip(item: Item, url: string | null, disabled: boolean): HTMLLIElement {
        const doc = this.container.ownerDocument;
        const chip = doc.createElement("li");
        chip.className = "ntnms-chip";
        chip.dataset.id = item.id;
        chip.title = item.name;
        chip.setAttribute("aria-label", item.name);
        if (url) {
            // Only the name is the link: the rest of the chip still just focuses the box. The keyboard opens it with
            // Enter on the highlighted chip (see onChipKey), so the link itself stays out of the tab order.
            const link = this.recordLink(url, item.name, "ntnms-chip-text ntnms-chip-link");
            link.tabIndex = -1;
            chip.appendChild(link);
        } else {
            const text = doc.createElement("span");
            text.className = "ntnms-chip-text";
            text.textContent = item.name;
            chip.appendChild(text);
        }
        if (!disabled) {
            const remove = doc.createElement("button");
            remove.type = "button";
            remove.className = "ntnms-chip-remove";
            remove.tabIndex = -1;
            remove.setAttribute("aria-label", this.t.remove(item.name));
            remove.title = this.t.remove(item.name);
            const glyph = doc.createElement("span");
            glyph.className = "ntnms-glyph";
            glyph.setAttribute("aria-hidden", "true");
            glyph.textContent = GLYPH.remove;
            remove.appendChild(glyph);
            remove.addEventListener("mousedown", (e) => e.preventDefault());
            remove.addEventListener("click", (e) => {
                e.stopPropagation();
                if (remove === this.tapped) {
                    // The end of a tap that focused the box (see mousedown): the x wasn't showing when it started.
                    this.tapped = null;
                    return;
                }
                this.removeWithX(item);
            });
            chip.appendChild(remove);
        }
        return chip;
    }

    /** Read-only with "Open selected records" and something selected: the value shows the names as links. */
    private showsViewLinks(state: ViewState): boolean {
        return state.disabled && state.openRecords && !state.fatalError && state.selected.length > 0;
    }

    /**
     * The read-only value as links, separated by ", " like the plain text, so it looks the same. Like the chips, only
     * the first MAX_COLLAPSED_CHIPS names become links; the others follow as plain text (past the ellipsis anyway).
     * Editable, the value stays plain text: hovering or focusing the field shows the chips, whose names are links.
     */
    private renderViewLinks(state: ViewState): void {
        const next = this.viewText.cloneNode(false) as HTMLElement;
        const linked = Math.min(state.selected.length, MAX_COLLAPSED_CHIPS);
        for (let index = 0; index < linked; index++) {
            const item = state.selected[index];
            if (index > 0) next.append(", ");
            const url = this.callbacks.recordUrl(item);
            if (url) {
                const link = this.recordLink(url, item.name, "ntnms-view-link");
                link.dataset.id = item.id;
                next.appendChild(link);
            } else {
                next.append(item.name);
            }
        }
        if (state.selected.length > linked) {
            const rest = state.selected.slice(linked).map((i) => i.name);
            next.append(`, ${rest.join(", ")}`);
        }
        this.viewLinksFor = state.selected;
        // The values were read again and are the same: the links stay, with the keyboard on one of them.
        if (next.isEqualNode(this.viewText)) return;
        const active = this.container.ownerDocument.activeElement as HTMLElement | null;
        const focused = active && this.viewText.contains(active) ? active.dataset.id : undefined;
        const scrolled = this.viewText.scrollLeft;
        this.viewText.replaceChildren(...Array.from(next.childNodes));
        this.viewText.scrollLeft = 0; // a link that had the focus may have scrolled the line (see wireEvents)
        if (focused === undefined) return;
        // The keyboard goes to the same record's new link, or to the first one, without scrolling the form.
        const links = Array.from(this.viewText.querySelectorAll<HTMLElement>(".ntnms-view-link"));
        const same = links.find((link) => link.dataset.id === focused);
        (same ?? links[0])?.focus({ preventScroll: true });
        if (same) this.viewText.scrollLeft = scrolled;
    }

    /** A link that opens a record in a new tab ("Open selected records"). */
    private recordLink(url: string, name: string, className: string): HTMLAnchorElement {
        const link = this.container.ownerDocument.createElement("a");
        link.className = className;
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = name;
        // Screen readers hear what the link does (which includes the name it shows) once, not the name and then the tooltip.
        link.title = this.state?.openInDialog ? this.t.openRecordDialogTitle(name) : this.t.openRecordTitle(name);
        link.setAttribute("aria-label", link.title);
        return link;
    }

    /**
     * The list's height with room to spare: four rows under Select all, five without it (the list takes its place). With
     * columns under each option, four two-line rows either way.
     */
    private listMaxHeight(): number {
        if (this.menu.classList.contains("is-with-details")) return DETAILS_LIST_MAX_HEIGHT;
        return this.menu.classList.contains("is-without-select-all") ? LIST_MAX_HEIGHT + ROW_HEIGHT : LIST_MAX_HEIGHT;
    }

    /** Only the "saving" look changed (a write finished): update the existing chips instead of rebuilding them. */
    private updateChipStates(state: ViewState): void {
        for (const chip of Array.from(this.chipsList.children) as HTMLElement[]) {
            chip.classList.toggle("is-saving", state.pending.has(chip.dataset.id ?? ""));
        }
    }

    private renderMenu(state: ViewState, previous: ViewState | null): void {
        // Header row.
        const allSelected = state.options.length > 0 && state.options.every((o) => this.isSelected(o.id));
        const selectAllShown = state.canSelectAll && state.options.length > 0;
        this.selectAllRow.style.display = selectAllShown ? "" : "none";
        // Without Select all, the list takes its place: five rows, and the menu keeps its height.
        this.menu.classList.toggle("is-without-select-all", !selectAllShown);
        this.menu.classList.toggle("is-with-details", !!state.withDetails);
        this.selectAllRow.setAttribute("aria-selected", String(allSelected));
        setText(this.selectAllCheck, allSelected ? GLYPH.checked : GLYPH.unchecked);
        setText(this.countText, this.t.itemCount(state.options.length));
        // The highlight was on Select all, which no longer shows (the limit was reached, a filter changed): it goes, rather
        // than stay on a row nobody sees, where Enter would do nothing. The keys bring it back.
        if (this.current === -1 && !selectAllShown) this.current = null;
        this.selectAllRow.classList.toggle("is-current", this.keyboardHighlight && this.current === -1);

        this.note.textContent = state.note ?? "";
        this.note.style.display = state.note ? "" : "none";

        // Status line (loading / empty / error).
        let status = "";
        if (state.optionsStatus === "loading" && state.options.length === 0) status = this.t.loading;
        else if (state.optionsStatus === "error") status = state.optionsError || this.t.loadFailed;
        else if (state.optionsStatus === "ready" && state.options.length === 0) status = this.t.noEntries;
        this.status.textContent = status;
        this.status.style.display = status ? "" : "none";
        // A next page that failed shows at the end of the list, hidden from screen readers (see rebuildRows): it is said
        // as the status line's messages are, without showing it a second time at the top.
        const spoken = status || (!state.loadingMore && state.loadMoreError) || "";
        // Said only while the list is open: what came while it was closed, openMenu says.
        if (this.open && spoken !== this.lastStatus) {
            this.lastStatus = spoken;
            if (spoken && spoken !== this.t.loading) this.announce(spoken);
        }

        // Rows: rebuild when the list changed, otherwise only refresh the selection state.
        if (state.options !== this.renderedOptions || state.loadingMore !== previous?.loadingMore || state.loadMoreError !== previous?.loadMoreError) {
            this.rebuildRows(state);
        } else {
            this.refreshRows(state);
        }
        if (this.pendingKeys.length > 0 && this.open && !this.waitingForRows() && !state.loadingMore) {
            this.applyPendingKeys();
        }
        // "+ New" went away without the rows changing.
        if (!state.createLabel && this.current !== null && this.current >= state.options.length) {
            this.current = null;
            this.updateActiveDescendant();
        }
        this.createButton.classList.toggle("is-current", this.keyboardHighlight && !!state.createLabel && this.current === state.options.length);
    }

    private rebuildRows(state: ViewState): void {
        const doc = this.container.ownerDocument;
        const previous = this.renderedOptions;
        // "Load more" only appends rows: keep the existing ones and the scroll position.
        const appended = previous !== null && previous.length > 0 && state.options.length >= previous.length && previous.every((o, i) => state.options[i] === o);
        // The highlight is on "+ New" (always the stop after the last row).
        const onCreate = previous !== null && this.current === previous.length;
        const scrollTop = this.list.scrollTop;
        this.renderedOptions = state.options;
        this.list.querySelectorAll("li.ntnms-status").forEach((row) => row.remove());
        if (!appended) {
            this.optionRows.clear();
            this.list.textContent = "";
        }
        const fragment = doc.createDocumentFragment();
        const start = appended ? previous!.length : 0;
        for (let index = start; index < state.options.length; index++) {
            const item = state.options[index];
            const row = doc.createElement("li");
            row.className = "ntnms-option";
            row.id = `${this.uid}-opt-${index}`;
            row.setAttribute("role", "option");
            row.title = item.name;
            const check = doc.createElement("span");
            check.className = "ntnms-check";
            check.setAttribute("aria-hidden", "true");
            const text = doc.createElement("div");
            text.className = "ntnms-option-text";
            text.textContent = item.name;
            row.append(check, text);
            if (state.withDetails && item.details) {
                // The chosen columns, on a second line under the name, as a lookup shows them.
                const details = doc.createElement("div");
                details.className = "ntnms-option-details";
                details.textContent = item.details;
                row.classList.add("has-details");
                row.append(details);
                // The tooltip (the name) goes on the two lines: on the row, where it would differ from the option's name
                // (the name and the columns), screen readers would read it out as a description, the name a second time.
                row.removeAttribute("title");
                check.title = item.name;
                text.title = item.name;
                details.title = item.name;
            }
            row.dataset.index = String(index);
            this.optionRows.set(item.id, row);
            fragment.appendChild(row);
        }
        if (state.loadingMore || state.loadMoreError) {
            const more = doc.createElement("li");
            more.className = "ntnms-status";
            more.setAttribute("role", "presentation");
            more.setAttribute("aria-hidden", "true");
            more.textContent = state.loadingMore ? this.t.loading : (state.loadMoreError ?? "");
            fragment.appendChild(more);
        }
        this.list.appendChild(fragment);
        if (onCreate) {
            // "+ New" is always last. Gone (the user may no longer create records): the highlight goes too, rather than
            // land on a record that Enter would then pick.
            this.current = state.createLabel ? state.options.length : null;
        } else if (this.current !== null && this.current >= state.options.length) {
            this.current = state.options.length ? state.options.length - 1 : null;
        }
        this.drawnRows = null; // the new rows have no look yet
        this.refreshRows(state);
        this.list.scrollTop = appended ? scrollTop : 0;
    }

    private refreshRows(state: ViewState): void {
        // Nobody sees the rows while the list is closed, yet a Select all re-renders once for every record it saves:
        // with thousands of rows loaded, leave them as they are. openMenu brings them up to date.
        if (!this.open) return;
        const drawn = this.drawnRows;
        const current = this.keyboardHighlight ? this.current : null;
        if (!drawn || drawn.maxReached !== state.maxReached) {
            // New rows, or the limit was reached or lifted (which changes every unselected row): draw them all.
            state.options.forEach((item, index) => {
                const row = this.optionRows.get(item.id);
                if (row) this.drawRow(state, row, item.id, index);
            });
        } else {
            // Otherwise only the rows that were picked or removed, started or finished saving, lost their lighter
            // grey, or gained or lost the highlight. Redrawing every loaded row for each finished write and each arrow
            // key takes tens of milliseconds a time once thousands of rows are loaded.
            const changed = new Set<string>();
            addDifference(changed, drawn.selected, this.selectedIds);
            addDifference(changed, drawn.pending, state.pending);
            addDifference(changed, drawn.held, state.held ?? NONE);
            addDifference(changed, drawn.visited, this.visitedRows);
            if (drawn.current !== current) {
                for (const index of [drawn.current, current]) {
                    const item = index === null ? undefined : state.options[index];
                    if (item) changed.add(item.id);
                }
            }
            for (const id of changed) {
                const row = this.optionRows.get(id);
                if (row) this.drawRow(state, row, id, Number(row.dataset.index));
            }
        }
        this.drawnRows = { selected: this.selectedIds, pending: state.pending, held: state.held ?? NONE, visited: this.visitedRows, maxReached: state.maxReached, current };
        this.updateActiveDescendant();
    }

    /**
     * Gives one row the look of its record: selected (lighter once the mouse has left it), saving, highlighted by the
     * keyboard or blocked by the limit.
     */
    private drawRow(state: ViewState, row: HTMLLIElement, id: string, index: number): void {
        const selected = this.isSelected(id);
        // A record being removed (saving, not selected) keeps its place toward the limit, so picking it again is allowed.
        const blocked = state.maxReached && !selected && !holdsPlace(state, id);
        row.classList.toggle("is-selected", selected);
        row.classList.toggle("is-visited", selected && this.visitedRows.has(id));
        row.classList.toggle("is-saving", state.pending.has(id));
        row.classList.toggle("is-current", this.keyboardHighlight && this.current === index);
        row.classList.toggle("is-disabled", blocked);
        row.setAttribute("aria-selected", String(selected));
        row.setAttribute("aria-disabled", String(blocked));
        const check = row.firstChild as HTMLSpanElement;
        const glyph = selected ? GLYPH.checked : GLYPH.unchecked;
        if (check.textContent !== glyph) check.textContent = glyph;
    }

    private isSelected(id: string): boolean {
        return this.selectedIds.has(id);
    }

    /** Shows "+N" when chips overflow the first line (like the native control) and keeps the menu placed. */
    private scheduleMeasure(): void {
        if (this.measureFrame) return;
        const win = this.container.ownerDocument.defaultView;
        if (!win) return;
        this.measureFrame = win.requestAnimationFrame(() => {
            this.measureFrame = 0;
            if (this.destroyed) return;
            this.measureOverflow();
            if (this.open) this.positionMenu();
        });
    }

    private measureOverflow(): void {
        const width = this.moreButton.offsetWidth;
        this.countOverflow();
        // The chips were measured next to the button's previous text ("less", another count), whose width decides how
        // many fit on the first line: measure once more next to the new one.
        if (this.moreButton.offsetWidth !== width) this.countOverflow();
    }

    private countOverflow(): void {
        const chips = Array.from(this.chipsList.children) as HTMLElement[];
        const total = this.state?.selected.length ?? 0;
        if (chips.length === 0) {
            this.moreWrap.classList.add("is-hidden");
            this.expanded = false;
            this.chipsList.scrollTop = 0;
            this.applyClasses();
            return;
        }
        const firstTop = chips[0].offsetTop;
        if (this.expanded) {
            // Like the native control, "less" is only offered when collapsing would hide something: the field is also
            // expanded for keyboard navigation of the chips, often with values that fit on one line.
            const wraps = total > chips.length || chips.some((c) => c.offsetTop > firstTop + 2);
            setText(this.moreButton, this.t.less);
            this.moreButton.setAttribute("aria-label", this.t.showFewer);
            this.moreWrap.classList.toggle("is-hidden", !wraps);
            return;
        }
        const hidden = chips.filter((c) => c.offsetTop > firstTop + 2).length + (total - chips.length);
        setText(this.moreButton, `+${hidden}`);
        this.moreButton.setAttribute("aria-label", this.t.showAll(hidden, total));
        this.moreWrap.classList.toggle("is-hidden", hidden === 0);
    }

    /** The part of the window the user can actually see (smaller than the window when a phone keyboard is up). */
    private visibleArea(): { top: number; bottom: number } {
        const win = this.container.ownerDocument.defaultView!;
        const vv = win.visualViewport;
        return vv ? { top: vv.offsetTop, bottom: vv.offsetTop + vv.height } : { top: 0, bottom: win.innerHeight };
    }

    /** The part of the screen where the field can be seen: the window, cut down by any scrolling container around it. */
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
     * Places the list under the field (or above it), on the side chosen when it opened, and shrinks the scrolling
     * part when the window is too short to show all four rows (200% zoom, landscape phones). With `closeIfOutOfView`
     * the list closes once the field has scrolled out of sight (including under the form's header or command bar,
     * which sit outside the form's scrolling area) or has disappeared.
     */
    private positionMenu(closeIfOutOfView = false): void {
        const win = this.container.ownerDocument.defaultView;
        if (!win || !this.open) return;
        const rect = this.root.getBoundingClientRect();
        const area = this.visibleArea();
        if (closeIfOutOfView && this.openedVisible) {
            const clip = this.clipArea();
            const gone = rect.width === 0 && rect.height === 0;
            if (gone || rect.bottom <= clip.top + 1 || rect.top >= clip.bottom - 1) {
                this.closeMenu(false);
                return;
            }
        }
        const style = this.menu.style;
        style.left = `${Math.round(rect.left)}px`;
        style.width = `${Math.round(rect.width)}px`;

        const room = (this.placeAbove ? rect.top - area.top : area.bottom - rect.bottom) - 8;
        const fixedPart = this.menu.offsetHeight - this.list.offsetHeight;
        if (room > 0 && this.menu.offsetHeight > 0) {
            // At least one whole row, even in a window too short for the list.
            const minimum = this.menu.classList.contains("is-with-details") ? DETAILS_ROW_HEIGHT : ROW_HEIGHT;
            this.list.style.maxHeight = `${Math.max(minimum, Math.min(this.listMaxHeight(), Math.floor(room - fixedPart)))}px`;
        }
        if (this.placeAbove) {
            style.top = "";
            // position:fixed is measured against the layout viewport, which is what clientHeight reports.
            style.bottom = `${Math.round(this.container.ownerDocument.documentElement.clientHeight - rect.top - 1)}px`;
        } else {
            style.bottom = "";
            // Overlap the field's bottom border so the two borders read as one line, like the native control.
            style.top = `${Math.round(rect.bottom - 1)}px`;
        }
    }

    /**
     * While the list is open, checks once per frame whether the field moved or resized (a subgrid above it
     * refreshed, the form scrolled, a notification appeared, the window or phone keyboard changed size) and
     * moves the list with it. Only one list is open at a time, so this costs one rectangle read per frame.
     */
    private followField(): void {
        const win = this.container.ownerDocument.defaultView;
        if (!win?.requestAnimationFrame) return;
        const tick = (): void => {
            this.followFrame = 0;
            if (!this.open || this.destroyed) return;
            const r = this.root.getBoundingClientRect();
            const area = this.clipArea();
            const key = `${r.top}|${r.left}|${r.width}|${r.height}|${area.top}|${area.bottom}`;
            if (key !== this.lastPlacementKey) {
                this.lastPlacementKey = key;
                this.positionMenu(true);
            }
            if (this.open) this.followFrame = win.requestAnimationFrame(tick);
        };
        this.followFrame = win.requestAnimationFrame(tick);
    }

    // ---------------------------------------------------------------- interaction

    private wireEvents(): void {
        this.root.addEventListener("mouseenter", () => {
            this.active = true;
            this.applyClasses();
            this.scheduleMeasure();
        });
        this.root.addEventListener("mouseleave", () => {
            this.active = false;
            this.applyClasses();
        });
        // Every press starts with pointerdown. For a tap, that is before the emulated mouseenter switches to the chips.
        this.root.addEventListener("pointerdown", () => {
            const cls = this.root.classList;
            this.chipsShownAtPress = cls.contains("is-active") || cls.contains("is-focused");
            this.tapped = null;
        });
        // Same as the native control: clicking into the box only focuses it. The list opens from the chevron, the Down
        // arrow key, Enter or typing (or on click, when the "Open list on click" setting is on).
        this.root.addEventListener("mousedown", (e) => {
            if (!this.editable()) return;
            const target = e.target as HTMLElement;
            if (target === this.input) {
                // Let the browser place the text cursor.
                if (this.state?.openOnClick && !this.open) this.openMenu();
                return;
            }
            const button = target.closest(".ntnms-chip-remove, .ntnms-more-button");
            if (button && this.chipsShownAtPress) {
                e.preventDefault(); // the focus moves on the click (see removeWithX), or stays where it is (+N)
                return;
            }
            const link = target.closest(".ntnms-chip-link");
            if (link && this.chipsShownAtPress) {
                // "Open selected records": the click follows the link (Ctrl+click and middle-click as well). The focus
                // stays where it is, nothing is selected or dragged, and the list is neither opened nor closed.
                e.preventDefault();
                return;
            }
            // A tap on the idle names, which only became chips on its way in: it focuses the box, whatever it landed on.
            this.tapped = button ?? link;
            e.preventDefault();
            this.focusInput();
            if (target.closest(".ntnms-caret-button")) {
                if (this.open) this.closeMenu();
                else this.openMenu();
            } else if (this.state?.openOnClick && !this.open && !onScrollBar(this.chipsList, e)) {
                this.openMenu();
            }
        });
        // "Open selected records" where a link can't simply be followed (see ViewState.interceptLinks): the controller
        // opens the record instead. Everywhere else the browser follows the link.
        this.root.addEventListener("click", (e) => {
            const s = this.state;
            const link = (e.target as HTMLElement).closest(".ntnms-chip-link, .ntnms-view-link");
            if (!link) return;
            if (link === this.tapped) {
                // The end of a tap that focused the box (see mousedown): the link wasn't showing when it started.
                this.tapped = null;
                e.preventDefault();
                return;
            }
            if (!s?.interceptLinks && !(s?.openInDialog && plainClick(e))) return;
            e.preventDefault();
            const id = (link.closest("[data-id]") as HTMLElement | null)?.dataset.id;
            const item = s.selected.find((i) => i.id === id);
            if (item) this.callbacks.onOpenRecord(item);
        });
        this.input.addEventListener("focus", () => {
            this.openedRecord = false;
            if (!this.editable()) return;
            this.focused = true;
            this.applyClasses();
            this.scheduleMeasure();
        });
        // The chips have the focus after a value is removed with its x or +N (see removeWithX): the box looks focused.
        this.chipsList.addEventListener("focus", () => {
            this.openedRecord = false;
            if (!this.editable()) return;
            this.focused = true;
            this.applyClasses();
            this.scheduleMeasure();
        });
        // Their highlight belongs to that focus: when it moves on (into the search box, say), it ends.
        this.chipsList.addEventListener("blur", (e) => {
            if (this.chipCurrent === null) return;
            // The window lost the focus (to the new tab of a record Enter opened, say): the focusout handler decides.
            if (!e.relatedTarget && !this.container.ownerDocument.hasFocus()) return;
            this.chipCurrent = null;
            this.clearChipHighlight();
        });
        this.chipsList.addEventListener("keydown", (e) => this.onChipsListKey(e));
        this.root.addEventListener("focusout", (e) => {
            // Quick create of "+ New" has the focus: the field stays as it is until it closes (see startCreate).
            if (this.creating) return;
            const next = e.relatedTarget as Node | null;
            if (next && (this.root.contains(next) || this.menu.contains(next))) return;
            if (!next && this.openedRecord && this.chipCurrent !== null && !this.container.ownerDocument.hasFocus()) {
                // The record Enter opened took the window's focus with its new tab. The box keeps the focus for when the
                // user comes back (as a link would), so they carry on from the same chip.
                this.closeMenu();
                return;
            }
            // The window lost the focus, not the field: it has it again when the user comes back, perhaps with a press on
            // something below the field. The field keeps its size meanwhile, or that press would land on something else.
            const doc = this.container.ownerDocument;
            const away = !next && !doc.hasFocus() && this.root.contains(doc.activeElement);
            this.focused = away;
            this.chipCurrent = null;
            this.closeMenu();
            this.resumeAt = null;
            // Text left from a list that closed by itself (the field scrolled away) shouldn't linger either.
            if (this.input.value) this.clearSearch();
            if (this.held || away) this.clearChipHighlight();
            else this.fold();
        });
        this.holdLook();
        // A read-only link past the ellipsis scrolls the line to show itself when it gets the focus: once the focus has
        // left the links, the line starts at the first name again.
        this.viewText.addEventListener("focusout", (e) => {
            if (!this.viewText.contains(e.relatedTarget as Node | null)) this.viewText.scrollLeft = 0;
        });
        this.input.addEventListener("input", () => {
            if (!this.editable()) return;
            if (this.chipCurrent !== null) {
                // Text that came without a key of its own (a paste, an IME, a phone keyboard) also returns to search.
                this.chipCurrent = null;
                this.clearChipHighlight();
            }
            this.searchTerm = this.input.value;
            this.current = null;
            this.resumeAt = null;
            this.clearPendingKeys();
            if (!this.open) this.openMenu();
            this.callbacks.onSearch(this.searchTerm);
        });
        this.input.addEventListener("keydown", (e) => this.onKeyDown(e));
        this.moreButton.addEventListener("click", (e) => {
            e.stopPropagation();
            if (this.moreButton === this.tapped) {
                // The end of a tap that focused the box (see mousedown): the button wasn't showing when it started.
                this.tapped = null;
                return;
            }
            this.expanded = !this.expanded;
            // Collapsed, the list still keeps its scroll position (it only hides what overflows): back to the first line.
            if (!this.expanded) this.chipsList.scrollTop = 0;
            // As in the native control, +N and less put the focus on the values, the first one highlighted (an open list
            // closes): the field stays open until the focus leaves it, not only while the mouse is over it.
            const s = this.state;
            const focusValues = !!s && s.selected.length > 0 && this.editable();
            const highlight = focusValues && this.chipCurrent === null ? s.selected[0] : null;
            if (focusValues) this.closeMenu();
            if (highlight) this.chipCurrent = highlight.id;
            this.applyClasses();
            if (s) this.renderChips(s);
            this.scheduleMeasure();
            if (focusValues && this.container.ownerDocument.activeElement !== this.chipsList) this.chipsList.focus();
            if (highlight) this.announce(highlight.name);
            // A highlight kept from before (on a lower line, say) comes into view with the rest.
            else if (s && this.expanded && this.chipCurrent !== null) this.scrollChipIntoView(s.selected.findIndex((i) => i.id === this.chipCurrent));
        });
        this.menu.addEventListener("mousedown", (e) => e.preventDefault());
        this.selectAllRow.addEventListener("click", () => {
            // The mouse takes over: keys still waiting for rows no longer apply.
            this.clearPendingKeys();
            this.toggleAll();
        });
        this.createButton.addEventListener("click", () => {
            if (!this.editable()) return;
            this.startCreate();
        });
        this.list.addEventListener("click", (e) => {
            const row = (e.target as HTMLElement).closest("li.ntnms-option") as HTMLLIElement | null;
            if (!row || !this.state) return;
            const index = Number(row.dataset.index);
            const item = this.state.options[index];
            if (!item) return;
            this.current = index;
            this.keyboardHighlight = false;
            // The mouse takes over: keys still waiting for the next page no longer apply (they would move from this row).
            this.clearPendingKeys();
            this.toggle(item, !this.isSelected(item.id));
        });
        // A selected row the mouse leaves stays lighter, like in the native list (see visitedRows). One listener for
        // the whole list, which can hold thousands of rows; moving between the parts of a row doesn't count.
        this.list.addEventListener("mouseout", (e) => {
            const row = (e.target as HTMLElement).closest("li.ntnms-option") as HTMLLIElement | null;
            if (!row || row.contains(e.relatedTarget as Node | null)) return;
            const item = this.state?.options[Number(row.dataset.index)];
            if (!item || !this.isSelected(item.id) || this.visitedRows.has(item.id)) return;
            this.visitedRows.add(item.id);
            row.classList.add("is-visited");
        });
        this.list.addEventListener("scroll", () => {
            const s = this.state;
            if (!s || !s.hasMore || s.loadingMore) return;
            if (this.list.scrollTop + this.list.clientHeight >= this.list.scrollHeight - 70) {
                this.callbacks.onLoadMore();
            }
        });
    }

    /** The focus has left the field: the values go back to one line, and the search row goes. */
    private fold(): void {
        const wasExpanded = this.expanded;
        this.expanded = false;
        // Collapsed too, the chip navigation may have scrolled the list to a lower line: back to the first one.
        this.chipsList.scrollTop = 0;
        this.applyClasses();
        if (this.state && wasExpanded) this.renderChips(this.state);
        else if (this.state) this.clearChipHighlight();
    }

    /**
     * A press outside the field moves the focus at once. If the field folded then, everything below it would move up under
     * the pointer, and the click land elsewhere. So it folds once the click is over, as the Lookup design hides its search
     * row (see LookupDesignView.holdSearchRow), but before the click reaches what was pressed where a list may open there,
     * which then finds its place (see mayOpenList).
     */
    private holdLook(): void {
        const doc = this.container.ownerDocument;
        const options = { capture: true, signal: this.pressListeners.signal };
        let pointer: number | undefined;
        const end = (): void => {
            if (!this.held) return;
            this.held = false;
            if (!this.focused) this.fold();
        };
        // Only the press that holds the field ends it: not a touch elsewhere lifted or cancelled meanwhile.
        const seen = (then: (event: PointerEvent) => void) => (event: PointerEvent): void => {
            if (event.pointerId !== pointer) return;
            pointer = undefined;
            then(event);
        };
        doc.addEventListener(
            "pointerdown",
            (event) => {
                const target = event.target as Node;
                if (!(this.focused || this.held) || this.creating || this.root.contains(target) || this.menu.contains(target)) return;
                clearTimeout(this.holdTimer);
                this.held = true;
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
            if (!this.held || mayOpenList(event.target as Element)) end();
            else this.holdTimer = setTimeout(end);
        };
        doc.addEventListener("pointerup", released, options);
        doc.addEventListener("pointercancel", seen(end), options);
        doc.addEventListener("click", clicked, options);
        doc.addEventListener(
            "pointermove",
            (event) => {
                if (event.pointerId === pointer && !event.buttons) end();
            },
            options,
        );
        const signal = this.pressListeners.signal;
        doc.defaultView?.addEventListener("blur", end, { signal });
        // Back in the window (see the focusout handler): the field folds now if something else has the focus by then.
        doc.defaultView?.addEventListener(
            "focus",
            () => {
                if (!this.focused || this.creating || this.root.contains(doc.activeElement)) return;
                this.focused = false;
                this.fold();
            },
            { signal },
        );
    }

    private onKeyDown(e: KeyboardEvent): void {
        if (isComposing(e)) return;
        const s = this.state;
        if (!s || !this.editable()) return;
        this.keyboardHighlight = true;
        this.openedRecord = false;
        // No keyboard stop at all: no rows, no "+ New" (see highlightStops). Page keys then stay with the search box.
        const empty = this.highlightStops(s)[1] < 0;

        // Keys pressed before quick create of "+ New" has taken the focus are not for the list (see startCreate).
        if (this.creating) return;

        if (this.chipCurrent !== null) {
            this.onChipKey(e);
            return;
        }

        switch (e.key) {
            case "ArrowDown": {
                e.preventDefault();
                if (!this.open) {
                    // Held down as a message closed the list: it stays closed, for the message to show, until a new press.
                    if (e.repeat && this.resumeAt !== null) return;
                    // Down and Alt+Down open the list with the first row already highlighted, like the native control.
                    this.openMenu();
                    this.navigate("next");
                    return;
                }
                this.navigate("next");
                return;
            }
            case "ArrowUp": {
                e.preventDefault();
                if (this.open && e.altKey) {
                    this.closeMenu();
                    return;
                }
                if (this.open) this.navigate("previous");
                return;
            }
            case "PageDown":
            case "PageUp": {
                if (!this.open || (empty && !this.waitingForRows())) return;
                e.preventDefault();
                this.navigate(e.key === "PageDown" ? "pageDown" : "pageUp");
                return;
            }
            case "Home":
            case "End": {
                if (!this.open || (empty && !this.waitingForRows()) || !e.ctrlKey) return;
                e.preventDefault();
                this.navigate(e.key === "Home" ? "first" : "last");
                return;
            }
            case "Enter": {
                if (!this.open) {
                    e.preventDefault();
                    this.openMenu();
                    return;
                }
                e.preventDefault();
                // Nothing to pick yet: the row the keys lead to isn't known until the rows arrive.
                if (this.waitingForRows() || this.pendingKeys.length > 0) return;
                this.activateCurrent();
                return;
            }
            case " ": {
                if (this.resumeAt !== null && this.input.value === "") {
                    // Meant for the row the keys were on when a message closed the list: as Enter, it opens the list there.
                    e.preventDefault();
                    this.openMenu();
                    return;
                }
                if (this.open && this.input.value === "" && this.pendingKeys.length > 0) {
                    e.preventDefault();
                    return;
                }
                if (this.open && this.current !== null && this.input.value === "") {
                    e.preventDefault();
                    this.activateCurrent();
                }
                return;
            }
            case "Escape": {
                if (this.open) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.closeMenu();
                } else if (this.input.value) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.clearSearch();
                } else if (this.resumeAt !== null || justClosed(this.messageClosedAt)) {
                    // Meant for the list a message has just closed: it doesn't go on to a dialog around the form.
                    e.preventDefault();
                    e.stopPropagation();
                    this.resumeAt = null;
                    this.messageClosedAt = -Infinity;
                }
                return;
            }
            case "Backspace": {
                // With the list open, Backspace leaves the values alone, as in the native control.
                if (this.input.value === "" && s.selected.length > 0 && !this.open) {
                    e.preventDefault();
                    // Backspace held down to clear the search text stops there: only a new press goes on to the chips. Nor
                    // does one as a message closes the list, which a moment before would have left the values alone.
                    if (e.repeat || justClosed(this.messageClosedAt)) return;
                    this.expanded = true;
                    const last = s.selected.length - 1;
                    this.chipCurrent = s.selected[last].id;
                    // Collapsed, only the first chips exist: build them all, once. Otherwise only the highlight is new.
                    if (this.chipsList.children.length < s.selected.length) this.renderChips(s);
                    else this.highlightChip(last);
                    this.applyClasses();
                    this.scrollChipIntoView(last);
                    this.scheduleMeasure();
                    const name = s.selected[last].name;
                    this.announce(s.openRecords ? this.t.chipHelpOpen(name) : this.t.chipHelp(name));
                }
                return;
            }
            case "Tab": {
                this.closeMenu();
                return;
            }
            default:
                return;
        }
    }

    private onChipKey(e: KeyboardEvent): void {
        let s = this.state!;
        let index = s.selected.findIndex((i) => i.id === this.chipCurrent);
        if (index < 0) {
            // Safety net: renderChips already ends the navigation when the record is no longer selected.
            this.chipCurrent = null;
            this.clearChipHighlight();
            return;
        }
        let key = e.key;
        if ((key === "ArrowLeft" || key === "ArrowRight") && this.rightToLeft()) {
            // The chips follow the text direction: right to left, the previous chip is the one on the right.
            key = key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
        }
        switch (key) {
            case "ArrowLeft":
                e.preventDefault();
                index = Math.max(0, index - 1);
                break;
            case "ArrowRight":
                e.preventDefault();
                if (index >= s.selected.length - 1) {
                    this.chipCurrent = null;
                    this.clearChipHighlight();
                    return;
                }
                index += 1;
                break;
            case "Backspace":
            case "Delete": {
                e.preventDefault();
                // One chip per press: a held key doesn't go on removing one chip after another.
                if (e.repeat) return;
                const item = s.selected[index];
                if (item) this.toggle(item, false);
                // The controller re-rendered synchronously: continue from the new selection, never the old snapshot.
                s = this.state!;
                index = Math.min(index, s.selected.length - 1);
                if (index < 0) {
                    this.chipCurrent = null;
                    this.renderChips(s);
                    return;
                }
                break;
            }
            case "Enter": {
                // "Open selected records": opens the highlighted chip's record. Without it, Enter does nothing here.
                if (!s.openRecords) return;
                e.preventDefault();
                const item = s.selected[index];
                if (item) {
                    this.openedRecord = true;
                    this.callbacks.onOpenRecord(item);
                }
                return;
            }
            case "Escape":
                e.preventDefault();
                e.stopPropagation();
                this.chipCurrent = null;
                this.clearChipHighlight();
                if (this.open) this.closeMenu();
                return;
            case "ArrowDown":
            case "Tab":
                this.chipCurrent = null;
                this.clearChipHighlight();
                if (e.key === "ArrowDown") {
                    e.preventDefault();
                    this.openMenu();
                    if (this.open) this.navigate("next");
                }
                return;
            default:
                if (e.key.length === 1) {
                    // Typing returns to search.
                    this.chipCurrent = null;
                    this.clearChipHighlight();
                }
                return;
        }
        const item = s.selected[index];
        this.chipCurrent = item.id;
        if (index >= this.chipsList.children.length) {
            // Past the chips a collapsed field built (after an x, see removeWithX): build them all, once.
            this.expanded = true;
            this.renderChips(s);
            this.applyClasses();
            this.scheduleMeasure();
        }
        // Every chip is built while the keyboard is on them (a Delete was already redrawn by the controller's
        // render), so only the highlight moves: rebuilding thousands of chips per key press would make this sluggish.
        this.highlightChip(index);
        this.scrollChipIntoView(index);
        this.announce(item.name);
    }

    /**
     * A value removed with its x, as the native control does it: the box takes its focused look (the search row shows,
     * an open list closes), and the focus goes to the chips rather than the search box, with the next value
     * highlighted, or the one before when the last was removed. With nothing left, the search box takes the focus.
     */
    private removeWithX(item: Item): void {
        const index = this.state?.selected.findIndex((i) => i.id === item.id) ?? -1;
        this.closeMenu();
        this.toggle(item, false);
        // The controller re-rendered synchronously: continue from the new selection.
        const s = this.state;
        if (!s || !this.editable()) return;
        const next = Math.min(Math.max(index, 0), s.selected.length - 1);
        if (next < 0 || s.selected[next].id === item.id) {
            this.focusInput();
            return;
        }
        this.chipCurrent = s.selected[next].id;
        // The next value moved into the x's place, so it is among the chips built: the field stays as it is.
        this.renderChips(s);
        this.applyClasses();
        this.scheduleMeasure();
        if (this.container.ownerDocument.activeElement !== this.chipsList) this.chipsList.focus();
        this.scrollChipIntoView(next);
        this.announce(s.selected[next].name);
    }

    /**
     * Keys while the chips have the focus (after an x or +N, see removeWithX). As in the native control, the arrow keys
     * move the highlight, the last value keeping it, Backspace and Delete remove the highlighted value, Escape collapses
     * the expanded values (as less does), and typing does nothing; Enter opens the record ("Open selected records").
     * Tab goes on to the search box. Once the highlight ends (Down, the last value removed), the search box takes the
     * focus.
     */
    private onChipsListKey(e: KeyboardEvent): void {
        if (isComposing(e) || e.target !== this.chipsList || !this.editable()) return;
        if (e.key === "Tab") return;
        if (this.chipCurrent === null) {
            this.focusInput();
            return;
        }
        if (e.key.length === 1) {
            // Typing does nothing here, AltGr characters (Ctrl+Alt) included; shortcuts such as Ctrl+S go on to the page.
            // Either way the highlight stays.
            const shortcut = (e.ctrlKey || e.metaKey || e.altKey) && !(e.ctrlKey && e.altKey);
            if (!shortcut) e.preventDefault();
            return;
        }
        if (e.key === "Escape") {
            if (!this.expanded) return;
            e.preventDefault();
            e.stopPropagation();
            this.expanded = false;
            this.chipsList.scrollTop = 0;
            this.applyClasses();
            if (this.state) this.renderChips(this.state);
            this.scheduleMeasure();
            return;
        }
        const s = this.state!;
        const onward = this.rightToLeft() ? "ArrowLeft" : "ArrowRight";
        if (e.key === onward && s.selected[s.selected.length - 1]?.id === this.chipCurrent) {
            e.preventDefault();
            return;
        }
        this.onChipKey(e);
        if (this.chipCurrent === null) this.focusInput();
    }

    /** The expanded chip list scrolls; keep the chip the keyboard is on visible. */
    private scrollChipIntoView(index: number): void {
        const chip = this.chipsList.children[index] as HTMLElement | undefined;
        if (!chip) return;
        const top = chip.offsetTop - this.chipsList.offsetTop;
        const bottom = top + chip.offsetHeight;
        if (top < this.chipsList.scrollTop) this.chipsList.scrollTop = top;
        else if (bottom > this.chipsList.scrollTop + this.chipsList.clientHeight) this.chipsList.scrollTop = bottom - this.chipsList.clientHeight;
    }

    private clearChipHighlight(): void {
        this.chipsList.querySelectorAll(".ntnms-chip.is-current").forEach((chip) => chip.classList.remove("is-current"));
    }

    /** Moves the keyboard highlight to another chip, leaving the rest of the chips alone. */
    private highlightChip(index: number): void {
        this.clearChipHighlight();
        const chip = this.chipsList.children[index] as HTMLElement | undefined;
        if (chip) chip.classList.add("is-current");
    }

    private activateCurrent(): void {
        const s = this.state;
        if (!s || this.current === null) return;
        if (this.current === -1) {
            this.toggleAll();
            return;
        }
        if (s.createLabel && this.current === s.options.length) {
            this.startCreate();
            return;
        }
        const item = s.options[this.current];
        if (item) this.toggle(item, !this.isSelected(item.id));
    }

    private toggle(item: Item, select: boolean): void {
        if (!this.editable()) return;
        if (select && this.state?.maxReached && !holdsPlace(this.state, item.id)) {
            if (this.state.note) this.announce(this.state.note);
            return;
        }
        this.callbacks.onToggle(item, select);
        this.announce(select ? this.t.announceSelected(item.name) : this.t.announceRemoved(item.name));
    }

    private toggleAll(): void {
        const s = this.state;
        if (!s || !this.editable() || !s.canSelectAll || s.options.length === 0) return;
        const allSelected = s.options.every((o) => this.isSelected(o.id));
        this.callbacks.onToggleAll(s.options, !allSelected);
        // During a search only the listed matches change, so both messages give the count.
        this.announce(allSelected ? this.t.announceAllRemoved(s.options.length) : this.t.announceAllSelected(s.options.length));
    }

    /**
     * Moves the highlight of the open list with a key. While the list waits for its rows, the key is kept and moves it
     * once they arrive (see pendingKeys, applyPendingKeys).
     */
    private navigate(key: NavigationKey): void {
        const s = this.state;
        if (!s || !this.open) return;
        // While the list waits for its rows, or for the next page of a large table when the key goes past the last row
        // loaded (or keys wait already), the key waits too. Otherwise "+ New" would come before the records still on
        // their way, and Enter would open quick create instead of picking the next record.
        const pastLoaded = this.waitsForMore(s) && (this.pendingKeys.length > 0 || passesLoaded(this.current, key, s.options.length));
        if (this.waitingForRows() || pastLoaded) {
            this.queueKey(key);
            // The next page comes as when the list is scrolled to its end.
            if (pastLoaded && !s.loadingMore) this.callbacks.onLoadMore();
            return;
        }
        // Also when the highlight can't move: the key shows it, with the keyboard's outline.
        this.current = moveHighlight(this.current, key, ...this.highlightStops(s));
        this.refreshRowsAndScroll();
    }

    /**
     * Keeps `key` for when the rows arrive (see navigate). Ctrl+Home and Ctrl+End go to a stop of their own, whatever came
     * before them: the keys before are dropped, and they are always kept. A key held down repeats, so the same key in a
     * row is counted rather than kept again and again, however long it is held. The changes of key kept are bounded
     * (MAX_PENDING_RUNS): past that, every later key but Ctrl+Home and Ctrl+End is dropped too, so the keys kept always
     * lead where the user's first keys led, never to a stop the user's keys didn't reach.
     */
    private queueKey(key: NavigationKey): void {
        if (key === "first" || key === "last") {
            this.pendingKeys = [{ key, count: 1 }];
            this.pendingFull = false;
            return;
        }
        if (this.pendingFull) return;
        const lastRun = this.pendingKeys[this.pendingKeys.length - 1];
        if (lastRun?.key === key) lastRun.count++;
        else if (this.pendingKeys.length < MAX_PENDING_RUNS) this.pendingKeys.push({ key, count: 1 });
        else this.pendingFull = true;
    }

    /** Drops the keys kept while the list waits (see queueKey): a click took over, the list closed, or they were used. */
    private clearPendingKeys(): void {
        this.pendingKeys = [];
        this.pendingFull = false;
    }

    /**
     * The rows have arrived (or the list has none, or failed to load), or the next page has: the keys pressed meanwhile
     * move the highlight. A key that goes past the rows loaded while there are more waits for the next page.
     */
    private applyPendingKeys(): void {
        const s = this.state;
        if (!s) {
            this.clearPendingKeys();
            return;
        }
        const [first, last] = this.highlightStops(s);
        let current = this.current;
        while (this.pendingKeys.length > 0) {
            const run = this.pendingKeys[0];
            if (this.waitsForMore(s) && passesLoaded(current, run.key, s.options.length)) {
                // Not from inside the render that brought the rows; and not once the list is closed or gone.
                if (!s.loadingMore && this.loadMoreTimer === undefined) {
                    this.loadMoreTimer = setTimeout(() => {
                        this.loadMoreTimer = undefined;
                        if (this.open && !this.destroyed && this.pendingKeys.length > 0) this.callbacks.onLoadMore();
                    }, 0);
                }
                break;
            }
            current = moveHighlight(current, run.key, first, last);
            run.count--;
            if (run.count === 0) this.pendingKeys.shift();
        }
        if (this.pendingKeys.length === 0) this.pendingFull = false;
        this.current = current;
        this.refreshRowsAndScroll();
    }

    /** A large table's list has more records to load (and loading them hasn't failed): they come before "+ New". */
    private waitsForMore(s: ViewState): boolean {
        return s.hasMore && !s.loadMoreError && s.options.length > 0;
    }

    /**
     * The first and last stops of the keyboard in the list: Select all (-1) when it shows, the records, then the optional
     * "+ New" (the index after the last record).
     */
    private highlightStops(s: ViewState): [number, number] {
        const count = s.options.length;
        return [s.canSelectAll && count > 0 ? -1 : 0, s.createLabel ? count : count - 1];
    }

    /**
     * The open list has no rows yet because they are still on their way (the first page, or a new search): where the keys
     * lead isn't known until they arrive. Meanwhile "+ New" would be the only stop.
     */
    private waitingForRows(): boolean {
        const s = this.state;
        return this.open && !!s && s.options.length === 0 && (s.optionsStatus === "loading" || s.optionsStatus === "idle");
    }

    private refreshRowsAndScroll(): void {
        if (!this.state) return;
        this.refreshRows(this.state);
        this.selectAllRow.classList.toggle("is-current", this.keyboardHighlight && this.current === -1);
        this.createButton.classList.toggle("is-current", this.keyboardHighlight && !!this.state.createLabel && this.current === this.state.options.length);
        const row = this.current !== null && this.current >= 0 ? (this.list.children[this.current] as HTMLElement | undefined) : undefined;
        if (row) {
            const top = row.offsetTop;
            const bottom = top + row.offsetHeight;
            if (top < this.list.scrollTop) this.list.scrollTop = top;
            else if (bottom > this.list.scrollTop + this.list.clientHeight) this.list.scrollTop = bottom - this.list.clientHeight;
        }
    }

    private updateActiveDescendant(): void {
        const s = this.state;
        let id: string | null = null;
        if (this.open && this.current !== null && s) {
            if (this.current === -1) id = this.selectAllRow.id;
            else if (s.createLabel && this.current === s.options.length) id = this.createButton.id;
            else if (this.current < s.options.length) id = `${this.uid}-opt-${this.current}`;
        }
        // Safety net: only point at an element that is in the document.
        if (id && !this.container.ownerDocument.getElementById(id)) {
            id = null;
            this.current = null;
        }
        if (id) this.input.setAttribute("aria-activedescendant", id);
        else this.input.removeAttribute("aria-activedescendant");
    }

    private editable(): boolean {
        return !!this.state && this.state.ready && !this.state.disabled && !this.state.fatalError;
    }

    /** The form is written right to left (Arabic, Hebrew): the field's direction, inherited from the page. */
    private rightToLeft(): boolean {
        try {
            return this.container.ownerDocument.defaultView?.getComputedStyle(this.root).direction === "rtl";
        } catch {
            return false;
        }
    }

    private focusInput(): void {
        if (this.container.ownerDocument.activeElement !== this.input) {
            this.input.focus();
        }
    }

    /** The row the keys were on when a message closed the list; the last record, if there are fewer by now. */
    private rowToResume(): number | null {
        const at = this.resumeAt;
        const s = this.state!;
        this.resumeAt = null;
        if (at === null || at <= this.highlightStops(s)[1]) return at;
        return s.options.length ? s.options.length - 1 : null;
    }

    private openMenu(): void {
        // Not while quick create of "+ New" is starting or open (see startCreate).
        if (this.open || this.creating || !this.editable()) return;
        this.open = true;
        this.current = this.rowToResume();
        this.seenError = this.state?.error ?? null;
        this.callbacks.onOpen();
        // Catch up on what changed while the list was closed (nothing is left to do if onOpen's own render did).
        if (this.state) this.renderMenu(this.state, this.state);
        this.applyClasses();
        // As in the native control, the list always opens at its beginning, wherever it was scrolled to before.
        this.list.scrollTop = 0;
        this.updateActiveDescendant();
        const doc = this.container.ownerDocument;
        // pointerdown as well: touch scrolling and some taps never produce a mousedown.
        doc.addEventListener("mousedown", this.onDocumentPointerDown, true);
        doc.addEventListener("pointerdown", this.onDocumentPointerDown, true);
        this.clippingAncestors = this.findClippingAncestors();
        this.menu.dir = this.rightToLeft() ? "rtl" : "ltr";
        // Pick the side once, using the tallest the list can get, so it doesn't jump when rows arrive or are filtered.
        const rect = this.root.getBoundingClientRect();
        const area = this.visibleArea();
        const below = area.bottom - rect.bottom;
        const above = rect.top - area.top;
        this.placeAbove = below < menuMaxHeight(!!this.state?.withDetails) + 8 && above > below;
        this.openedVisible = rect.width > 0 || rect.height > 0;
        this.lastPlacementKey = "";
        this.positionMenu();
        // Opened again after a message closed it: back at the row the user was on.
        if (this.current !== null) this.refreshRowsAndScroll();
        this.followField();
        this.scheduleMeasure();
    }

    /** Closes the list. `clearSearchText` is false when the close wasn't the user's choice (the field scrolled away, a new error). */
    private closeMenu(clearSearchText = true): void {
        if (!this.open) return;
        this.open = false;
        this.current = null;
        this.clearPendingKeys();
        clearTimeout(this.loadMoreTimer);
        this.loadMoreTimer = undefined;
        const win = this.container.ownerDocument.defaultView;
        if (this.followFrame && win) win.cancelAnimationFrame(this.followFrame);
        this.followFrame = 0;
        this.list.style.maxHeight = "";
        this.clippingAncestors = [];
        // Clear the highlight outline now; the next opening starts without one.
        this.selectAllRow.classList.remove("is-current");
        this.createButton.classList.remove("is-current");
        this.list.querySelectorAll(".is-current").forEach((row) => row.classList.remove("is-current"));
        if (this.drawnRows) this.drawnRows.current = null;
        this.container.ownerDocument.removeEventListener("mousedown", this.onDocumentPointerDown, true);
        this.container.ownerDocument.removeEventListener("pointerdown", this.onDocumentPointerDown, true);
        if (clearSearchText && this.input.value) {
            this.clearSearch();
        }
        this.applyClasses();
        this.updateActiveDescendant();
    }

    /** Elements around the field that cut off what's outside them (overflow other than visible). */
    private findClippingAncestors(): HTMLElement[] {
        const doc = this.container.ownerDocument;
        const win = doc.defaultView;
        const found: HTMLElement[] = [];
        if (!win) return found;
        for (let el = this.root.parentElement; el && el !== doc.body && el !== doc.documentElement; el = el.parentElement) {
            const style = win.getComputedStyle(el);
            if (style.overflowX !== "visible" || style.overflowY !== "visible") found.push(el);
        }
        return found;
    }

    private clearSearch(): void {
        this.resumeAt = null;
        this.input.value = "";
        this.searchTerm = "";
        this.callbacks.onSearch("");
    }

    /**
     * Says `message` through the live region. Messages made in one go (a chip removed, then the chip highlighted next)
     * are read together: written one after the other, the last would replace the others before screen readers notice
     * them. A message from a later event (the next key press) replaces one that hasn't been said yet.
     */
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
        // A tick later so screen readers notice the change even when the same text repeats.
        this.announceTimer = setTimeout(() => {
            if (!this.destroyed) this.live.textContent = this.announcing.join(". ");
        }, 30);
    }

    /**
     * "+ New": the record is made in quick create. The list closes, but the field keeps its focused look (the values
     * and the search row) while quick create has the focus; once it has closed (see createDone), the search box takes
     * the focus back, with the new value among the others. Until then the list stays closed, also in the moment before
     * quick create has taken the focus, so a second Enter, typing or the chevron can't bring it back over quick create.
     */
    private startCreate(): void {
        if (this.creating) return;
        this.creating = true;
        this.closeMenu();
        this.callbacks.onCreate();
    }

    /** Quick create has closed, saved or not (see startCreate). */
    public createDone(): void {
        if (!this.creating || this.destroyed) return;
        this.creating = false;
        // Text typed before quick create took the focus didn't search: it goes.
        if (this.input.value) this.clearSearch();
        if (this.focused) this.focusInput();
    }

    /** The control's root element (used by the form bridge to detect quick create panes and dialogs). */
    public element(): HTMLElement {
        return this.root;
    }

    public destroy(): void {
        this.closeMenu(false);
        this.destroyed = true;
        clearTimeout(this.announceTimer);
        clearTimeout(this.loadMoreTimer);
        clearTimeout(this.holdTimer);
        this.pressListeners.abort();
        this.resizeObserver?.disconnect();
        const win = this.container.ownerDocument.defaultView;
        if (this.measureFrame && win) win.cancelAnimationFrame(this.measureFrame);
        this.root.remove();
        this.menu.remove();
        this.errorBox.remove();
        this.hint.remove();
    }
}

/** Adds to `target` the ids that are in only one of the two sets. */
const NONE: ReadonlySet<string> = new Set<string>();

/**
 * A key of an input method composing text (Japanese, Chinese, Korean...): Enter commits the text, Escape cancels it,
 * the arrows pick a candidate, so they are not the list's. keyCode 229 is how browsers mark them besides isComposing.
 */
function isComposing(e: KeyboardEvent): boolean {
    return e.isComposing || e.keyCode === 229;
}

/**
 * A message closes the list `layer`, maybe just as the user clicks a row: for a moment, something unseen in its place takes
 * the clicks, so that none lands on whatever the form has behind it.
 */
export function coverPlace(layer: HTMLElement): void {
    const r = layer.getBoundingClientRect();
    const cover = layer.ownerDocument.createElement("div");
    cover.style.cssText = `position:fixed;z-index:1000000;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    cover.addEventListener("mousedown", (e) => e.preventDefault());
    layer.after(cover);
    setTimeout(() => cover.remove(), 400);
}

/** A message closed the list, at `at`, less than a second ago: a key pressed now may still be meant for the list. */
export function justClosed(at: number): boolean {
    return performance.now() - at < 1000;
}

/** The press is on the scroll bar of `el` (which a right-to-left form may have on the left). */
export function onScrollBar(el: HTMLElement, e: MouseEvent): boolean {
    if (e.target !== el) return false;
    const x = e.clientX - el.getBoundingClientRect().left - el.clientLeft;
    if (x < 0 || x >= el.clientWidth) return true;
    // One that lies over the values (usual on a Mac) has no width: the last 14 px on its side, while the values scroll.
    // Not on a touch screen, where the finger scrolls the values themselves.
    const style = getComputedStyle(el);
    if (el.offsetWidth > el.clientWidth || style.overflowY !== "auto" || el.scrollHeight <= el.clientHeight) return false;
    if (!window.matchMedia?.("(hover:hover)").matches) return false;
    return style.direction === "rtl" ? x < 14 : x >= el.clientWidth - 14;
}

/**
 * A click on it may open a list, which looks for its place then: a button, a box, a link, or an icon in one line with them
 * (a date's calendar). Anything else (a picture, a map) may work out where it was clicked.
 */
export function mayOpenList(el: Element): boolean {
    const control = "a,button,input,label,select,summary,textarea,[aria-haspopup],[aria-expanded],[role=button],[role=combobox]";
    // A script may click on the document itself, which has no closest.
    if (!el.closest || el.closest(control)) return true;
    for (let box: Element | null = el; box && box.getBoundingClientRect().height < 50; box = box.parentElement) {
        if (box.querySelector(control)) return true;
    }
    return false;
}

/** Writes the text only when it differs: Safari drops a click whose text was replaced between the press and the release. */
export function setText(el: Element, text: string): void {
    if (el.textContent !== text) el.textContent = text;
}

/**
 * A click that only follows a link, with the main button and no Ctrl, Shift, Cmd or Alt: one of those asks the browser
 * for a new tab or window, which "Open selected records" = In a dialog leaves to it (see ViewState.openInDialog).
 */
export function plainClick(e: MouseEvent): boolean {
    return e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
}

/** Whether a record that isn't selected still takes a place toward the limit (see ViewState.held), or is being removed. */
function holdsPlace(state: ViewState, id: string): boolean {
    return state.pending.has(id) || !!state.held?.has(id);
}

function addDifference(target: Set<string>, a: ReadonlySet<string>, b: ReadonlySet<string>): void {
    if (a === b) return;
    for (const id of a) {
        if (!b.has(id)) target.add(id);
    }
    for (const id of b) {
        if (!a.has(id)) target.add(id);
    }
}
