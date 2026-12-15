"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { Toaster } from "@/design/overlay";
import { MotionAttr, OfflineBanner, ProtoTools } from "./ProtoTools";
import { useProto } from "./store";

export function SiteProviders({ children }: { children: ReactNode }) {
  const s = useProto();
  return (
    <MotionConfig reducedMotion={s.prefs.reduceMotion ? "always" : "user"}>
      {children}
      <OfflineBanner />
      <Toaster />
      <ProtoTools />
      <MotionAttr />
      <div id="cf-portal" />
    </MotionConfig>
  );
}
