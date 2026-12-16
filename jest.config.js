/** @type {import('jest').Config} */
const project = (displayName, preset) => ({
    displayName,
    preset,
    setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
    testPathIgnorePatterns: ["/node_modules/", "/e2e/"],
    clearMocks: true,
    collectCoverageFrom: [
        "components/**/*.{ts,tsx}",
        "constants/**/*.{ts,tsx}",
        "hooks/**/*.{ts,tsx}",
        "models/**/*.{ts,tsx}",
        "!**/*.d.ts",
    ],
});

module.exports = {
    projects: [project("ios", "jest-expo/ios"), project("android", "jest-expo/android")],
};
