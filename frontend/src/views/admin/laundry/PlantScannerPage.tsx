import React, { useEffect, useState } from "react";
import {
  ScanBarcode,
  Truck,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { laundryApi } from "api/laundryApi";

const PLANT_STATIONS = [
  { code: "SORTED", label: "Sorting" },
  { code: "PRE_SPOTTING", label: "Pre-Spotting" },
  { code: "WASHING", label: "Washing" },
  { code: "DRY_CLEANING", label: "Dry Cleaning" },
  { code: "DRYING", label: "Drying" },
  { code: "FINISHING", label: "Finishing / Press" },
  { code: "FINISHED", label: "Finished" },
  { code: "QC_PASSED", label: "QC Passed" },
  { code: "QC_FAILED", label: "QC Failed (Loop Back)" },
];

export default function PlantScannerPage() {
  const [tab, setTab] = useState<"scanner" | "manifests" | "aging">("scanner");
  const [barcode, setBarcode] = useState("");
  const [station, setStation] = useState("SORTED");
  const [reasonCode, setReasonCode] = useState("");
  const [scanLog, setScanLog] = useState<any[]>([]);

  const [manifests, setManifests] = useState<any[]>([]);
  const [aging, setAging] = useState<any>({
    days_30_plus: [],
    days_60_plus: [],
    days_90_plus: [],
  });

  useEffect(() => {
    if (tab === "manifests") {
      laundryApi.listManifests().then(setManifests).catch(() => {});
    } else if (tab === "aging") {
      laundryApi.getUnclaimedAging().then(setAging).catch(() => {});
    }
  }, [tab]);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcode.trim()) return;
    try {
      const res = await laundryApi.scanItem({
        barcode: barcode.trim(),
        to_status: station,
        station,
        reason_code: reasonCode,
      });
      toast.success(`${res.barcode}: ${res.from_status} → ${res.to_status}`);
      setScanLog((prev) => [{ ...res, ts: new Date().toLocaleTimeString() }, ...prev]);
      setBarcode("");
      setReasonCode("");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Scan transition rejected");
    }
  };

  const handleReceiveManifest = async (id: number) => {
    try {
      await laundryApi.receiveManifest(id);
      toast.success("Manifest verified at Central Plant (Zero transit loss)");
      const updated = await laundryApi.listManifests();
      setManifests(updated);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to receive manifest");
    }
  };

  return (
    <div className="min-h-[calc(100vh-88px)] bg-slate-50/80 p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Plant Floor Operations, Manifests & Aging
          </h1>
          <p className="text-xs text-slate-500">
            Scan garment tags across plant stations, verify Hub-and-Spoke manifests, and monitor 30/60/90-day unclaimed orders
          </p>
        </div>

        <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1">
          {[
            { id: "scanner", label: "Plant Scanner", icon: ScanBarcode },
            { id: "manifests", label: "Hub Manifests", icon: Truck },
            { id: "aging", label: "Unclaimed Aging", icon: Clock },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === t.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "scanner" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form
            onSubmit={handleScan}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="mb-4 text-sm font-bold text-slate-900">
              Select Target Station & Scan Tag
            </h2>

            <div className="mb-4 grid grid-cols-2 gap-2">
              {PLANT_STATIONS.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => setStation(st.code)}
                  className={`rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all ${
                    station === st.code
                      ? st.code === "QC_FAILED"
                        ? "bg-red-600 text-white"
                        : "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {station === "QC_FAILED" && (
              <div className="mb-4">
                <label className="mb-1 block text-xs font-bold text-red-700">
                  Rejection Reason Code (Required)
                </label>
                <input
                  type="text"
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  placeholder="e.g. STAIN_REMAINS, PRESS_CREASE"
                  className="w-full rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div className="mb-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Garment Tag Barcode / QR
              </label>
              <input
                type="text"
                autoFocus
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Scan e.g. LD-2026-1540-01-03"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
            >
              <ScanBarcode className="h-4 w-4" /> Record Station Scan
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Live Station Audit Stream
            </h2>
            {scanLog.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-400">
                Scans recorded in this session will appear here with full transition audit trail.
              </p>
            ) : (
              <div className="space-y-2">
                {scanLog.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {s.to_status === "QC_FAILED" ? (
                        <XCircle className="h-4 w-4 text-red-500" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                      <span className="font-mono font-bold text-slate-900">{s.barcode}</span>
                      <span className="text-slate-500">{s.from_status}</span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      <span className="font-bold text-indigo-700">{s.to_status}</span>
                    </div>
                    <span className="text-slate-400">{s.ts}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "manifests" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-900">
            Hub-and-Spoke Transfer Manifests
          </h2>
          <div className="space-y-2">
            {manifests.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No transfer manifests found.
              </p>
            ) : (
              manifests.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-xs"
                >
                  <div>
                    <p className="font-mono font-bold text-slate-900">
                      {m.transfer_number}
                    </p>
                    <p className="text-slate-500">
                      {m.from_warehouse?.warehouse_name} → {m.to_warehouse?.warehouse_name} •{" "}
                      {m.total_quantity} items
                    </p>
                  </div>
                  {m.posted_status === "posted" ? (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-700">
                      AT_PLANT (Verified)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleReceiveManifest(m.id)}
                      className="rounded-xl bg-indigo-600 px-3 py-1.5 font-bold text-white"
                    >
                      Verify Arrival at Plant
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "aging" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { title: "30–59 Days Unclaimed", items: aging.days_30_plus || [], color: "amber" },
            { title: "60–89 Days Unclaimed", items: aging.days_60_plus || [], color: "orange" },
            { title: "90+ Days Unclaimed", items: aging.days_90_plus || [], color: "red" },
          ].map((bucket) => (
            <div
              key={bucket.title}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{bucket.title}</h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                  {bucket.items.length}
                </span>
              </div>
              <div className="space-y-2">
                {bucket.items.map((o: any) => (
                  <div
                    key={o.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>{o.order_number}</span>
                      <span>{o.days_unclaimed}d</span>
                    </div>
                    <p className="text-slate-600">{o.customer?.customer_name}</p>
                    <p className="text-[11px] text-slate-400">
                      Rack: {o.rack_location || "N/A"} • LKR{" "}
                      {Number(o.total_amount).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

