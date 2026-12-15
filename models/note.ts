export type NoteMetadata = {
    createdAt: string;
    updatedAt: string;
};

export type Note = {
    id: string;
    title: string;
    content: string;
    metadata: NoteMetadata;
};

// TODO
const loadNote = async (id: string): Promise<Note> => {
    return {
        id,
        title: "Sample Note",
        content: "This is a sample note.",
        metadata: {
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
    };
};

// TODO
const saveNote = async (note: Note): Promise<string> => {
    // Save the note to storage or backend
    // Add check for alphanumeric inputs
    // Add validation for title and content length
    return note.id;
};
