/** @format */

import { BlurView } from "expo-blur";

// This is a shim for web and Android where the tab bar is generally opaque.
export default function TabBarBackground() {
  return (
    <BlurView
      intensity={80}
      tint="light"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0
      }}
    />
  );
}

export function useBottomTabOverflow() {
  return 0;
}
