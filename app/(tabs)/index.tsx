import { Appearance, StyleSheet, Switch } from "react-native";

import { ThemedView } from "@/components/ThemedView";
import { useColorScheme } from "@/hooks/useColorScheme";
import { Link } from "expo-router";

export default function HomeScreen() {
    const colorScheme = useColorScheme();
    return (
        <ThemedView style={styles.stepContainer}>
            <Link href="/add">Go to Add Note</Link>
            <Switch
                value={colorScheme === "dark"}
                onChange={() => {
                    console.log("Toggling color scheme", colorScheme);
                    Appearance.setColorScheme(Appearance.getColorScheme() === "dark" ? "light" : "dark");
                }}
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    titleContainer: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    stepContainer: {
        gap: 8,
        marginBottom: 8,
        marginTop: 64,
    },
    reactLogo: {
        height: 178,
        width: 290,
        bottom: 0,
        left: 0,
        position: "absolute",
    },
});
