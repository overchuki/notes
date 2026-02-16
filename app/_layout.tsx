import { useColorScheme } from "@/hooks/useColorScheme";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack } from "expo-router";
import "react-native-reanimated";

export default function RootLayout() {
    return (
        <ThemeProvider value={useColorScheme() === "dark" ? DarkTheme : DefaultTheme}>
            <Stack>
                {/* <Stack.Screen name="index" options={{ title: "Home", headerShown: false }} /> */}
                {/* <Stack.Screen name="about" options={{ title: "About", headerShown: false }} /> */}
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="add" options={{ title: "Add Note" }} />
            </Stack>
        </ThemeProvider>
    );
}
