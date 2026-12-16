import { createFolder } from "@/models/folder";
import { createDraftNote } from "@/models/note";

const expectIsoTimestamp = (value: string) => {
    expect(Number.isNaN(Date.parse(value))).toBe(false);
    expect(new Date(value).toISOString()).toBe(value);
};

describe("createDraftNote", () => {
    it("creates an empty root note with the required defaults", () => {
        const note = createDraftNote("note-1");

        expect(note).toMatchObject({
            id: "note-1",
            title: "",
            content: "",
            folderId: null,
            important: false,
            reminderAt: null,
            reminderNotificationId: null,
        });
        expect(note.metadata.createdAt).toBe(note.metadata.updatedAt);
        expectIsoTimestamp(note.metadata.createdAt);
    });

    it("assigns the note to a folder when one is provided", () => {
        const note = createDraftNote("note-1", "folder-1");

        expect(note.folderId).toBe("folder-1");
    });

    it("does not share metadata objects between drafts", () => {
        const first = createDraftNote("note-1");
        const second = createDraftNote("note-2");

        expect(first.metadata).not.toBe(second.metadata);
    });
});

describe("createFolder", () => {
    it("creates a root-level folder with timestamps", () => {
        const folder = createFolder("folder-1", "Work");

        expect(folder).toMatchObject({
            id: "folder-1",
            name: "Work",
            parentId: null,
        });
        expect(folder.metadata.createdAt).toBe(folder.metadata.updatedAt);
        expectIsoTimestamp(folder.metadata.createdAt);
    });

    it("assigns a parent folder when one is provided", () => {
        const folder = createFolder("folder-2", "Projects", "folder-1");

        expect(folder.parentId).toBe("folder-1");
    });
});
