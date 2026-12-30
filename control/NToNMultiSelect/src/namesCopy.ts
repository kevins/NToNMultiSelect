import { DataverseError } from "./dataverse";
import { SavedHost } from "./relatedData";
import { cutText } from "./text";
import { Item, RelationshipInfo, compareItems } from "./types";

/**
 * The tables whose name Dataverse makes from other columns (fullname), and those columns: the names copy plug-in writes
 * no names into them (its NameParts), and neither does the control.
 */
const NAME_PARTS: Record<string, string[]> = {
    contact: ["firstname", "middlename", "lastname"],
    systemuser: ["firstname", "middlename", "lastname"],
    lead: ["firstname", "middlename", "lastname"],
};

/**
 * Whether `host` is the record's own name ("name": the table's primary name column) or a column Dataverse makes that
 * name from ("part"), which the names copy must never replace; null otherwise, or while the relationship is unknown.
 */
export function ownNameColumn(host: string | undefined, rel: Pick<RelationshipInfo, "currentEntity" | "currentNameAttribute"> | null | undefined): "name" | "part" | null {
    if (!host || !rel) return null;
    const column = host.toLowerCase();
    if (rel.currentNameAttribute && column === rel.currentNameAttribute.toLowerCase()) return "name";
    return NAME_PARTS[rel.currentEntity?.toLowerCase()]?.includes(column) ? "part" : null;
}

/** How the names are joined in the host column, e.g. "API design; Automation" (see the "Names separator" setting). */
export const SEPARATOR = "; ";
/** "Names separator" = Comma: "API design, Automation". */
export const COMMA_SEPARATOR = ", ";

/**
 * The text "Copy names into the host column" writes: the selected names in the order shown, joined with `separator`
 * ("Names separator": "; " or ", "), cut to the column's maximum length with an ellipsis, or null when nothing is selected.
 */
export function namesText(selected: Item[], maxLength?: number, separator = SEPARATOR): string | null {
    const value = selected.map((item) => item.name).join(separator);
    // The length counts UTF-16 code units: never keep the first half of a character outside the BMP (see cutText).
    if (maxLength && value.length > maxLength) return cutText(value, maxLength - 1) + "…";
    return value || null;
}

/** How a control instance, or the writes that finish after a record was closed, write a copy and report a failure. */
export interface CopyWriter {
    /** The host column's maximum length, which the names are cut to. */
    maxLength?: number;
    /** Between the names ("Names separator"); the semicolon when left out. */
    separator?: string;
    /** With `version` (see readHostAndLinks), the write is refused (412) when the record has changed since. */
    write(value: string | null, version?: string): Promise<void>;
    /** `step`: whether reading the saved links (see readSaved, readHostAndLinks) or writing the column failed. */
    onError(error: unknown, step: "read" | "write"): void;
    /** The column holds the names of the saved links: just written, or found right. */
    onRight?(): void;
    /**
     * The records linked to the record now, as saved on the server (those the user can read). When the writer has it,
     * the copy writes their names rather than the page's (see NamesCopy.namesToWrite).
     */
    readSaved?(): Promise<Item[]>;
    /**
     * The host column as saved now with the record's version, and the records linked to it, from one request (see
     * NamesCopy.run). Used in place of readSaved when the writer has it.
     */
    readHostAndLinks?(quiet?: boolean): Promise<SavedHost>;
}

/** How often a write refused because the record changed meanwhile is read and tried again (see NamesCopy.run). */
const MAX_CONFLICTS = 3;

/**
 * Keeps the host column copy of one record in line with its saved links. There is one for each record and host
 * column on the page (see namesCopyFor), shared by every control instance that shows the record and by the writes
 * that finish after it was closed, so updates go one at a time and a newer value waits for the one on its way: they
 * can't arrive out of order. A value the column is known to hold (the last one written or, before that, the one the
 * form loaded with) is not sent, so opening a record never writes to it.
 */
export class NamesCopy {
    /** What the column holds, or undefined when that isn't known. */
    private saved: string | null | undefined;
    /** The page's names, as the latest update gave them. */
    private wanted: string | null;
    /** An update is waiting to be written. */
    private pending = false;
    /** What waits is only a check of names the record's save stored (see refresh): its read doesn't hold the page. */
    private quiet = false;
    private writing = false;
    /** The writer of the latest update, dropped once the writes are done so that a closed control isn't kept alive. */
    private writer: CopyWriter | null = null;

    constructor(loaded: string | null) {
        this.saved = loaded;
        this.wanted = loaded;
    }

    /**
     * A control instance starts on the record with `loaded` in the host column. When that isn't what the column is
     * known to hold, either the form loaded before the last write (a control re-created on a form that is still open
     * starts from the value the form opened with) or the column was changed since. What it holds then isn't known, so
     * the next update writes. A write on its way settles it anyway.
     */
    public seen(loaded: string | null): void {
        if (loaded !== this.saved) {
            this.saved = undefined;
        }
    }

    /**
     * The record's own save has stored `value` in the column ("Save the selection" = With the record): an update with
     * the same names isn't sent again.
     */
    public stored(value: string | null): void {
        this.saved = value;
    }

    /**
     * Copies the names of the links saved on the server, even when the page's names haven't changed: after a write
     * whose outcome isn't known (the connection dropped or the request timed out, so the server may have saved it),
     * the page's names can't be trusted. Only with CopyWriter.readSaved or readHostAndLinks; without them, nothing is
     * done.
     */
    public refresh(writer: CopyWriter, check = false): void {
        if (!writer.readSaved && !writer.readHostAndLinks) return;
        // `check`: the record's own save has just stored the names ("Save the selection" = With the record), and this
        // only makes sure they match the saved links. Its read is quiet (see CopyWriter.readHostAndLinks): if the page
        // closes meanwhile, nothing is lost. Anything else waiting keeps its read as it was.
        this.quiet = check && (!this.pending || this.quiet);
        this.writer = writer;
        this.pending = true;
        if (!this.writing) void this.run();
    }

    /**
     * Copies the names of `selected`; call it once their links are saved. `wrote`: the page has just written links of
     * the record (with Copy names, its link requests tell the names copy plug-in to leave the column to the page):
     * names that come out the same as the column's are still checked against the links saved on the server (one read,
     * a write only when they differ). The page's names leave out what changed elsewhere since it read the links, and
     * other links can give the same text (a list cut at the column's length, two records of the same name).
     */
    public update(selected: Item[], writer: CopyWriter, wrote = false): void {
        this.wanted = namesText(selected, writer.maxLength, writer.separator);
        // While a write is on its way, the update waits for it, whatever its names: it may go back to what the
        // column held before that write.
        // A check after the page's own link writes is not quiet (see refresh): it may find the column out of date and
        // put it right, which is lost if the page closes meanwhile.
        if (this.writing || this.wanted !== this.saved || (wrote && (!!writer.readHostAndLinks || !!writer.readSaved))) {
            // Kept only while there is work for it: the writer holds on to the field that made it (see copies).
            this.writer = writer;
            this.pending = true;
            this.quiet = false;
            if (!this.writing) void this.run();
        }
    }

    private async run(): Promise<void> {
        this.writing = true;
        let conflicts = 0;
        try {
            while (this.pending) {
                this.pending = false;
                const quiet = this.quiet;
                this.quiet = false;
                const writer = this.writer!;
                let value: string | null;
                let host: SavedHost | null = null;
                try {
                    // The record and its links, read together. Anyone who writes the column after this read (the
                    // names copy plug-in for a link made elsewhere, another tab, another user) gives the record a new
                    // version, and the write below is refused rather than replacing their newer names with these.
                    if (writer.readHostAndLinks) {
                        host = await writer.readHostAndLinks(quiet);
                        value = namesText([...host.items].sort(compareItems), writer.maxLength, writer.separator);
                    } else {
                        value = writer.readSaved ? await this.namesToWrite(writer, writer.readSaved) : this.wanted;
                    }
                } catch (error) {
                    // The saved links couldn't be read, so the right names aren't known: the column keeps what it
                    // holds, and the failure is shown like a failed write. An update asked for during the read is
                    // still done (it reads again); otherwise the next update tries again.
                    writer.onError(error, "read");
                    continue;
                }
                if (host) this.saved = host.value;
                if (value === this.saved) {
                    writer.onRight?.();
                    continue;
                }
                try {
                    await (host ? writer.write(value, host.version) : writer.write(value));
                    this.saved = value;
                    writer.onRight?.();
                } catch (error) {
                    if (error instanceof DataverseError && error.status === 412 && ++conflicts <= MAX_CONFLICTS) {
                        // Changed meanwhile: read the record and its links again, and write what they say now.
                        this.pending = true;
                        continue;
                    }
                    // The links stay as they are. The write may still have reached the column (a timeout, or a
                    // connection lost after the server saved it), so its value isn't known and the next update writes.
                    // An update asked for during the write is still done.
                    this.saved = undefined;
                    writer.onError(error, "write");
                    continue;
                }
            }
        } finally {
            this.writing = false;
            this.writer = null;
        }
    }

    /**
     * The text to write. The page's names come from the links it read when the record opened, plus its own changes:
     * a change made since then by someone else (another user, a flow, an import, the names copy plug-in) isn't in
     * them, and writing them would undo it in the column. So the names of the links saved on the server now are
     * read just before (see CopyWriter.readSaved). When that read fails, it throws: nothing is written.
     */
    private async namesToWrite(writer: CopyWriter, readSaved: () => Promise<Item[]>): Promise<string | null> {
        return namesText([...(await readSaved())].sort(compareItems), writer.maxLength, writer.separator);
    }
}

/**
 * The copies on this page, by record, relationship and host column. They stay for the life of the page: a control
 * re-created on a form that is still open starts from the value the form loaded, and only the copy knows that a write
 * has made it out of date. An idle copy holds no more than two short strings.
 */
const copies = new Map<string, NamesCopy>();

/**
 * The copy for `key`. `loaded` is the host column value of the form asking: a new copy starts from it, and an
 * existing one compares it with what it last wrote (see NamesCopy.seen).
 */
export function namesCopyFor(key: string, loaded: string | null): NamesCopy {
    const existing = copies.get(key);
    if (existing) {
        existing.seen(loaded);
        return existing;
    }
    const copy = new NamesCopy(loaded);
    copies.set(key, copy);
    return copy;
}

/** Forgets the names copies of all records. */
export function clearNamesCopies(): void {
    copies.clear();
}
