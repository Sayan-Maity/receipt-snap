import { BiometricGate } from "@/components/BiometricGate";
import { COLORS, FONTS } from "@/constants/theme";
import { useExpenseStore } from "@/store/useExpenseStore";
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={errorStyles.container}>
      <Text style={errorStyles.title}>Something went wrong</Text>
      <Text style={errorStyles.message}>{error.message}</Text>
      <Pressable style={errorStyles.button} onPress={retry}>
        <Text style={errorStyles.buttonText}>Try Again</Text>
      </Pressable>
    </View>
  );
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 12,
    backgroundColor: COLORS.bg,
  },
  title: { fontSize: 18, fontFamily: FONTS.bold, color: COLORS.text },
  message: {
    fontSize: 13,
    fontFamily: FONTS.regular,
    color: COLORS.muted,
    textAlign: "center",
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buttonText: { color: "#ffffff", fontFamily: FONTS.semiBold },
});

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrated = useExpenseStore((s) => s.hydrated);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const ready = (fontsLoaded || Boolean(fontError)) && hydrated;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <BiometricGate>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.card },
            headerTitleStyle: { fontFamily: FONTS.bold, color: COLORS.text },
            headerTintColor: COLORS.primary,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="add"
            options={{
              presentation: "modal",
              title: "Add Expense",
            }}
          />
          <Stack.Screen
            name="expense/[id]"
            options={{ title: "Expense Details" }}
          />
        </Stack>
      </BiometricGate>
    </SafeAreaProvider>
  );
}
