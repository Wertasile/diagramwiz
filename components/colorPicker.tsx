"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, MinusIcon, PipetteIcon, PlusIcon, RotateCcwIcon, SquareIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { FiInput } from "@/components/ui/fi-field";
import {
  clampPercent,
  COLOR_FILL_MODES,
  COLOR_FILL_TYPES,
  COLOR_FORMATS,
  colorFillLabel,
  colorFillSwatch,
  colorFillToCss,
  paintToColorFill,
  createColorFill,
  createStop,
  defaultStops,
  fillInputHex,
  formatColorValue,
  hexToRgb,
  hsvToRgb,
  isGradientFill,
  parseColorInput,
  reverseStops,
  rgbToHex,
  rgbToHsv,
  type ColorFill,
  type ColorFillMode,
  type ColorFormat,
  type GradientStop,
  type Hsv,
} from "./color-fill";

const PAGE_SWATCHES = ["#171717", "#ffffff", "#2563eb", "#e8a317", "#6b4eff", "#0d99ff", "#1e8449", "#c0392b"];

const CHECKER =
  "linear-gradient(45deg, #808080 25%, transparent 25%), linear-gradient(-45deg, #808080 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #808080 75%), linear-gradient(-45deg, transparent 75%, #808080 75%)";

const MAX_STOPS = 6;

function FillTypeIcon({ mode }: { mode: ColorFillMode }) {
  if (mode === "linear") {
    return <span aria-hidden className="h-3 w-3 rounded-[2px]" style={{ background: "linear-gradient(135deg, #fff, #666)" }} />;
  }
  if (mode === "radial") {
    return <span aria-hidden className="h-3 w-3 rounded-[2px]" style={{ background: "radial-gradient(circle at 50% 50%, #fff, #666)" }} />;
  }
  if (mode === "angular") {
    return <span aria-hidden className="h-3 w-3 rounded-full" style={{ background: "conic-gradient(from 0deg, #fff, #666, #fff)" }} />;
  }
  if (mode === "diamond") {
    return <span aria-hidden className="h-3 w-3 rounded-[2px]" style={{ background: "radial-gradient(farthest-corner at 50% 50%, #fff, #666)" }} />;
  }
  return <SquareIcon className="h-3 w-3" />;
}

function useDrag(onMove: (x: number, y: number, rect: DOMRect) => void) {
  const dragging = useRef(false);
  const node = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!dragging.current || !node.current) return;
      const rect = node.current.getBoundingClientRect();
      onMove(event.clientX, event.clientY, rect);
    };
    const up = () => {
      dragging.current = false;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [onMove]);

  return {
    ref: node,
    onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      dragging.current = true;
      node.current = event.currentTarget;
      const rect = event.currentTarget.getBoundingClientRect();
      onMove(event.clientX, event.clientY, rect);
    },
  };
}

function SvSquare({ hsv, onChange }: { hsv: Hsv; onChange: (next: Hsv) => void }) {
  const drag = useDrag((x, y, rect) => {
    const s = Math.min(1, Math.max(0, (x - rect.left) / rect.width));
    const v = 1 - Math.min(1, Math.max(0, (y - rect.top) / rect.height));
    onChange({ ...hsv, s, v });
  });
  const hue = rgbToHex(hsvToRgb({ h: hsv.h, s: 1, v: 1 }));
  return (
    <div
      ref={drag.ref}
      onPointerDown={drag.onPointerDown}
      className="relative h-28 w-full cursor-crosshair touch-none overflow-hidden rounded-md"
      style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hue})` }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
        style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: rgbToHex(hsvToRgb(hsv)) }}
      />
    </div>
  );
}

function HueSlider({ hsv, onChange }: { hsv: Hsv; onChange: (next: Hsv) => void }) {
  const drag = useDrag((x, _y, rect) => {
    const h = Math.min(359, Math.max(0, ((x - rect.left) / rect.width) * 360));
    onChange({ ...hsv, h });
  });
  return (
    <div
      ref={drag.ref}
      onPointerDown={drag.onPointerDown}
      className="relative h-2.5 w-full cursor-ew-resize touch-none rounded-full"
      style={{ background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
        style={{ left: `${(hsv.h / 360) * 100}%`, background: rgbToHex(hsvToRgb({ h: hsv.h, s: 1, v: 1 })) }}
      />
    </div>
  );
}

function GradientBar({
  stops,
  accent,
  selectedId,
  onSelect,
  onMove,
}: {
  stops: GradientStop[];
  accent: string;
  selectedId: string;
  onSelect: (id: string) => void;
  onMove: (id: string, position: number) => void;
}) {
  const dragId = useRef<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!dragId.current || !bar.current) return;
      const rect = bar.current.getBoundingClientRect();
      onMove(dragId.current, clampPercent(((event.clientX - rect.left) / rect.width) * 100));
    };
    const up = () => {
      dragId.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [onMove]);

  const ordered = [...stops].sort((a, b) => a.position - b.position);
  // Opaque stop colours so the bar shows the real gradient, not washed-out / checker artifacts.
  const css = `linear-gradient(90deg, ${ordered
    .map((stop) => `${fillInputHex(stop.color, accent)} ${stop.position}%`)
    .join(", ")})`;

  return (
    <div
      ref={bar}
      className="relative w-full touch-none"
      style={{ height: 28, borderRadius: "var(--fi-radius-sm)", border: "1px solid var(--fi-hairline)", background: css }}
    >
      {ordered.map((stop) => (
        <button
          key={stop.id}
          type="button"
          aria-label={`Stop at ${stop.position}%`}
          onPointerDown={(event) => {
            event.preventDefault();
            dragId.current = stop.id;
            onSelect(stop.id);
          }}
          className={cn(
            "absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-white shadow",
            selectedId === stop.id && "ring-2 ring-sky-400",
          )}
          style={{ left: `${stop.position}%`, background: fillInputHex(stop.color, accent) }}
        />
      ))}
    </div>
  );
}

function StopRow({
  stop,
  accent,
  selected,
  canRemove,
  onSelect,
  onChange,
  onRemove,
}: {
  stop: GradientStop;
  accent: string;
  selected: boolean;
  canRemove: boolean;
  onSelect: () => void;
  onChange: (next: GradientStop) => void;
  onRemove: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onSelect();
      }}
      className="fiRow"
      style={selected ? { background: "var(--fi-hover)", borderRadius: "var(--fi-radius-sm)" } : undefined}
    >
      <FiInput
        fieldLabel="%"
        labelEnd
        style={{ flex: "0 0 64px" }}
        type="text"
        inputMode="decimal"
        value={stop.position}
        aria-label="Stop position"
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onChange({ ...stop, position: clampPercent(Number(event.target.value) || 0) })}
      />
      <button
        type="button"
        aria-label="Edit stop colour"
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        className="fiMenuColor"
        style={{ background: fillInputHex(stop.color, accent) }}
      />
      <FiInput
        fieldLabel="%"
        labelEnd
        style={{ flex: "0 0 64px" }}
        type="text"
        inputMode="decimal"
        value={stop.opacity}
        aria-label="Stop opacity"
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onChange({ ...stop, opacity: clampPercent(Number(event.target.value) || 0) })}
      />
      <button
        type="button"
        aria-label="Remove stop"
        disabled={!canRemove}
        onClick={(event) => {
          event.stopPropagation();
          onRemove();
        }}
        className="fiIconBtn"
      >
        <MinusIcon className="h-3 w-3" />
      </button>
    </div>
  );
}

function ensureGradientStops(value: ColorFill, accent: string): GradientStop[] {
  return value.stops.length >= 2 ? value.stops : defaultStops(value.color, accent, value.opacity);
}

function activeEditHex(value: ColorFill, accent: string, selectedStop: string): string {
  if (isGradientFill(value.fill)) {
    const stop = ensureGradientStops(value, accent).find((entry) => entry.id === selectedStop);
    return fillInputHex(stop?.color ?? value.color, accent);
  }
  return fillInputHex(value.color, accent);
}

function PickerBody({
  value,
  allowNone,
  allowFillModes,
  showNamedTones,
  accent,
  onChange,
}: {
  value: ColorFill;
  allowNone: boolean;
  allowFillModes: boolean;
  showNamedTones: boolean;
  accent: string;
  onChange: (next: ColorFill) => void;
}) {
  const [selectedStop, setSelectedStop] = useState(() => ensureGradientStops(value, accent)[0]?.id ?? "");
  const editHex = activeEditHex(value, accent, selectedStop);
  const [hsv, setHsv] = useState(() => rgbToHsv(hexToRgb(editHex)));
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [draft, setDraft] = useState(() => formatColorValue(hexToRgb(editHex), "hex"));
  const [angleDraft, setAngleDraft] = useState(() => String(Math.round(value.angle)));

  useEffect(() => {
    const next = activeEditHex(value, accent, selectedStop);
    const nextHsv = rgbToHsv(hexToRgb(next));
    setHsv((current) =>
      current.h === nextHsv.h && current.s === nextHsv.s && current.v === nextHsv.v ? current : nextHsv,
    );
    const nextDraft = formatColorValue(hexToRgb(next), format);
    setDraft((current) => (current === nextDraft ? current : nextDraft));
    // format intentionally omitted — changing format reformats draft separately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, accent, selectedStop]);

  useEffect(() => {
    setDraft(formatColorValue(hexToRgb(activeEditHex(value, accent, selectedStop)), format));
  }, [format, value, accent, selectedStop]);

  useEffect(() => {
    setAngleDraft(String(Math.round(value.angle)));
  }, [value.angle]);

  useEffect(() => {
    const stops = ensureGradientStops(value, accent);
    if (!stops.some((stop) => stop.id === selectedStop)) setSelectedStop(stops[0]?.id ?? "");
  }, [value, accent, selectedStop]);

  const applyColor = (nextHex: string) => {
    if (isGradientFill(value.fill)) {
      const stops = ensureGradientStops(value, accent).map((stop) => (stop.id === selectedStop ? { ...stop, color: nextHex } : stop));
      onChange({ ...value, color: nextHex, stops });
      return;
    }
    onChange({ ...value, color: nextHex });
  };

  const commitHsv = (next: Hsv) => {
    setHsv(next);
    const nextHex = rgbToHex(hsvToRgb(next));
    setDraft(formatColorValue(hsvToRgb(next), format));
    applyColor(nextHex);
  };

  const commitDraft = (raw: string) => {
    setDraft(raw);
    const parsed = parseColorInput(raw, format);
    if (!parsed) return;
    setHsv(rgbToHsv(parsed));
    applyColor(rgbToHex(parsed));
  };

  const setFill = (fill: ColorFillMode) => {
    if (fill === "solid") {
      onChange({ ...value, fill });
      return;
    }
    const stops = ensureGradientStops(value, accent);
    onChange({ ...value, fill, color: value.color ?? stops[0]?.color ?? accent, stops });
    setSelectedStop(stops[0]?.id ?? "");
  };

  const selectStop = (id: string) => {
    setSelectedStop(id);
  };

  const commitAngle = () => {
    const parsed = Number(angleDraft);
    if (!Number.isFinite(parsed)) {
      setAngleDraft(String(Math.round(value.angle)));
      return;
    }
    const angle = ((parsed % 360) + 360) % 360;
    setAngleDraft(String(Math.round(angle)));
    if (angle !== value.angle) onChange({ ...value, angle });
  };

  const stops = ensureGradientStops(value, accent);
  const gradient = isGradientFill(value.fill);
  const formatLabel = COLOR_FORMATS.find((entry) => entry.value === format)?.label ?? "Hex";

  const colourControls = (
    <>
      {gradient ? <p className="fiLabel">Stop colour</p> : null}
      <SvSquare hsv={hsv} onChange={commitHsv} />
      <HueSlider hsv={hsv} onChange={commitHsv} />
      <div className="fiRow">
        <span className="fiLabel">Opacity</span>
        <input
          type="range"
          min={0}
          max={100}
          value={value.opacity}
          aria-label="Opacity"
          onChange={(event) => onChange({ ...value, opacity: clampPercent(Number(event.target.value) || 0) })}
          style={{ flex: 1, accentColor: "var(--mode-accent)" }}
        />
        <span className="fiMenuFieldValue">{value.opacity}%</span>
      </div>
      <div className="fiRow">
        <select
          value={format}
          aria-label="Colour format"
          onChange={(event) => setFormat(event.target.value as ColorFormat)}
          className="fiSelect"
        >
          {COLOR_FORMATS.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </select>
        <FiInput
          value={draft}
          onChange={(event) => commitDraft(event.target.value)}
          aria-label={`${formatLabel} colour`}
        />
      </div>
    </>
  );

  return (
    <div style={{ width: 280 }}>
      <div className="fiSection">
        {allowFillModes ? (
          <div className="fiIconRow">
            {COLOR_FILL_TYPES.map((mode) => {
              const active = mode.value === "solid" ? value.fill === "solid" : gradient;
              return (
                <button
                  key={mode.value}
                  type="button"
                  title={mode.label}
                  aria-label={mode.label}
                  aria-pressed={active}
                  onClick={() => setFill(mode.value === "gradient" ? (gradient ? value.fill : "linear") : "solid")}
                  className={active ? "fiIconBtn fiIconBtnActive" : "fiIconBtn"}
                >
                  <FillTypeIcon mode={mode.value === "gradient" ? "linear" : mode.value} />
                </button>
              );
            })}
          </div>
        ) : null}

        {gradient ? (
          <div className="fiRow">
            <select
              value={value.fill}
              aria-label="Gradient type"
              onChange={(event) => setFill(event.target.value as ColorFillMode)}
              className="fiSelect"
              style={{ flex: 1 }}
            >
              {COLOR_FILL_MODES.filter((mode) => mode.value !== "solid").map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              title="Reverse stops"
              aria-label="Reverse stops"
              onClick={() => onChange({ ...value, stops: reverseStops(stops) })}
              className="fiIconBtn"
            >
              <RotateCcwIcon className="h-3 w-3" />
            </button>
            {value.fill === "linear" || value.fill === "angular" || value.fill === "diamond" ? (
              <FiInput
                fieldLabel="°"
                labelEnd
                style={{ flex: "0 0 72px" }}
                type="text"
                inputMode="decimal"
                value={angleDraft}
                aria-label="Angle"
                title="Angle"
                onChange={(event) => setAngleDraft(event.target.value)}
                onBlur={commitAngle}
                onKeyDown={(event) => {
                  if (event.key === "Enter") (event.target as HTMLInputElement).blur();
                }}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="fiSection">{colourControls}</div>

      {gradient ? (
        <div className="fiSection">
          <div className="fiRow">
            <p className="fiLabel" style={{ flex: 1 }}>Stops</p>
            <button
              type="button"
              aria-label="Add stop"
              disabled={stops.length >= MAX_STOPS}
              onClick={() => {
                const next = createStop({
                  color: fillInputHex(value.color, accent),
                  opacity: 100,
                  position: 50,
                });
                onChange({ ...value, stops: [...stops, next].sort((a, b) => a.position - b.position) });
                setSelectedStop(next.id);
              }}
              className="fiIconBtn"
            >
              <PlusIcon className="h-3 w-3" />
            </button>
          </div>
          {stops.map((stop) => (
            <StopRow
              key={stop.id}
              stop={stop}
              accent={accent}
              selected={stop.id === selectedStop}
              canRemove={stops.length > 2}
              onSelect={() => selectStop(stop.id)}
              onChange={(next) => onChange({ ...value, color: next.color, stops: stops.map((entry) => (entry.id === next.id ? next : entry)) })}
              onRemove={() => {
                const remaining = stops.filter((entry) => entry.id !== stop.id);
                onChange({ ...value, stops: remaining });
                if (selectedStop === stop.id) setSelectedStop(remaining[0]?.id ?? "");
              }}
            />
          ))}
          <GradientBar
            stops={stops}
            accent={accent}
            selectedId={selectedStop}
            onSelect={selectStop}
            onMove={(id, position) =>
              onChange({
                ...value,
                stops: stops.map((stop) => (stop.id === id ? { ...stop, position } : stop)),
              })
            }
          />
        </div>
      ) : null}

      <div className="fiSection">
        <button
          type="button"
          title="Remove colour"
          onClick={() => onChange({ ...value, opacity: 0 })}
          className="fiMenuItem destructive"
        >
          <XIcon className="h-3 w-3" />
          <span>Remove colour</span>
        </button>

        {showNamedTones ? (
          <>
            <p className="fiLabel">Swatches</p>
            <div className="fiIconRow" style={{ flexWrap: "wrap" }}>
              {allowNone ? (
                <button
                  type="button"
                  title="None"
                  aria-label="None"
                  aria-pressed={value.color === null}
                  onClick={() => onChange({ ...value, color: null, opacity: 0 })}
                  className={value.color === null ? "fiIconBtn fiIconBtnActive" : "fiIconBtn"}
                >
                  <XIcon className="h-3 w-3" />
                </button>
              ) : null}
              {PAGE_SWATCHES.map((tone) => {
                const active = !gradient && value.color?.toLowerCase() === tone;
                return (
                  <button
                    key={tone}
                    type="button"
                    title={tone}
                    aria-label={tone}
                    aria-pressed={active}
                    onClick={() => {
                      if (gradient) {
                        const nextStops = stops.map((stop) => (stop.id === selectedStop ? { ...stop, color: tone } : stop));
                        onChange({ ...value, color: tone, opacity: value.opacity || 100, stops: nextStops });
                      } else {
                        onChange({ ...value, color: tone, opacity: value.opacity || 100 });
                      }
                    }}
                    className={active ? "fiIconBtn fiIconBtnActive" : "fiIconBtn"}
                    style={{ background: tone }}
                  >
                    {active ? <CheckIcon className="h-3 w-3" /> : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export type ColorFieldProps = {
  value: ColorFill;
  onChange: (next: ColorFill) => void;
  allowNone?: boolean;
  allowFillModes?: boolean;
  /** When set, skips space-context hooks (for Link Spaces / Cards). */
  accentHex?: string;
  premium?: boolean;
  showNamedTones?: boolean;
  className?: string;
  label?: string;
  /** Swatch-only trigger, for toolbars and floating menus. */
  compact?: boolean;
};

function ColorFieldBase({
  value,
  onChange,
  allowNone = true,
  allowFillModes = true,
  accent,
  showNamedTones = true,
  className,
  label,
  compact = false,
}: ColorFieldProps & { accent: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(value);
  const [box, setBox] = useState({ top: 0, left: 0 });
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (isGradientFill(value.fill) || value.stops.length >= 2) {
      setLocal(value);
      return;
    }
    setLocal((current) => {
      if (
        isGradientFill(current.fill) &&
        fillInputHex(current.color, accent) === fillInputHex(value.color, accent) &&
        current.opacity === value.opacity
      ) {
        return current;
      }
      return value;
    });
  }, [value, accent]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (root.current?.contains(target) || dialog.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const commit = (next: ColorFill) => {
    setLocal(next);
    onChange(next);
  };

  const place = () => {
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    const width = 272;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const below = rect.bottom + 6;
    const top = below + 360 > window.innerHeight ? Math.max(8, rect.top - 8 - 360) : below;
    setBox({ top, left });
  };

  const swatch = colorFillSwatch(local, accent);
  const hasPaint = (Boolean(local.color) || isGradientFill(local.fill)) && local.opacity > 0;
  const summary = label ?? colorFillLabel(local);

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        type="button"
        id={id}
        aria-expanded={open}
        aria-haspopup="dialog"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          setOpen((current) => {
            if (!current) place();
            return !current;
          });
        }}
        className={
          compact
            ? "fiMenuColor grid place-items-center overflow-hidden"
            : "flex w-full items-center gap-2 rounded-md border border-border bg-muted/40 px-2 py-1.5 text-left hover:bg-accent"
        }
        style={compact ? undefined : undefined}
        title={summary}
      >
        <span
          className={compact ? "h-full w-full" : "h-5 w-5 shrink-0 rounded border border-border"}
          style={
            hasPaint
              ? { background: swatch }
              : { backgroundImage: CHECKER, backgroundSize: "6px 6px" }
          }
        />
        {compact ? null : (
          <>
            <span className="min-w-0 flex-1 truncate text-[11px] text-foreground">{summary}</span>
            <span className="text-[10px] tabular-nums text-muted-foreground">{value.opacity}%</span>
            <PipetteIcon className="h-3 w-3 text-muted-foreground" />
          </>
        )}
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={dialog}
              role="dialog"
              aria-label="Colour"
              className="fiGlass fixed"
              style={{ top: box.top, left: box.left, zIndex: 4000, maxHeight: "min(70vh, 520px)", overflow: "auto" }}
              onMouseDown={(event) => {
                const tag = (event.target as HTMLElement).tagName;
                if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
                event.preventDefault();
              }}
            >
              <PickerBody
                value={local}
                allowNone={allowNone}
                allowFillModes={allowFillModes}
                showNamedTones={showNamedTones}
                accent={accent}
                onChange={commit}
              />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

/**
 * Swatch that opens the shared colour dialog.
 * Solid, linear, radial, angular, and diamond fills, with opacity and hex/rgb/hsl.
 */
export default function ColorField({
  accentHex = "#2563eb",
  compact = false,
  ...props
}: ColorFieldProps) {
  return <ColorFieldBase {...props} accent={accentHex} compact={compact} />;
}

/** Inline swatch for toolbars. Emits a CSS colour string (hex, rgba, or transparent). */
export function ColorSwatch({
  value,
  onChange,
  allowNone = false,
  allowFillModes = false,
  disabled = false,
  className,
}: {
  value: string;
  onChange: (paint: string) => void;
  allowNone?: boolean;
  allowFillModes?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const fill = useMemo(() => paintToColorFill(value || "transparent"), [value]);
  if (disabled) {
    return (
      <span
        className={cn("fiMenuColor", className)}
        style={{ background: value || "transparent", opacity: 0.4 }}
      />
    );
  }
  return (
    <ColorField
      compact
      className={className}
      value={fill}
      allowNone={allowNone}
      allowFillModes={allowFillModes}
      showNamedTones={false}
      onChange={(next) => onChange(colorFillToCss(next))}
    />
  );
}

/** Convenience: build a ColorFill from separate colour / opacity / fill fields. */
export function colorFillFromParts(
  color: string | null,
  opacity = 100,
  fill: ColorFillMode = "solid",
  stops?: GradientStop[],
  angle = 135,
): ColorFill {
  return createColorFill({ color, opacity, fill, stops, angle });
}

export { createColorFill };
