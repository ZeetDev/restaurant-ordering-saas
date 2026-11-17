"use client";

import { type ComponentProps, useEffect, useState } from "react";

import { TabsContent } from "@workspace/ui/components/tabs";
import { motion, useReducedMotion } from "motion/react";

type PanelTransition = {
  duration: number;
  distance: number;
  ease: [number, number, number, number];
};

const fallbackTransition: PanelTransition = {
  duration: 0.15,
  distance: 4,
  ease: [0.22, 1, 0.36, 1],
};

function MotionPanel({
  children,
  hidden,
  reducedMotion,
  settings,
  ...props
}: ComponentProps<"div"> & { reducedMotion: boolean; settings: PanelTransition }) {
  return (
    <div {...props} hidden={hidden}>
      <motion.div
        initial={false}
        animate={{ opacity: hidden ? 0 : 1, y: reducedMotion || !hidden ? 0 : settings.distance }}
        transition={{ duration: reducedMotion ? 0 : settings.duration, ease: settings.ease }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function AnimatedTabsContent(props: ComponentProps<typeof TabsContent>) {
  const reducedMotion = useReducedMotion();
  const [settings, setSettings] = useState(fallbackTransition);

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const duration = css.getPropertyValue("--duration-quick").trim();
    const distance = parseFloat(css.getPropertyValue("--distance-micro"));
    const easing = css
      .getPropertyValue("--ease-smooth-out")
      .match(/[\d.]+/g)
      ?.map(Number);
    const frame = window.requestAnimationFrame(() =>
      setSettings({
        duration:
          parseFloat(duration) / (duration.endsWith("ms") ? 1000 : 1) ||
          fallbackTransition.duration,
        distance: Number.isFinite(distance) ? distance : fallbackTransition.distance,
        ease:
          easing?.length === 4
            ? [easing[0]!, easing[1]!, easing[2]!, easing[3]!]
            : fallbackTransition.ease,
      }),
    );
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <TabsContent
      {...props}
      keepMounted
      render={<MotionPanel reducedMotion={Boolean(reducedMotion)} settings={settings} />}
    />
  );
}
