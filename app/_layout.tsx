import { useColorScheme } from "@/hooks/useColorScheme";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import "react-native-reanimated";

export default function RootLayout() {
    return (
        <KeyboardProvider>
            <ThemeProvider value={useColorScheme() === "dark" ? DarkTheme : DefaultTheme}>
                <View style={{ flex: 1 }}>
                    <Stack>
                        {/* TASK 01: replace the template group/add route with the final Stack + BottomNav. */}
                        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                        <Stack.Screen name="add" options={{ title: "Add Note" }} />
                        <Stack.Screen name="calendar" options={{ headerShown: false }} />
                        <Stack.Screen name="settings" options={{ headerShown: false }} />
                        <Stack.Screen name="note/[id]" options={{ headerShown: false }} />
                        <Stack.Screen name="folder/[id]" options={{ headerShown: false }} />
                        <Stack.Screen name="static-notes" options={{ headerShown: false }} />
                    </Stack>
                    {/* TASK 01: <BottomNav /> mounts here, outside the Stack. */}
                </View>
            </ThemeProvider>
        </KeyboardProvider>
    );
}
