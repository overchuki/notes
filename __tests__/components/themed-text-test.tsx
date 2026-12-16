import { render, screen } from "@testing-library/react-native";

import { ThemedText } from "@/components/ThemedText";

describe("ThemedText", () => {
    it("renders its children with the default text style", async () => {
        await render(<ThemedText>Hello</ThemedText>);

        const text = screen.getByText("Hello");

        expect(text).toBeOnTheScreen();
        expect(text).toHaveStyle({ fontSize: 16 });
    });

    it("applies the title style", async () => {
        await render(<ThemedText type="title">Title</ThemedText>);

        expect(screen.getByText("Title")).toHaveStyle({ fontSize: 32, fontWeight: "bold" });
    });
});
