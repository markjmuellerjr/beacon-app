"use client";

import { useEffect } from "react";

export function BuyMeACoffeeWidget() {
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.querySelector('script[data-name="BMC-Widget"]')) return;

    const script = document.createElement("script");
    script.setAttribute("data-name", "BMC-Widget");
    script.setAttribute("data-cfasync", "false");
    script.src = "https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js";
    script.setAttribute("data-id", "markjmuellerjr");
    script.setAttribute("data-description", "Support me on Buy me a coffee!");
    script.setAttribute(
      "data-message",
      "Please consider supporting this project. By doing so, you are helping keep people safe and informed."
    );
    script.setAttribute("data-color", "#5F7FFF");
    script.setAttribute("data-position", "Right");
    script.setAttribute("data-x_margin", "18");
    script.setAttribute("data-y_margin", "18");
    script.async = true;

    script.onload = () => {
      // BMC widget only runs its init on DOMContentLoaded; that has already fired.
      // Dispatching it again triggers their listener so the button appears.
      window.dispatchEvent(new Event("DOMContentLoaded"));
    };

    document.body.appendChild(script);
  }, []);

  return null;
}
