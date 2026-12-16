export type NoteMetadata = {
    createdAt: string;
    updatedAt: string;
};

export type Note = {
    /** UUID; URL-safe and stable for deep links/widgets. */
    id: string;
    title: string;
    /** Canonical content field; do not call this "description". */
    content: string;
    /** null means the root (Files) level. */
    folderId: string | null;
    /** Star / important flag. */
    important: boolean;
    /** ISO timestamp; non-null means a reminder is enabled. */
    reminderAt: string | null;
    /** OS notification identifier used for cancellation. */
    reminderNotificationId: string | null;
    metadata: NoteMetadata;
};

export const createDraftNote = (id: string, folderId: string | null = null): Note => {
    const now = new Date().toISOString();

    return {
        id,
        title: "",
        content: "",
        folderId,
        important: false,
        reminderAt: null,
        reminderNotificationId: null,
        metadata: {
            createdAt: now,
            updatedAt: now,
        },
    };
};

/**
 * Load a note by ID. A missing row is a normal `null` result; query failures
 * throw. Never fabricate a note for an unknown ID.
 *
 * TODO(task 04/05): replace with SQLite-backed persistence.
 */
export const loadNote = async (_id: string): Promise<Note | null> => {
    return null;
};

// TODO(task 04/05): replace with SQLite-backed persistence.
export const saveNote = async (note: Note): Promise<string> => {
    // Save the note to storage or backend.
    // Add validation for title and content length.
    return note.id;
};
