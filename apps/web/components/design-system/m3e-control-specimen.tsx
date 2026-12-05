"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Typography } from "@workspace/ui/components/m3e/typography";

type SpecimenFilter = { id: string; groups: string[]; prefixes: string[]; section?: string };
const SpecimenContext = createContext<SpecimenFilter | null>(null);

export function SpecimenScope({ value, children }: { value: SpecimenFilter; children: ReactNode }) {
  return <SpecimenContext.Provider value={value}>{children}</SpecimenContext.Provider>;
}

export function ShowcaseSection({
  component,
  ...props
}: ComponentProps<"section"> & { component: string }) {
  const filter = useContext(SpecimenContext);
  if (filter && filter.section !== component) return null;
  return <section {...props} />;
}

export function sampleSelection() {
  hapticFeedback("selection");
}

export function SpecimenGroup({
  title,
  children,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const filter = useContext(SpecimenContext);
  if (filter && !filter.groups.some((group) => title.startsWith(group))) return null;
  return (
    <div className="grid min-w-0 gap-3">
      <Typography as="h3" variant="S2">
        {title}
      </Typography>
      <div
        className={
          wide
            ? "grid min-w-0 gap-2.5 md:grid-cols-2 xl:grid-cols-3"
            : "grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,10.5rem),1fr))] gap-2.5"
        }
      >
        {children}
      </div>
    </div>
  );
}

export function Specimen(props: ComponentProps<typeof MeasuredSpecimen>) {
  const filter = useContext(SpecimenContext);
  if (filter && !filter.prefixes.some((prefix) => props.name.startsWith(prefix))) return null;
  return <MeasuredSpecimen {...props} />;
}

function MeasuredSpecimen({
  name,
  children,
  measure = ":scope > :first-child",
  scanWidth = false,
  note,
  scroll = false,
}: {
  name: string;
  children: ReactNode;
  measure?: string | false;
  scanWidth?: boolean;
  note?: string;
  scroll?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>();

  useEffect(() => {
    if (!measure) return;
    const element = stage.current?.querySelector<HTMLElement>(measure);
    if (!element) return;
    const update = () => {
      const { offsetWidth: width, offsetHeight: height } = element;
      if (!height) return;
      setDimensions((previous) =>
        previous?.width === width && previous.height === height ? previous : { width, height },
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <figure
      data-specimen={name}
      className="grid min-w-0 grid-rows-[1fr_auto] gap-2 rounded-2xl bg-surface-container-low p-3 sm:p-4"
    >
      <div
        ref={stage}
        className={
          scroll ? "flex min-w-0 items-center overflow-x-auto p-1" : "flex min-w-0 items-center p-1"
        }
      >
        {children}
      </div>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Typography as="span" variant="S3" className="wrap-break-word">
          {name}
        </Typography>
        {dimensions && (
          <Typography as="span" variant="Caption" tone="muted" className="shrink-0">
            <span className="sr-only">
              {scanWidth ? `${dimensions.width} pixels wide, ` : ""}
              {dimensions.height} pixels high
            </span>
            <span aria-hidden="true">
              {scanWidth && (
                <>
                  <SlidingNumber value={dimensions.width} /> ×{" "}
                </>
              )}
              <SlidingNumber value={dimensions.height} /> px
            </span>
          </Typography>
        )}
        {note && (
          <Typography as="span" variant="Caption" tone="muted" className="basis-full">
            {note}
          </Typography>
        )}
      </figcaption>
    </figure>
  );
}
