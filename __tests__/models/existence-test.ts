import { loadFolder } from "@/models/folder";
import { loadNote } from "@/models/note";

const missingNoteId = "00000000-0000-4000-8000-000000000000";
const missingFolderId = "00000000-0000-4000-8000-000000000001";

describe("record existence contract", () => {
    it("returns null for a note that does not exist", async () => {
        await expect(loadNote(missingNoteId)).resolves.toBeNull();
    });

    it("returns null for a folder that does not exist", async () => {
        await expect(loadFolder(missingFolderId)).resolves.toBeNull();
    });
});
