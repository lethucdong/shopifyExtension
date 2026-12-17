"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Search,
  Maximize2,
  Minimize2,
} from "lucide-react";

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function SoftCard({
  children,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div onClick={onClick} className={`soft-card p-5 ${className}`}>
      {children}
    </div>
  );
}

export function SoftInset({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`soft-inset p-3.5 ${className}`}>{children}</div>;
}

export function SoftButton({
  children,
  variant = "default",
  size = "md",
  className = "",
  disabled = false,
  onClick,
  type = "button",
  title,
}: {
  children: React.ReactNode;
  variant?: "default" | "primary" | "indigo" | "danger" | "ghost";
  size?: "xs" | "sm" | "md";
  className?: string;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: "button" | "submit";
  title?: string;
}) {
  const sizeClass =
    size === "xs"
      ? "px-2.5 py-1 text-xs rounded-lg gap-1"
      : size === "sm"
      ? "px-3.5 py-1.5 text-xs font-semibold rounded-xl gap-1.5"
      : "px-4 py-2 text-sm font-semibold rounded-xl gap-2";

  const variantClass =
    variant === "primary"
      ? "soft-btn-primary"
      : variant === "indigo"
      ? "soft-btn-indigo"
      : variant === "danger"
      ? "soft-btn text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
      : variant === "ghost"
      ? "hover:bg-slate-500/10 text-[var(--soft-fg-muted)] hover:text-[var(--soft-fg)] transition-colors"
      : "soft-btn";

  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${variantClass} ${className}`}
    >
      {children}
    </button>
  );
}

export function SoftBadge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info" | "indigo";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral:
      "bg-slate-200/80 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200",
    success:
      "bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
    warning:
      "bg-amber-100/90 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
    danger:
      "bg-rose-100/90 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300",
    info: "bg-sky-100/90 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
    indigo:
      "bg-indigo-100/90 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function SoftInput({
  value,
  onChange,
  placeholder,
  className = "",
  type = "text",
  readOnly = false,
}: {
  value: string | number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  type?: string;
  readOnly?: boolean;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      readOnly={readOnly}
      className={`soft-inset-sm w-full px-3.5 py-2 text-sm text-[var(--soft-fg)] placeholder:text-[var(--soft-fg-subtle)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${className}`}
    />
  );
}

export function SoftSelect({
  value,
  onChange,
  options,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  className?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`soft-inset-sm px-3 py-2 text-sm font-medium text-[var(--soft-fg)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 cursor-pointer ${className}`}
    >
      {options.map((opt) => (
        <option
          key={opt.value}
          value={opt.value}
          className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
        >
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export function CopyableCell({
  value,
  mono = true,
  onCopied,
}: {
  value: string | number | null | undefined;
  mono?: boolean;
  onCopied?: (val: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const str = value === null || value === undefined || value === "" ? "—" : String(value);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (str === "—") return;
    navigator.clipboard.writeText(str);
    setCopied(true);
    onCopied?.(str);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={str === "—" ? undefined : `Click to copy: ${str}`}
      className={`group inline-flex items-center gap-1.5 text-left hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer ${
        mono ? "font-mono text-xs" : "text-sm"
      }`}
    >
      <span className="truncate max-w-[180px]">{str}</span>
      {str !== "—" && (
        <span className="opacity-0 group-hover:opacity-100 transition-opacity text-emerald-500">
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
        </span>
      )}
    </button>
  );
}

function JsonNode({
  name,
  value,
  depth,
  search,
  expandAllState,
}: {
  name?: string;
  value: unknown;
  depth: number;
  search: string;
  expandAllState: boolean | null;
}) {
  const [localOpen, setLocalOpen] = useState(depth < 2);
  const isOpen = expandAllState !== null ? expandAllState : localOpen;

  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === "object" && !isArray;
  const isExpandable = isArray || isObject;

  const matchesSearch =
    search.trim().length > 0 &&
    ((name && name.toLowerCase().includes(search.toLowerCase())) ||
      (!isExpandable && String(value).toLowerCase().includes(search.toLowerCase())));

  if (!isExpandable) {
    let valColor = "text-slate-700 dark:text-slate-200";
    let display = String(value);
    if (typeof value === "string") {
      valColor = "text-emerald-600 dark:text-emerald-400";
      display = `"${value}"`;
    } else if (typeof value === "number") {
      valColor = "text-indigo-600 dark:text-indigo-400";
    } else if (typeof value === "boolean") {
      valColor = "text-amber-600 dark:text-amber-400";
    } else if (value === null) {
      valColor = "text-rose-500 dark:text-rose-400";
      display = "null";
    }

    return (
      <div
        className={`flex items-start gap-1 py-0.5 leading-5 rounded px-1 ${
          matchesSearch ? "bg-amber-300/35 dark:bg-amber-500/25" : ""
        }`}
      >
        {name !== undefined && (
          <span className="text-sky-700 dark:text-sky-300 shrink-0">&quot;{name}&quot;:</span>
        )}
        <span className={`${valColor} break-all`}>{display}</span>
      </div>
    );
  }

  const entries = isArray
    ? (value as unknown[]).map((v, idx) => [String(idx), v] as const)
    : Object.entries(value as Record<string, unknown>);

  const openBracket = isArray ? "[" : "{";
  const closeBracket = isArray ? "]" : "}";

  return (
    <div className="py-0.5">
      <button
        type="button"
        onClick={() => setLocalOpen(!isOpen)}
        className={`inline-flex items-center gap-1 rounded px-1 hover:bg-slate-500/10 cursor-pointer ${
          matchesSearch ? "bg-amber-300/35 dark:bg-amber-500/25" : ""
        }`}
      >
        {isOpen ? (
          <ChevronDown className="w-3.5 h-3.5 text-[var(--soft-fg-muted)]" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[var(--soft-fg-muted)]" />
        )}
        {name !== undefined && (
          <span className="text-sky-700 dark:text-sky-300">&quot;{name}&quot;:</span>
        )}
        <span className="text-[var(--soft-fg-muted)]">
          {openBracket}
          {!isOpen && ` ... ${entries.length} ${isArray ? "items" : "keys"} ${closeBracket}`}
        </span>
      </button>
      {isOpen && (
        <div className="pl-5 border-l border-slate-300/60 dark:border-slate-700/70 ml-2">
          {entries.map(([k, v]) => (
            <JsonNode
              key={k}
              name={isArray ? undefined : k}
              value={v}
              depth={depth + 1}
              search={search}
              expandAllState={expandAllState}
            />
          ))}
          <div className="text-[var(--soft-fg-muted)]">{closeBracket}</div>
        </div>
      )}
    </div>
  );
}

export function JsonViewer({
  data,
  filename = "shopify-response.json",
  maxHeight = "440px",
  onNotify,
}: {
  data: unknown;
  filename?: string;
  maxHeight?: string;
  onNotify?: (msg: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"tree" | "raw">("tree");
  const [expandAllState, setExpandAllState] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);

  const rawText = useMemo(() => JSON.stringify(data, null, 2), [data]);

  const handleCopy = () => {
    navigator.clipboard.writeText(rawText);
    setCopied(true);
    onNotify?.("Copied JSON payload to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-[180px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--soft-fg-subtle)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search key or value in JSON..."
              className="soft-inset-sm w-full pl-8 pr-3 py-1.5 text-xs text-[var(--soft-fg)] placeholder:text-[var(--soft-fg-subtle)] focus:outline-none"
            />
          </div>
          <div className="soft-inset-sm p-0.5 flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setViewMode("tree")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
                viewMode === "tree"
                  ? "soft-btn text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--soft-fg-muted)]"
              }`}
            >
              Tree
            </button>
            <button
              type="button"
              onClick={() => setViewMode("raw")}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
                viewMode === "raw"
                  ? "soft-btn text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--soft-fg-muted)]"
              }`}
            >
              Raw
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {viewMode === "tree" && (
            <>
              <SoftButton
                size="xs"
                onClick={() => setExpandAllState(true)}
                title="Expand All"
              >
                <Maximize2 className="w-3 h-3" />
                Expand
              </SoftButton>
              <SoftButton
                size="xs"
                onClick={() => setExpandAllState(false)}
                title="Collapse All"
              >
                <Minimize2 className="w-3 h-3" />
                Collapse
              </SoftButton>
            </>
          )}
          <SoftButton size="xs" onClick={handleCopy}>
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            {copied ? "Copied" : "Copy"}
          </SoftButton>
          <SoftButton
            size="xs"
            onClick={() => {
              downloadJson(data, filename);
              onNotify?.(`Downloaded ${filename}`);
            }}
          >
            <Download className="w-3 h-3" />
            JSON
          </SoftButton>
        </div>
      </div>

      <div
        style={{ maxHeight }}
        className="soft-inset p-3.5 overflow-auto font-mono text-xs leading-relaxed"
      >
        {viewMode === "raw" ? (
          <pre className="whitespace-pre-wrap break-words text-[var(--soft-fg)]">{rawText}</pre>
        ) : (
          <JsonNode
            value={data}
            depth={0}
            search={search}
            expandAllState={expandAllState}
          />
        )}
      </div>
    </div>
  );
}
