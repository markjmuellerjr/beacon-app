/**
 * Polyfill for crypto.getRandomValues() required by libsodium-wrappers-sumo.
 * MUST be imported at the very top of App.tsx before any other imports.
 *
 * Uses react-native-get-random-values which provides a native-level polyfill
 * that's available early in the boot sequence (before the JS runtime is fully ready).
 */
import "react-native-get-random-values";
