import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { ConfirmDialog, DialogVariant, DialogButton } from "../components/ConfirmDialog";
import { Ionicons } from "@expo/vector-icons";

type DialogOptions = {
  title: string;
  message?: string;
  variant?: DialogVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  buttons?: DialogButton[];
};

type DialogContextType = {
  showDialog: (options: DialogOptions) => Promise<number>;
  showAlert: (title: string, message?: string) => Promise<void>;
  showSuccess: (title: string, message?: string) => Promise<void>;
  showWarning: (title: string, message?: string) => Promise<void>;
  showError: (title: string, message?: string) => Promise<void>;
  confirm: (title: string, message?: string, options?: { confirmText?: string; cancelText?: string; destructive?: boolean }) => Promise<boolean>;
};

const DialogContext = createContext<DialogContextType | null>(null);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialogState, setDialogState] = useState<{
    visible: boolean;
    options: DialogOptions | null;
    resolve: ((index: number) => void) | null;
  }>({
    visible: false,
    options: null,
    resolve: null,
  });

  const showDialog = useCallback((options: DialogOptions): Promise<number> => {
    return new Promise((resolve) => {
      setDialogState({
        visible: true,
        options,
        resolve,
      });
    });
  }, []);

  const handleDismiss = useCallback(() => {
    const { resolve } = dialogState;
    setDialogState({
      visible: false,
      options: null,
      resolve: null,
    });
    // Default to first button (typically OK or primary action)
    resolve?.(0);
  }, [dialogState]);

  const handleButtonPress = useCallback((index: number) => {
    const { resolve } = dialogState;
    setDialogState({
      visible: false,
      options: null,
      resolve: null,
    });
    resolve?.(index);
  }, [dialogState]);

  // Convenience method for simple alerts
  const showAlert = useCallback(async (title: string, message?: string): Promise<void> => {
    await showDialog({
      title,
      message,
      variant: "info",
      buttons: [{ text: "OK", style: "default" }],
    });
  }, [showDialog]);

  // Convenience method for success messages
  const showSuccess = useCallback(async (title: string, message?: string): Promise<void> => {
    await showDialog({
      title,
      message,
      variant: "success",
      buttons: [{ text: "OK", style: "default" }],
    });
  }, [showDialog]);

  // Convenience method for warnings
  const showWarning = useCallback(async (title: string, message?: string): Promise<void> => {
    await showDialog({
      title,
      message,
      variant: "warning",
      buttons: [{ text: "OK", style: "default" }],
    });
  }, [showDialog]);

  // Convenience method for errors
  const showError = useCallback(async (title: string, message?: string): Promise<void> => {
    await showDialog({
      title,
      message,
      variant: "error",
      buttons: [{ text: "OK", style: "default" }],
    });
  }, [showDialog]);

  // Convenience method for confirmation dialogs
  const confirm = useCallback(async (
    title: string,
    message?: string,
    options?: { confirmText?: string; cancelText?: string; destructive?: boolean }
  ): Promise<boolean> => {
    const { confirmText = "Confirm", cancelText = "Cancel", destructive = false } = options ?? {};
    const buttonIndex = await showDialog({
      title,
      message,
      variant: destructive ? "warning" : "info",
      buttons: [
        { text: cancelText, style: "cancel" },
        { text: confirmText, style: destructive ? "destructive" : "default" },
      ],
    });
    return buttonIndex === 1;
  }, [showDialog]);

  // Wrap buttons with our handler
  const wrappedButtons = dialogState.options?.buttons?.map((button, index) => ({
    ...button,
    onPress: () => handleButtonPress(index),
  }));

  return (
    <DialogContext.Provider
      value={{
        showDialog,
        showAlert,
        showSuccess,
        showWarning,
        showError,
        confirm,
      }}
    >
      {children}
      <ConfirmDialog
        visible={dialogState.visible}
        title={dialogState.options?.title ?? ""}
        message={dialogState.options?.message}
        variant={dialogState.options?.variant}
        icon={dialogState.options?.icon}
        buttons={wrappedButtons}
        onDismiss={handleDismiss}
      />
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogContextType {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error("useDialog must be used within a DialogProvider");
  }
  return context;
}
