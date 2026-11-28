"use client";

import { useEffect } from "react";
import { usePrefs } from "@/lib/user";

/** Applies the "calm mode" and "lite mode" settings: both stop the animations. */
export default function MotionPref() {
  const [prefs] = usePrefs();
  const still = prefs.calm || prefs.lite;
  useEffect(() => {
    document.documentElement.toggleAttribute("data-still", still);
  }, [still]);
  return null;
}
