export type FolderMetadata = {
    createdAt: string;
    updatedAt: string;
};

export type Folder = {
    /** UUID; used by the `/folder/[id]` route. */
    id: string;
    name: string;
    /** null means a root-level folder. */
    parentId: string | null;
    metadata: FolderMetadata;
};

/**
 * Load a folder by ID. A missing row is a normal `null` result; query failures
 * throw. Never fabricate a folder for an unknown ID.
 *
 * TODO(task 04/05): replace with SQLite-backed persistence.
 */
export const loadFolder = async (_id: string): Promise<Folder | null> => {
    return null;
};

export const createFolder = (id: string, name: string, parentId: string | null = null): Folder => {
    const now = new Date().toISOString();

    return {
        id,
        name,
        parentId,
        metadata: {
            createdAt: now,
            updatedAt: now,
        },
    };
};
