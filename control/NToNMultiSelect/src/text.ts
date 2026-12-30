/*
 * Text helpers: cutting text to a length without breaking a character, and text on one line (the names copy, and the line
 * under each option in the list, see relatedData.columnText).
 */

/**
 * `text` cut to at most `max` UTF-16 code units, never between the two halves of a character outside the BMP (an emoji):
 * such a character is left out whole.
 */
export function cutText(text: string, max: number): string {
    if (text.length <= max) return text;
    let cut = Math.max(0, max);
    if (cut > 0 && isHighSurrogate(text.charCodeAt(cut - 1))) cut--;
    return text.slice(0, cut);
}

function isHighSurrogate(code: number): boolean {
    return code >= 0xd800 && code <= 0xdbff;
}

/** `text` on one line: each run of white space becomes one space, without any at the ends, and at most `max` long. */
export function oneLine(text: string, max: number): string {
    return cutText(text.replace(/\s+/g, " ").trim(), max).trimEnd();
}

/**
 * A field's label without the column's description. The app gives a control both as its label, "Skills - The skills the
 * project needs", in the user's language: the text its own multi-select choice has for screen readers.
 */
export function withoutDescription(label: string, description: string | null | undefined): string {
    const text = description?.trim();
    const joined = label.trimEnd();
    if (!text || !joined.endsWith(text)) return label;
    const start = joined.slice(0, -text.length);
    const name = start.replace(/\s*[-–—:]\s*$/, "");
    return name === start ? label : name;
}

/**
 * Folds case and accents so "resume" finds "Résumé", like the native search: the one comparison of the search, for the
 * records the list keeps (the controller) and for the column of a row brought forward as the one that matched (the view).
 */
export function searchKey(text: string): string {
    return text
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "") // the accent marks NFD split off the letters
        .toLowerCase();
}
