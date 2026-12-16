/**
 * Navigation configuration shared by the route files and the floating bottom bar.
 * Task 00 owns these decisions; task 01 implements the bar.
 */

export const ROUTES = {
    files: "/",
    calendar: "/calendar",
    settings: "/settings",
    staticNotes: "/static-notes",
    note: (id: string) => `/note/${encodeURIComponent(id)}`,
    // Generate `id` with expo-crypto randomUUID (task 04/05) before calling.
    newNote: (id: string, folderId?: string | null) =>
        `/note/${encodeURIComponent(id)}?new=1${folderId ? `&folderId=${encodeURIComponent(folderId)}` : ""}`,
    folder: (id: string) => `/folder/${encodeURIComponent(id)}`,
} as const;

export type NoteMode = "view" | "edit";

export type NavMode = "tabs" | "note" | "folder" | "static-notes";

export type NavActionId =
    | "back"
    | "edit"
    | "done"
    | "reminder"
    | "star"
    | "delete"
    | "new-note"
    | "new-folder"
    | "rename-folder"
    | "delete-folder"
    | "copy-static-note";

export const NAV_TABS = [
    { id: "files", label: "Files", route: ROUTES.files, icon: "house.fill", iconOutline: "house" },
    { id: "calendar", label: "Calendar", route: ROUTES.calendar, icon: "calendar", iconOutline: "calendar" },
    { id: "settings", label: "Settings", route: ROUTES.settings, icon: "gearshape.fill", iconOutline: "gearshape" },
] as const;

export type NavTabId = (typeof NAV_TABS)[number]["id"];

export const NAV_ADD = { label: "New note", icon: "plus" } as const;

export const NAV_ACTION_SLOTS = {
    files: { id: "files-actions", label: "Static notes", icon: "doc.text", route: ROUTES.staticNotes },
    calendar: { id: "calendar-actions", label: "Today", icon: "calendar", route: null },
} as const;

export type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * State the `/note/[id]` screen publishes to the floating bar. The screen owns
 * `mode` and `saveState`; the bar renders the matching action set.
 */
export type NoteBarState = {
    noteId: string;
    mode: NoteMode;
    isNew: boolean;
    saveState: SaveState;
    /** ISO timestamp of the last successful save. */
    savedAt: string | null;
};

export const NOTE_ACTIONS: Record<NoteMode, readonly NavActionId[]> = {
    view: ["back", "edit", "reminder", "star", "delete"],
    edit: ["back", "done", "reminder", "star", "delete"],
};

/** New, unsaved note: only back + save status until the first successful save. */
export const NEW_NOTE_ACTIONS: readonly NavActionId[] = ["back"];

export const FOLDER_ACTIONS: readonly NavActionId[] = [
    "back",
    "new-note",
    "new-folder",
    "rename-folder",
    "delete-folder",
];

export const STATIC_NOTE_ACTIONS: readonly NavActionId[] = ["back", "copy-static-note"];

export const NAV_ROUTE_RULES = [
    { pattern: /^\/$/, mode: "tabs" },
    { pattern: /^\/calendar$/, mode: "tabs" },
    { pattern: /^\/settings$/, mode: "tabs" },
    { pattern: /^\/note\/[^/]+$/, mode: "note" },
    { pattern: /^\/folder\/[^/]+$/, mode: "folder" },
    { pattern: /^\/static-notes$/, mode: "static-notes" },
] as const satisfies readonly { pattern: RegExp; mode: NavMode }[];

export function getNavMode(pathname: string): NavMode {
    return NAV_ROUTE_RULES.find((rule) => rule.pattern.test(pathname))?.mode ?? "tabs";
}

export function getActiveTabId(pathname: string): NavTabId | null {
    if (pathname === ROUTES.files) return "files";
    if (pathname === ROUTES.calendar) return "calendar";
    if (pathname === ROUTES.settings) return "settings";
    return null;
}
