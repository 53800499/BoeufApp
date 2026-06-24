/** @format */

import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { LogBox } from "react-native";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/useColorScheme";
import { initDatabase } from "@/utils/database";
import {
  registerForPushNotificationsAsync,
  setupNotificationHandlers
} from "@/utils/notificationService";
import { registerBackgroundFetchAsync } from "@/utils/taskManager";

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const [loaded, error] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf")
  });

  useEffect(() => {
    if (error) throw error;

    // Initialiser la base de données
    initDatabase().catch(console.error);

    // Initialiser le TaskManager
    registerBackgroundFetchAsync().catch(console.error);

    // Initialiser les notifications
    registerForPushNotificationsAsync().then((token) => {
      if (token) {
        console.log("Push notification token:", token);
        // Ici, vous pouvez envoyer le token à votre serveur
      }
    });

    // Configurer les gestionnaires de notifications
    const cleanup = setupNotificationHandlers(
      (notification) => {
        console.log("Notification reçue:", notification);
      },
      (response) => {
        console.log("Réponse à la notification:", response);
        // Ici, vous pouvez ajouter la logique pour gérer les actions sur les notifications
      }
    );

    // Ignorer les avertissements spécifiques
    LogBox.ignoreLogs([
      "Sending `onAnimatedValueUpdate` with no listeners registered",
      "Non-serializable values were found in the navigation state"
    ]);

    return () => {
      cleanup();
    };
  }, [error]);

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="fullscreen" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
