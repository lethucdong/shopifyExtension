"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  Play,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  API_CATALOG,
  API_VERSIONS,
  ApiKind,
  ApiPreset,
  CatalogCategory,
  PresetParam,
  STORE_PRESETS,
} from "@/data/apiCatalog";
import {
  JsonViewer,
  SoftBadge,
  SoftButton,
  SoftCard,
  SoftInput,
  SoftInset,
  SoftSelect,
} from "@/components/ui/SoftPrimitives";

const CATEGORIES: CatalogCategory[] = [
  "Shopify Payments",
  "Orders & Fulfillment",
  "Transactions & Refunds",
  "Catalog & Customers",
];

function buildRestUrl(
  domain: string,
  version: string,
  endpoint: string,
  params: PresetParam[]
): string {
  const path = endpoint.replace("{version}", version);
  const active = params.filter((p) => p.enabled && p.key.trim() && p.value.trim());
  const qs = active
    .map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join("&");
  return `https://${domain}${path}${qs ? `?${qs}` : ""}`;
}

function buildCodeSnippet(
  lang: "curl" | "js" | "python",
  preset: ApiPreset,
  domain: string,
  version: string,
  apiToken: string,
  params: PresetParam[],
  gqlQuery: string,
  gqlVars: string
): string {
  const url =
    preset.kind === "REST"
      ? buildRestUrl(domain, version, preset.endpoint, params)
      : `https://${domain}${preset.endpoint.replace("{version}", version)}`;

  const tokenTrimmed = apiToken.trim();
  const curlToken = tokenTrimmed || "$SHOPIFY_ADMIN_TOKEN";
  const jsToken = tokenTrimmed ? JSON.stringify(tokenTrimmed) : "process.env.SHOPIFY_ADMIN_TOKEN";
  const pyToken = tokenTrimmed ? JSON.stringify(tokenTrimmed) : 'os.environ["SHOPIFY_ADMIN_TOKEN"]';

  if (preset.kind === "REST") {
    if (lang === "curl") {
      return `curl -X ${preset.method} "${url}" \\\n  -H "X-Shopify-Access-Token: ${curlToken}" \\\n  -H "Content-Type: application/json"`;
    }
    if (lang === "js") {
      return `const res = await fetch("${url}", {\n  method: "${preset.method}",\n  headers: {\n    "X-Shopify-Access-Token": ${jsToken},\n    "Content-Type": "application/json",\n  },\n});\nconst data = await res.json();`;
    }
    return `${tokenTrimmed ? "import requests" : "import os, requests"}\n\nres = requests.get(\n    "${url}",\n    headers={"X-Shopify-Access-Token": ${pyToken}},\n    timeout=15,\n)\nprint(res.json())`;
  }

  let parsedVars: unknown = {};
  try {
    parsedVars = JSON.parse(gqlVars || "{}");
  } catch {
    parsedVars = {};
  }

  if (lang === "curl") {
    return `curl -X POST "${url}" \\\n  -H "X-Shopify-Access-Token: ${curlToken}" \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify({ query: gqlQuery, variables: parsedVars })}'`;
  }
  if (lang === "js") {
    return `const res = await fetch("${url}", {\n  method: "POST",\n  headers: {\n    "X-Shopify-Access-Token": ${jsToken},\n    "Content-Type": "application/json",\n  },\n  body: JSON.stringify({\n    query: \`${gqlQuery}\`,\n    variables: ${JSON.stringify(parsedVars, null, 2)},\n  }),\n});\nconst data = await res.json();`;
  }
  return `${tokenTrimmed ? "import requests" : "import os, requests"}\n\nquery = """${gqlQuery}"""\nvariables = ${JSON.stringify(parsedVars, null, 2)}\n\nres = requests.post(\n    "${url}",\n    headers={"X-Shopify-Access-Token": ${pyToken}},\n    json={"query": query, "variables": variables},\n    timeout=15,\n)\nprint(res.json())`;
}

export function WorkbenchApp() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [storeDomain, setStoreDomain] = useState(STORE_PRESETS[0].domain);
  const [apiToken, setApiToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [apiVersion, setApiVersion] = useState(API_VERSIONS[0].version);

  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"ALL" | ApiKind>("ALL");
  const [selectedId, setSelectedId] = useState(API_CATALOG[0].id);

  // Per-preset editable state
  const [params, setParams] = useState<PresetParam[]>(API_CATALOG[0].params ?? []);
  const [gqlQuery, setGqlQuery] = useState(API_CATALOG[0].graphqlQuery ?? "");
  const [gqlVars, setGqlVars] = useState(API_CATALOG[0].graphqlVariables ?? "{}");
  const [codeLang, setCodeLang] = useState<"curl" | "js" | "python">("curl");

  const [mockOutput, setMockOutput] = useState<unknown>(API_CATALOG[0].mockResponse);
  const [running, setRunning] = useState(false);
  const [latency, setLatency] = useState(112);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const selectedPreset = useMemo(
    () => API_CATALOG.find((item) => item.id === selectedId) ?? API_CATALOG[0],
    [selectedId]
  );

  const versionMeta = API_VERSIONS.find((v) => v.version === apiVersion);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const selectPreset = (preset: ApiPreset) => {
    setSelectedId(preset.id);
    setParams((preset.params ?? []).map((p) => ({ ...p })));
    setGqlQuery(preset.graphqlQuery ?? "");
    setGqlVars(preset.graphqlVariables ?? "{}");
    setMockOutput(preset.mockResponse);
  };

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return API_CATALOG.filter((item) => {
      if (kindFilter !== "ALL" && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.endpoint.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.requiredScopes.some((s) => s.toLowerCase().includes(q)) ||
        (item.params ?? []).some((p) => p.key.toLowerCase().includes(q))
      );
    });
  }, [search, kindFilter]);

  const resolvedEndpoint =
    selectedPreset.kind === "REST"
      ? buildRestUrl(storeDomain, apiVersion, selectedPreset.endpoint, params)
      : `https://${storeDomain}${selectedPreset.endpoint.replace("{version}", apiVersion)}`;

  const snippet = buildCodeSnippet(
    codeLang,
    selectedPreset,
    storeDomain,
    apiVersion,
    apiToken,
    params,
    gqlQuery,
    gqlVars
  );

  const copyText = (text: string, key: string, msg: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setToast(msg);
    setTimeout(() => setCopiedKey(null), 1400);
  };

  const handleRunDemo = () => {
    setRunning(true);
    setTimeout(() => {
      let nextData: unknown = selectedPreset.mockResponse;

      // Light demo filtering so changing params reflects visibly in the mock response
      if (selectedPreset.kind === "REST" && typeof nextData === "object" && nextData !== null) {
        const activeParams = Object.fromEntries(
          params.filter((p) => p.enabled && p.value.trim()).map((p) => [p.key, p.value.trim()])
        );
        const obj = nextData as Record<string, unknown>;
        if (Array.isArray(obj.transactions) && activeParams.payout_id) {
          nextData = {
            transactions: obj.transactions.filter(
              (t) => String((t as Record<string, unknown>).payout_id) === activeParams.payout_id
            ),
          };
        } else if (Array.isArray(obj.payouts) && activeParams.status) {
          nextData = {
            payouts: obj.payouts.filter(
              (p) => String((p as Record<string, unknown>).status) === activeParams.status
            ),
          };
        } else if (Array.isArray(obj.orders) && activeParams.fields) {
          const wanted = activeParams.fields.split(",").map((f) => f.trim());
          nextData = {
            orders: obj.orders.map((o) => {
              const row = o as Record<string, unknown>;
              const projected: Record<string, unknown> = {};
              for (const k of wanted) {
                if (k in row) projected[k] = row[k];
              }
              return projected;
            }),
          };
        }
      }

      setMockOutput(nextData);
      setLatency(88 + Math.floor(Math.random() * 55));
      setRunning(false);
      setToast(`Demo executed: ${selectedPreset.title}`);
    }, 280);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--soft-bg)] text-[var(--soft-fg)]">
      {/* Slim Soft Header */}
      <header className="sticky top-0 z-30 px-4 lg:px-6 pt-4 pb-2 bg-[var(--soft-bg)]/90 backdrop-blur-md">
        <div className="soft-card max-w-[1540px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl soft-btn-primary flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight">
                Shopify API & Query Quick-Reference
              </h1>
              <p className="text-[11px] text-[var(--soft-fg-muted)]">
                Pre-built REST & GraphQL templates + mock responses · Soft UI Demo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SoftSelect
              value={storeDomain}
              onChange={setStoreDomain}
              options={STORE_PRESETS.map((s) => ({
                value: s.domain,
                label: s.label,
              }))}
              className="text-xs py-1.5"
            />
            <div className="relative flex items-center w-56 sm:w-64">
              <KeyRound className="w-3.5 h-3.5 absolute left-3 text-emerald-500 pointer-events-none" />
              <SoftInput
                type={showToken ? "text" : "password"}
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                placeholder="Dán api-token (shpat_...)"
                className="pl-8 pr-8 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                title={showToken ? "Ẩn token" : "Hiện token"}
                className="absolute right-2.5 text-[var(--soft-fg-subtle)] hover:text-[var(--soft-fg)] cursor-pointer"
              >
                {showToken ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            <SoftSelect
              value={apiVersion}
              onChange={setApiVersion}
              options={API_VERSIONS.map((v) => ({
                value: v.version,
                label: `API ${v.label}`,
              }))}
              className="text-xs py-1.5 font-mono"
            />
            {versionMeta?.deprecated && (
              <SoftBadge tone="warning">
                <AlertTriangle className="w-3 h-3" />
                Deprecated
              </SoftBadge>
            )}
            <SoftButton
              size="sm"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              title="Toggle Soft UI Theme"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4 text-indigo-500" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </SoftButton>
          </div>
        </div>
      </header>

      {/* Main 2-Column Workbench */}
      <div className="flex-1 max-w-[1540px] w-full mx-auto px-4 lg:px-6 py-3 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT SIDEBAR: Pre-built APIs & Queries */}
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
          <SoftCard className="p-4 space-y-3.5 max-h-[calc(100vh-120px)] flex flex-col">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--soft-fg-subtle)]" />
              <SoftInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm API, query, scope, param..."
                className="pl-8 text-xs"
              />
            </div>

            <div className="soft-inset-sm p-1 grid grid-cols-3 gap-1">
              {(["ALL", "REST", "GraphQL"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`py-1 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    kindFilter === k
                      ? "soft-btn text-emerald-600 dark:text-emerald-400"
                      : "text-[var(--soft-fg-muted)]"
                  }`}
                >
                  {k === "ALL" ? `All (${API_CATALOG.length})` : k}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {CATEGORIES.map((cat) => {
                const items = filteredCatalog.filter((i) => i.category === cat);
                if (items.length === 0) return null;
                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="px-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--soft-fg-subtle)]">
                      {cat}
                    </div>
                    {items.map((item) => {
                      const active = item.id === selectedPreset.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectPreset(item)}
                          className={`w-full text-left p-2.5 rounded-2xl transition-all cursor-pointer flex items-start gap-2.5 ${
                            active
                              ? "soft-inset ring-2 ring-emerald-500/40"
                              : "hover:bg-slate-500/5"
                          }`}
                        >
                          <span
                            className={`mt-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-extrabold shrink-0 ${
                              item.kind === "GraphQL"
                                ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                                : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            {item.kind === "GraphQL" ? "GQL" : item.method}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold leading-snug truncate">
                              {item.title}
                            </div>
                            <div className="text-[10px] font-mono text-[var(--soft-fg-muted)] truncate mt-0.5">
                              {item.endpoint.replace("/admin/api/{version}", "")}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </SoftCard>
        </aside>

        {/* RIGHT MAIN AREA: Cheat-Sheet + Interactive Params/Query + Mock Output */}
        <main className="lg:col-span-8 xl:col-span-9 space-y-4 min-w-0">
          {/* Quick-Read Doc Cheat Sheet */}
          <SoftCard className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <SoftBadge tone={selectedPreset.kind === "GraphQL" ? "indigo" : "success"}>
                    {selectedPreset.kind === "GraphQL" ? "GraphQL Admin API" : `REST ${selectedPreset.method}`}
                  </SoftBadge>
                  <SoftBadge tone="neutral">{selectedPreset.category}</SoftBadge>
                </div>
                <h2 className="text-lg font-extrabold tracking-tight">
                  {selectedPreset.title}
                </h2>
                <p className="text-xs text-[var(--soft-fg-muted)]">
                  {selectedPreset.summary}
                </p>
              </div>

              <a
                href={selectedPreset.officialDocUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="soft-btn px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                shopify.dev
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Resolved URL Copy Bar */}
            <SoftInset className="flex items-center justify-between gap-2 py-2 px-3">
              <span className="font-mono text-xs truncate text-emerald-700 dark:text-emerald-300">
                {resolvedEndpoint}
              </span>
              <SoftButton
                size="xs"
                onClick={() => copyText(resolvedEndpoint, "url", "Copied endpoint URL")}
              >
                {copiedKey === "url" ? (
                  <Check className="w-3 h-3 text-emerald-500" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                Copy URL
              </SoftButton>
            </SoftInset>

            {/* Scopes + Pagination + Gotchas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <SoftInset className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-[var(--soft-fg-subtle)]">
                  Required OAuth Scopes
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedPreset.requiredScopes.map((scope) => (
                    <SoftBadge key={scope} tone="warning" className="font-mono">
                      {scope}
                    </SoftBadge>
                  ))}
                </div>
              </SoftInset>

              <SoftInset className="space-y-1">
                <div className="text-[10px] font-bold uppercase text-[var(--soft-fg-subtle)]">
                  Pagination Method
                </div>
                <div className="font-semibold leading-relaxed">
                  {selectedPreset.pagination}
                </div>
              </SoftInset>

              <SoftInset className="space-y-1">
                <div className="text-[10px] font-bold uppercase text-[var(--soft-fg-subtle)]">
                  Lưu ý nhanh (đỡ đọc doc)
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[var(--soft-fg-muted)]">
                  {selectedPreset.gotchas.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              </SoftInset>
            </div>
          </SoftCard>

          {/* 2-Column Request/Snippet vs Mock Response */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Request / Params / Code */}
            <SoftCard className="xl:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">
                  {selectedPreset.kind === "REST"
                    ? "Query Parameters (Pre-filled)"
                    : "GraphQL Query & Variables"}
                </h3>
                <SoftButton
                  size="sm"
                  variant={selectedPreset.kind === "GraphQL" ? "indigo" : "primary"}
                  onClick={handleRunDemo}
                  disabled={running}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {running ? "Running..." : "Run Mock Demo"}
                </SoftButton>
              </div>

              {selectedPreset.kind === "REST" ? (
                <div className="soft-inset p-3 space-y-2.5">
                  {params.length === 0 ? (
                    <div className="text-xs text-[var(--soft-fg-muted)] py-3 text-center">
                      Endpoint này không yêu cầu query parameter.
                    </div>
                  ) : (
                    params.map((p, idx) => (
                      <div
                        key={p.key}
                        className="pb-2.5 last:pb-0 border-b last:border-b-0 border-[var(--soft-border-subtle)] space-y-1"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={p.enabled}
                            onChange={(e) =>
                              setParams((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, enabled: e.target.checked } : x
                                )
                              )
                            }
                            className="accent-emerald-600 w-4 h-4 cursor-pointer"
                          />
                          <span className="font-mono text-xs font-bold min-w-[135px]">
                            {p.key}
                          </span>
                          <SoftInput
                            value={p.value}
                            onChange={(e) =>
                              setParams((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, value: e.target.value } : x
                                )
                              )
                            }
                            className="font-mono text-xs py-1"
                          />
                        </div>
                        <div className="pl-6 text-[11px] text-[var(--soft-fg-muted)]">
                          <span className="font-mono text-indigo-600 dark:text-indigo-400 mr-1.5">
                            [{p.type}]
                          </span>
                          {p.note}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    value={gqlQuery}
                    onChange={(e) => setGqlQuery(e.target.value)}
                    rows={11}
                    className="soft-inset w-full p-3 font-mono text-xs leading-relaxed focus:outline-none resize-y"
                  />
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[var(--soft-fg-subtle)] mb-1">
                      Variables JSON
                    </div>
                    <textarea
                      value={gqlVars}
                      onChange={(e) => setGqlVars(e.target.value)}
                      rows={3}
                      className="soft-inset w-full p-2.5 font-mono text-xs focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Ready-to-Copy Code Snippets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: "curl", label: "cURL" },
                        { id: "js", label: "JavaScript" },
                        { id: "python", label: "Python" },
                      ] as const
                    ).map((l) => (
                      <SoftButton
                        key={l.id}
                        size="xs"
                        variant={codeLang === l.id ? "primary" : "default"}
                        onClick={() => setCodeLang(l.id)}
                      >
                        <Code2 className="w-3 h-3" />
                        {l.label}
                      </SoftButton>
                    ))}
                  </div>
                  <SoftButton
                    size="xs"
                    onClick={() =>
                      copyText(snippet, "code", `Copied ${codeLang.toUpperCase()} snippet`)
                    }
                  >
                    {copiedKey === "code" ? (
                      <Check className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    Copy Code
                  </SoftButton>
                </div>
                <pre className="soft-inset p-3 text-[11px] font-mono overflow-x-auto max-h-52">
                  {snippet}
                </pre>
              </div>
            </SoftCard>

            {/* Mock Response + Key Fields Cheat Sheet */}
            <SoftCard className="xl:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold">Mock Response</h3>
                  <SoftBadge tone="success">200 OK</SoftBadge>
                  <span className="text-xs font-mono text-[var(--soft-fg-muted)]">
                    {latency} ms
                  </span>
                </div>
                <span className="text-[11px] text-[var(--soft-fg-muted)]">
                  Sample payload
                </span>
              </div>

              <JsonViewer
                data={mockOutput}
                filename={`${selectedPreset.id}-${apiVersion}.json`}
                maxHeight="360px"
                onNotify={(m) => setToast(m)}
              />

              {/* Key Fields Dictionary */}
              <SoftInset className="p-3 space-y-2">
                <div className="text-[10px] font-bold uppercase text-[var(--soft-fg-subtle)]">
                  Giải thích nhanh các field quan trọng
                </div>
                <div className="space-y-1.5 text-xs">
                  {selectedPreset.keyFields.map((kf) => (
                    <div key={kf.field} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        {kf.field}:
                      </span>
                      <span className="text-[var(--soft-fg-muted)]">{kf.meaning}</span>
                    </div>
                  ))}
                </div>
              </SoftInset>
            </SoftCard>
          </div>
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 soft-card px-4 py-2.5 flex items-center gap-2 border border-emerald-500/35">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span className="text-xs font-bold">{toast}</span>
        </div>
      )}
    </div>
  );
}
