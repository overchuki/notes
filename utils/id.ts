/**
 * Small UUID v4 helper for the navigation shell. Task 04/05 can swap this for
 * expo-crypto's randomUUID when the storage layer adds the dependency.
 */
export function createUuid(): string {
    const cryptoObject = globalThis.crypto as { randomUUID?: () => string } | undefined;
    if (cryptoObject?.randomUUID) {
        return cryptoObject.randomUUID();
    }

    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
        const random = (Math.random() * 16) | 0;
        const value = character === "x" ? random : (random & 0x3) | 0x8;
        return value.toString(16);
    });
}
