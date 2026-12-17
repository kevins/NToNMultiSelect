/*
 * Text that only Design = Lookup shows (see lookupView.ts), in English and French. The wording is the native lookup's.
 * Everything else comes from strings.ts.
 */

import { placeholderKey } from "./strings";

export interface LookupStrings {
    /** Shown in the empty search box while the field is neither hovered nor focused. */
    empty: string;
    /**
     * The search box's placeholder when the Placeholder setting is "Look for" (see isLookForPlaceholder): the native
     * lookup's "Look for <column>".
     */
    lookFor(name: string): string;
    /** The accessible name of a chip's x button (the native lookup's; it shows no tooltip). */
    remove(name: string): string;
    typeToSearch: string;
    noRecords: string;
    noRecordsCreate: string;
    /** Pages in a row added nothing to show (every record on them already picked): type more instead. */
    refine: string;
    found(count: number): string;
    foundMore(count: number): string;
    results: string;
    resultsFor(column: string): string;
    search: string;
    searchLabel(label: string): string;
    multiLabel(label: string): string;
    readonly(text: string): string;
    collapse: string;
    expand(count: number): string;
    newCommand: string;
    more: string;
    moreDetails(name: string): string;
    detailsHint: string;
    selectedCount(count: number): string;
    selectedOf(count: number, max: number): string;
}

const en: LookupStrings = {
    empty: "---",
    lookFor: (name) => `Look for ${name}`,
    remove: (name) => `Delete ${name}`,
    typeToSearch: "Type to search or press Enter to browse",
    noRecords: "No records found.",
    noRecordsCreate: "No records found. Create a new record.",
    refine: "Too many records match. Type more characters to narrow the search.",
    found: (n) => `${n} ${n === 1 ? "item" : "items"} found.`,
    foundMore: (n) => `${n} ${n === 1 ? "item" : "items"} found. More items may load when bottom of list is reached.`,
    results: "Lookup results",
    resultsFor: (column) => `${column} Lookup results`,
    search: "Search",
    searchLabel: (label) => `Search records for ${label}, Lookup field`,
    multiLabel: (label) => `${label}, Multiple Selection Lookup`,
    readonly: (text) => `${text}, Readonly`,
    collapse: "Collapse selected records",
    expand: (n) => `Expand selected records +${n}`,
    newCommand: "New",
    more: "More...",
    moreDetails: (name) => `More details for record: ${name}`,
    detailsHint: "Press the left or right arrow keys to toggle additional details",
    selectedCount: (n) => `${n} selected`,
    selectedOf: (n, max) => `${n} of ${max} selected`,
};

const fr: LookupStrings = {
    empty: "---",
    lookFor: (name) => `Rechercher ${name}`,
    remove: (name) => `Supprimer ${name}`,
    typeToSearch: "Tapez pour rechercher ou appuyez sur Entrée pour parcourir",
    noRecords: "Aucun enregistrement trouvé.",
    noRecordsCreate: "Aucun enregistrement trouvé. Créez un enregistrement.",
    refine: "Trop d’enregistrements correspondent. Tapez d’autres caractères pour affiner la recherche.",
    found: (n) => `${n} ${n <= 1 ? "élément trouvé" : "éléments trouvés"}.`,
    foundMore: (n) => `${n} ${n <= 1 ? "élément trouvé" : "éléments trouvés"}. D’autres éléments peuvent se charger au bas de la liste.`,
    results: "Résultats de la recherche",
    resultsFor: (column) => `Résultats de la recherche ${column}`,
    search: "Rechercher",
    searchLabel: (label) => `Rechercher des enregistrements pour ${label}, champ de recherche`,
    multiLabel: (label) => `${label}, Recherche à sélection multiple`,
    readonly: (text) => `${text}, Lecture seule`,
    collapse: "Réduire les enregistrements sélectionnés",
    expand: (n) => `Développer les enregistrements sélectionnés +${n}`,
    newCommand: "Nouveau",
    more: "Plus...",
    moreDetails: (name) => `Plus de détails sur l’enregistrement\u00a0: ${name}`,
    detailsHint: "Appuyez sur la touche de direction gauche ou droite pour afficher ou masquer les détails supplémentaires",
    selectedCount: (n) => `${n} ${n <= 1 ? "sélectionné" : "sélectionnés"}`,
    selectedOf: (n, max) => `${n} sur ${max} ${n <= 1 ? "sélectionné" : "sélectionnés"}`,
};

/** French LCIDs, as in strings.ts. */
const FRENCH = [1036, 3084, 2060, 4108, 5132, 6156];

export function lookupStringsFor(languageId: number | null | undefined): LookupStrings {
    return languageId !== null && languageId !== undefined && FRENCH.includes(languageId) ? fr : en;
}

/**
 * Whether a Placeholder setting is "Look for", or the French "Rechercher" (lookFor without a name), in any case, with or
 * without accents and extra spaces, as isOwnPlaceholder compares: Design = Lookup then shows the native lookup's "Look
 * for <field>" in the user's language. A longer text ("Look for skills") shows as typed.
 */
export function isLookForPlaceholder(text: string): boolean {
    const key = placeholderKey(text);
    return key !== "" && [en, fr].some((s) => placeholderKey(s.lookFor("")) === key);
}
