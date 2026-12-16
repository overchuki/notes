import {
    FOLDER_ACTIONS,
    NAV_ACTION_SLOTS,
    NAV_TABS,
    NEW_NOTE_ACTIONS,
    NOTE_ACTIONS,
    ROUTES,
    STATIC_NOTE_ACTIONS,
    getActiveTabId,
    getNavMode,
} from "@/constants/nav";

describe("route builders", () => {
    it("builds and encodes note and folder routes", () => {
        expect(ROUTES.note("note-1")).toBe("/note/note-1");
        expect(ROUTES.folder("folder-1")).toBe("/folder/folder-1");
        expect(ROUTES.note("a b/c")).toBe("/note/a%20b%2Fc");
        expect(ROUTES.folder("a b/c")).toBe("/folder/a%20b%2Fc");
    });

    it("builds a new-note route with and without a folder", () => {
        expect(ROUTES.newNote("note-1")).toBe("/note/note-1?new=1");
        expect(ROUTES.newNote("note-1", "folder 1")).toBe(
            "/note/note-1?new=1&folderId=folder%201",
        );
        expect(ROUTES.newNote("note-1", null)).toBe("/note/note-1?new=1");
    });
});

describe("getNavMode", () => {
    it.each([
        ["/", "tabs"],
        ["/calendar", "tabs"],
        ["/settings", "tabs"],
        ["/note/note-1", "note"],
        ["/folder/folder-1", "folder"],
        ["/static-notes", "static-notes"],
        ["/unknown", "tabs"],
    ] as const)("maps %s to %s", (pathname, expected) => {
        expect(getNavMode(pathname)).toBe(expected);
    });
});

describe("getActiveTabId", () => {
    it("returns the tab for a tab route", () => {
        expect(getActiveTabId("/")).toBe("files");
        expect(getActiveTabId("/calendar")).toBe("calendar");
        expect(getActiveTabId("/settings")).toBe("settings");
    });

    it("returns null outside the tab routes", () => {
        expect(getActiveTabId("/note/note-1")).toBeNull();
        expect(getActiveTabId("/folder/folder-1")).toBeNull();
        expect(getActiveTabId("/static-notes")).toBeNull();
    });
});

describe("tab and action configuration", () => {
    it("defines the three tabs in order", () => {
        expect(NAV_TABS.map(({ id, route }) => ({ id, route }))).toEqual([
            { id: "files", route: "/" },
            { id: "calendar", route: "/calendar" },
            { id: "settings", route: "/settings" },
        ]);
    });

    it("routes the Files action slot to static notes", () => {
        expect(NAV_ACTION_SLOTS.files.route).toBe(ROUTES.staticNotes);
        expect(NAV_ACTION_SLOTS.files.icon).toBe("doc.text");
    });

    it("exposes edit in view mode and done in edit mode", () => {
        expect(NOTE_ACTIONS.view).toContain("edit");
        expect(NOTE_ACTIONS.view).not.toContain("done");
        expect(NOTE_ACTIONS.edit).toContain("done");
        expect(NOTE_ACTIONS.edit).not.toContain("edit");
        expect(NOTE_ACTIONS.view).toContain("back");
        expect(NOTE_ACTIONS.edit).toContain("back");
    });

    it("keeps an unsaved new note limited to back", () => {
        expect(NEW_NOTE_ACTIONS).toEqual(["back"]);
    });

    it("defines the folder and static-note actions", () => {
        expect(FOLDER_ACTIONS).toEqual([
            "back",
            "new-note",
            "new-folder",
            "rename-folder",
            "delete-folder",
        ]);
        expect(STATIC_NOTE_ACTIONS).toEqual(["back", "copy-static-note"]);
    });
});
