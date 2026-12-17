import { createUuid } from "@/utils/id";

const UUID_V4 =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe("createUuid", () => {
    it("returns unique UUID v4 values", () => {
        const ids = new Set(Array.from({ length: 100 }, () => createUuid()));
        expect(ids.size).toBe(100);
        for (const id of ids) {
            expect(id).toMatch(UUID_V4);
        }
    });

    it("falls back to generated v4 IDs when crypto.randomUUID is unavailable", () => {
        const originalCrypto = globalThis.crypto;
        try {
            Object.defineProperty(globalThis, "crypto", {
                value: { randomUUID: undefined, getRandomValues: undefined },
                configurable: true,
                writable: true,
            });
            const ids = new Set(Array.from({ length: 20 }, () => createUuid()));
            expect(ids.size).toBeGreaterThan(1);
            for (const id of ids) {
                expect(id).toMatch(UUID_V4);
            }
        } finally {
            Object.defineProperty(globalThis, "crypto", {
                value: originalCrypto,
                configurable: true,
                writable: true,
            });
        }
    });
});
