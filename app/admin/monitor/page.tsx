'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Activity,
  Server,
  Layers,
  Globe,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Play,
  ExternalLink,
  ShieldCheck,
  Database,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import { SYSTEM_INVENTORY, type InventoryItem, type RouteGroup } from '@/lib/system-inventory';

type ServiceCheck = {
  id: string;
  name: string;
  status: 'ok' | 'warn' | 'error';
  latencyMs: number;
  detail: string;
};

type MonitorResponse = {
  checkedAt: string;
  runtime: {
    nodeVersion: string;
    nodeEnv: string;
    region: string;
    framework: string;
  };
  services: ServiceCheck[];
};

type ProbeResult = {
  status: number;
  ok: boolean;
  latencyMs: number;
};

type TabKey = 'health' | 'inventory' | 'architecture';

const GROUP_LABELS: Record<RouteGroup, string> = {
  public_page: 'หน้าบ้าน (Public Pages)',
  admin_page: 'หน้าหลังบ้าน (Admin CMS)',
  public_api: 'Public APIs',
  admin_api: 'Admin APIs',
};

async function runGetProbe(path: string): Promise<ProbeResult> {
  const start = performance.now();
  try {
    const res = await fetch(path, { method: 'GET', cache: 'no-store' });
    return { status: res.status, ok: res.ok, latencyMs: Math.round(performance.now() - start) };
  } catch {
    return { status: 0, ok: false, latencyMs: Math.round(performance.now() - start) };
  }
}

export default function AdminMonitorPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('health');
  const [monitor, setMonitor] = useState<MonitorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [groupFilter, setGroupFilter] = useState<RouteGroup | 'all'>('all');
  const [probes, setProbes] = useState<Record<string, ProbeResult>>({});
  const [probingAll, setProbingAll] = useState(false);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/monitor');
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      setMonitor((await res.json()) as MonitorResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => { void loadHealth(); }, 0);
    return () => window.clearTimeout(id);
  }, [loadHealth]);

  const probeOne = async (item: InventoryItem) => {
    if (!item.testableGet) return;
    const result = await runGetProbe(item.path);
    setProbes((prev) => ({
      ...prev,
      [item.path]: result,
    }));
  };

  const probeFiltered = async () => {
    const targets = filteredInventory.filter((i) => i.testableGet);
    setProbingAll(true);
    try {
      // Probe in batches of 5 to avoid flooding the browser or rate limiter
      for (let i = 0; i < targets.length; i += 5) {
        await Promise.all(targets.slice(i, i + 5).map((item) => probeOne(item)));
      }
    } finally {
      setProbingAll(false);
    }
  };

  const filteredInventory =
    groupFilter === 'all'
      ? SYSTEM_INVENTORY
      : SYSTEM_INVENTORY.filter((item) => item.group === groupFilter);

  const counts = {
    total: SYSTEM_INVENTORY.length,
    public_page: SYSTEM_INVENTORY.filter((i) => i.group === 'public_page').length,
    admin_page: SYSTEM_INVENTORY.filter((i) => i.group === 'admin_page').length,
    public_api: SYSTEM_INVENTORY.filter((i) => i.group === 'public_api').length,
    admin_api: SYSTEM_INVENTORY.filter((i) => i.group === 'admin_api').length,
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-10 space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--color-border)] pb-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.35em] text-accent mb-2">
            System Diagnostics &amp; Architecture
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-light text-primary flex items-center gap-3">
            <Activity className="w-7 h-7 text-namtan-primary" />
            <span>System Monitor &amp; Route Map</span>
          </h1>
          <p className="text-sm text-muted mt-1.5">
            ตรวจสอบสถานะระบบหลังบ้าน โครงสร้างสถาปัตยกรรม และทดสอบการทำงานของทุกหน้าและ API
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadHealth()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-panel border border-[var(--color-border)] text-xs font-semibold text-primary hover:border-namtan-primary transition-colors disabled:opacity-50 w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>รีเฟรช Health Check</span>
        </button>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-panel border border-[var(--color-border)] rounded-2xl w-fit">
        {[
          { id: 'health' as const, label: 'Health Check & Services', icon: Server },
          { id: 'inventory' as const, label: `All Pages & APIs (${counts.total})`, icon: Globe },
          { id: 'architecture' as const, label: 'Architecture & Data Flow', icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                active
                  ? 'bg-deep-dark text-white shadow-md'
                  : 'text-muted hover:text-primary hover:bg-surface/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-namtan-primary' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: HEALTH CHECK ───────────────────────────────────────────── */}
      {activeTab === 'health' && (
        <div className="space-y-6">
          {error && (
            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-sm text-red-400 flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {monitor && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatTile icon={Cpu} label="Framework" value="Next 16 + React 19" sub={monitor.runtime.framework} />
              <StatTile icon={Server} label="Node / Env" value={monitor.runtime.nodeVersion} sub={`ENV: ${monitor.runtime.nodeEnv}`} />
              <StatTile icon={Globe} label="Region" value={monitor.runtime.region} sub={`Checked: ${new Date(monitor.checkedAt).toLocaleTimeString('th-TH')}`} />
              <StatTile icon={Layers} label="Total Endpoints" value={`${counts.total} Routes`} sub={`${counts.public_page + counts.admin_page} Pages · ${counts.public_api + counts.admin_api} APIs`} />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loading && !monitor ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-28 rounded-2xl bg-surface border border-[var(--color-border)] animate-pulse" />
              ))
            ) : (
              monitor?.services.map((svc) => (
                <div
                  key={svc.id}
                  className="bg-surface border border-[var(--color-border)] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-primary">{svc.name}</span>
                    {svc.status === 'ok' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-namtan-primary/15 text-namtan-primary">
                        <CheckCircle2 className="w-3 h-3" /> OK
                      </span>
                    ) : svc.status === 'warn' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-film-primary/15 text-film-primary">
                        <AlertTriangle className="w-3 h-3" /> WARN
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-red-500/15 text-red-400">
                        <XCircle className="w-3 h-3" /> ERROR
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">{svc.detail}</p>
                  <p className="text-[11px] font-mono tabular-nums text-muted/80">Latency: {svc.latencyMs} ms</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: INVENTORY & LIVE PROBE ─────────────────────────────────── */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'all', label: `ทั้งหมด (${counts.total})` },
                  { id: 'public_page', label: `Public Pages (${counts.public_page})` },
                  { id: 'admin_page', label: `Admin Pages (${counts.admin_page})` },
                  { id: 'public_api', label: `Public APIs (${counts.public_api})` },
                  { id: 'admin_api', label: `Admin APIs (${counts.admin_api})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGroupFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    groupFilter === f.id
                      ? 'bg-namtan-primary text-deep-dark border-namtan-primary font-semibold'
                      : 'bg-surface border-[var(--color-border)] text-muted hover:text-primary'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void probeFiltered()}
              disabled={probingAll}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-nf-gradient text-deep-dark text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Play className={`w-3.5 h-3.5 ${probingAll ? 'animate-pulse' : ''}`} />
              <span>{probingAll ? 'กำลังทดสอบ GET...' : 'ทดสอบทั้งหมด (Live GET Probe)'}</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[var(--color-border)] bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="bg-panel border-b border-[var(--color-border)] text-muted uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">หมวดหมู่</th>
                  <th className="px-4 py-3">Route / Endpoint</th>
                  <th className="px-4 py-3">สิทธิ์</th>
                  <th className="px-4 py-3">หน้าที่</th>
                  <th className="px-4 py-3">สถานะทดสอบ</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]/60">
                {filteredInventory.map((item) => {
                  const probe = probes[item.path];
                  const isPage = item.group === 'public_page' || item.group === 'admin_page';
                  return (
                    <tr key={`${item.group}-${item.path}`} className="hover:bg-panel/40 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-muted">{GROUP_LABELS[item.group]}</td>
                      <td className="px-4 py-3 font-mono text-primary whitespace-nowrap">{item.path}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-panel border border-[var(--color-border)] text-[10px]">
                          {item.auth}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted">{item.description}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono tabular-nums">
                        {probe ? (
                          <span className={probe.ok ? 'text-namtan-primary' : 'text-red-400'}>
                            {probe.status || 'ERR'} · {probe.latencyMs}ms
                          </span>
                        ) : (
                          <span className="text-muted/50">{item.testableGet ? 'ยังไม่ทดสอบ' : 'Write/POST'}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {item.testableGet && (
                            <button
                              type="button"
                              onClick={() => void probeOne(item)}
                              className="px-2.5 py-1 rounded-lg bg-panel hover:bg-[var(--color-border)] text-[11px] text-primary transition-colors"
                            >
                              Test
                            </button>
                          )}
                          {isPage && (
                            <Link
                              href={item.path}
                              target="_blank"
                              className="p-1 rounded-lg text-muted hover:text-accent transition-colors"
                              title="Open page in new tab"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 3: ARCHITECTURE MAP ───────────────────────────────────────── */}
      {activeTab === 'architecture' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface border border-[var(--color-border)] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg text-primary flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-namtan-primary" />
              <span>Request &amp; Security Pipeline</span>
            </h2>
            <div className="space-y-2.5 text-xs text-muted">
              {[
                { step: '1. Edge Middleware', file: 'middleware.ts', desc: 'Rate Limit (Upstash Fail-Open 1s + 60s Circuit Breaker) · Maintenance Mode · Admin Session Gate · next-intl (th/en)' },
                { step: '2. Server Layout Gate', file: 'app/admin/layout.tsx', desc: 'ตรวจสิทธิ์ Admin/Moderator บน Server ครั้งเดียวด้วย React cache() + 20s TTL Role Cache (ไม่มี Client Waterfall)' },
                { step: '3. Validation & DAL', file: 'lib/validators/ · lib/dal/', desc: 'ตรวจสอบ JSON Payload ด้วย Zod + ค้นหาข้อมูลผ่าน Data Access Layer + Magic Bytes สำหรับอัปโหลดรูป' },
                { step: '4. Database & RLS', file: 'supabase/migration_security_rls_2026.sql', desc: 'PostgreSQL RLS ป้องกัน PII (ซ่อน email/last_login) + Trigger ป้องกันแก้ role/points + Atomic Likes' },
              ].map((s) => (
                <div key={s.step} className="p-3.5 rounded-xl bg-panel border border-[var(--color-border)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-primary">{s.step}</span>
                    <span className="font-mono text-[10px] text-accent">{s.file}</span>
                  </div>
                  <p>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-[var(--color-border)] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg text-primary flex items-center gap-2">
              <Database className="w-5 h-5 text-film-primary" />
              <span>4-Pillar Domain &amp; Data Flow</span>
            </h2>
            <div className="space-y-3 text-xs text-muted">
              <div className="p-3.5 rounded-xl bg-panel border border-[var(--color-border)]">
                <p className="font-semibold text-primary mb-1">ศูนย์กลาง: 2 ศิลปิน + 1 มาสคอต</p>
                <p>ข้อมูลทุกตารางผูกกับ <code className="text-primary">namtan</code>, <code className="text-primary">film</code>, และ <code className="text-primary">luna / lunar</code></p>
              </div>
              <div className="p-3.5 rounded-xl bg-panel border border-[var(--color-border)] space-y-1.5">
                <p className="font-semibold text-primary">ตารางหลักและความเชื่อมโยงอัตโนมัติ</p>
                <ul className="space-y-1">
                  <li className="flex items-center gap-1.5"><ArrowRight className="w-3 h-3 text-accent shrink-0" /> <span><b>content_items</b> (series, film, variety, music, commercial) → แสดงที่ <code>/works</code></span></li>
                  <li className="flex items-center gap-1.5"><ArrowRight className="w-3 h-3 text-accent shrink-0" /> <span><b>brand_collaborations</b> ↔ เชื่อม <code>brand_collab_id</code> กับ content &amp; media</span></li>
                  <li className="flex items-center gap-1.5"><ArrowRight className="w-3 h-3 text-accent shrink-0" /> <span><b>Schedule Aggregator</b> รวม <code>content_items</code> + <code>fashion_events</code> + <code>awards</code> + <code>media_events</code> อัตโนมัติ</span></li>
                  <li className="flex items-center gap-1.5"><ArrowRight className="w-3 h-3 text-accent shrink-0" /> <span><b>artist_follower_snapshots</b> + <b>ig_posts</b> → คำนวณกราฟและ EMV ใน <code>/stats</code></span></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Server;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="bg-surface border border-[var(--color-border)] rounded-2xl p-4 space-y-1.5">
      <div className="flex items-center justify-between text-muted">
        <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
        <Icon className="w-4 h-4 text-accent" />
      </div>
      <div className="text-lg font-display font-medium text-primary truncate">{value}</div>
      <div className="text-[11px] text-muted truncate">{sub}</div>
    </div>
  );
}
