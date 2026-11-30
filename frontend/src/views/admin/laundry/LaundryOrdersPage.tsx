import React, { useEffect, useState } from "react";
import {
  Search,
  Zap,
  PackageCheck,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Banknote,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  List,
  Grid2x2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { laundryApi } from "api/laundryApi";

import { Button } from "components/ui/button";
import { Card } from "components/ui/card";
import { Badge } from "components/ui/badge";
import { Input } from "components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "components/ui/dialog";

export default function LaundryOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [expressOnly, setExpressOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"card" | "list" | "tile">("card");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [rackModalOrder, setRackModalOrder] = useState<any | null>(null);
  const [rackInput, setRackInput] = useState("Rack A - Hook 14");

  const [pickupModalOrder, setPickupModalOrder] = useState<any | null>(null);
  const [payMethod, setPayMethod] = useState("cash");
  const [payAmount, setPayAmount] = useState("");

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await laundryApi.listOrders({
        status: statusFilter,
        search,
        express: expressOnly,
      });
      setOrders(data);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter, expressOnly]);

  const handlePack = async (orderId: number) => {
    try {
      await laundryApi.packOrder(orderId, "ASM-BIN-01");
      toast.success("Order packed! All items passed QC gate.");
      loadOrders();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Strict Assembly Gate blocked packing");
    }
  };

  const handleAssignRack = async () => {
    if (!rackModalOrder) return;
    try {
      await laundryApi.assignRack(rackModalOrder.id, rackInput, true);
      toast.success(`Racked at ${rackInput}. Customer pickup alert triggered!`);
      setRackModalOrder(null);
      loadOrders();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to assign rack");
    }
  };

  const handlePickup = async () => {
    if (!pickupModalOrder) return;
    try {
      await laundryApi.pickupSettle(pickupModalOrder.id, {
        payment_method: payMethod,
        amount_paid: Number(payAmount) || 0,
      });
      toast.success("Order settled & delivered!");
      setPickupModalOrder(null);
      loadOrders();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to settle order");
    }
  };

  const statusFilters = [
    "ALL",
    "RECEIVED",
    "IN_TRANSIT_TO_PLANT",
    "AT_PLANT",
    "PARTIALLY_ASSEMBLED",
    "PACKED",
    "READY_FOR_PICKUP",
    "DELIVERED",
  ];

  const renderActionBtn = (ord: any, compact = false) => {
    if (
      ord.order_status !== "PACKED" &&
      ord.order_status !== "READY_FOR_PICKUP" &&
      ord.order_status !== "DELIVERED"
    ) {
      return (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => handlePack(ord.id)}
          className="h-8 rounded-lg border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
        >
          <PackageCheck className="mr-1.5 h-3.5 w-3.5" />
          {compact ? "Pack" : "Pack (Gate)"}
        </Button>
      );
    }
    if (
      ord.order_status === "PACKED" ||
      ord.order_status === "PARTIALLY_ASSEMBLED"
    ) {
      return (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setRackModalOrder(ord);
            setRackInput(ord.meta?.rack_location || "Rack A - Hook 14");
          }}
          className="h-8 rounded-lg border-emerald-200 bg-emerald-50/70 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          <MapPin className="mr-1.5 h-3.5 w-3.5" />
          Assign Rack
        </Button>
      );
    }
    if (ord.order_status === "READY_FOR_PICKUP") {
      return (
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setPickupModalOrder(ord);
            setPayAmount(String(ord.balance_amount || 0));
          }}
          className="h-8 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Banknote className="mr-1.5 h-3.5 w-3.5" />
          {compact ? "Settle" : "Pickup & Settle"}
        </Button>
      );
    }
    return (
      <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">
        <CheckCircle2 className="mr-1 h-3 w-3" /> Delivered
      </Badge>
    );
  };

  return (
    <div className="min-h-[calc(100vh-88px)] bg-slate-50/80 p-4 md:p-6">
      {/* Title Card + View Switcher */}
      <Card className="mb-5 flex flex-row flex-wrap items-center justify-between gap-3 border-slate-200/80 bg-white px-5 py-4 shadow-xs">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Laundry Orders
          </h1>
          <p className="text-xs text-slate-500">
            Dual-level order & garment tracking across plant stations, assembly gate, and rack pickup
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Card / List / Tile View Switcher */}
          <Tabs
            value={viewMode}
            onValueChange={(v) => setViewMode(v as "card" | "list" | "tile")}
          >
            <TabsList className="h-9 rounded-xl bg-slate-100 p-1">
              <TabsTrigger value="card" className="h-7 rounded-lg px-2.5 text-xs gap-1.5">
                <LayoutGrid className="h-3.5 w-3.5" /> Card
              </TabsTrigger>
              <TabsTrigger value="list" className="h-7 rounded-lg px-2.5 text-xs gap-1.5">
                <List className="h-3.5 w-3.5" /> List
              </TabsTrigger>
              <TabsTrigger value="tile" className="h-7 rounded-lg px-2.5 text-xs gap-1.5">
                <Grid2x2 className="h-3.5 w-3.5" /> Tile
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            type="button"
            size="sm"
            variant={expressOnly ? "default" : "outline"}
            onClick={() => setExpressOnly(!expressOnly)}
            className={
              expressOnly
                ? "h-9 rounded-xl bg-amber-500 text-xs font-semibold text-white hover:bg-amber-600"
                : "h-9 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700"
            }
          >
            <Zap className="mr-1.5 h-3.5 w-3.5" />
            Express Only
          </Button>
        </div>
      </Card>

      {/* Search & Status Pills */}
      <Card className="mb-5 border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="mb-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadOrders()}
              placeholder="Search Order #, Rack #, or Customer..."
              className="h-9 rounded-xl border-slate-200 bg-slate-50/70 pl-10 text-sm"
            />
          </div>
          <Button type="button" size="sm" onClick={loadOrders} className="h-9 rounded-xl px-4">
            Search
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {statusFilters.map((st) => (
            <Button
              key={st}
              type="button"
              size="sm"
              variant={statusFilter === st ? "default" : "secondary"}
              onClick={() => setStatusFilter(st)}
              className={
                statusFilter === st
                  ? "h-7 rounded-lg bg-slate-900 px-2.5 text-[11px] font-semibold text-white"
                  : "h-7 rounded-lg bg-slate-100 px-2.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200"
              }
            >
              {st.replaceAll("_", " ")}
            </Button>
          ))}
        </div>
      </Card>

      {/* Content Views */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : viewMode === "card" ? (
        /* CARD VIEW (3-column modern shadcn Cards) */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((ord) => {
            const pct = ord.item_count
              ? Math.round((ord.qc_passed_count / ord.item_count) * 100)
              : 0;
            const isExpanded = expandedId === ord.id;
            return (
              <Card
                key={ord.id}
                className={`flex flex-col justify-between border bg-white p-4 shadow-xs transition-all hover:shadow-md ${
                  ord.express ? "border-amber-300 ring-1 ring-amber-200" : "border-slate-200/80"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {ord.order_number}
                        </span>
                        {ord.express && (
                          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-[10px]">
                            <Zap className="mr-0.5 h-3 w-3" /> EXPRESS
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {ord.customer?.customer_name}
                      </p>
                    </div>
                    <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                      {ord.order_status.replaceAll("_", " ")}
                    </Badge>
                  </div>

                  {/* QC Progress Bar */}
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-medium text-slate-500">
                      <span>QC Progress ({ord.qc_passed_count}/{ord.item_count} items)</span>
                      <span className="tabular-nums font-semibold text-slate-700">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    {ord.meta?.rack_location ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <MapPin className="h-3.5 w-3.5" /> {ord.meta.rack_location}
                      </span>
                    ) : (
                      <span className="text-slate-400">No rack assigned</span>
                    )}
                    <span className="font-bold tabular-nums text-slate-900">
                      Bal: LKR {Number(ord.balance_amount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setExpandedId(isExpanded ? null : ord.id)}
                    className="h-8 px-2 text-xs text-slate-600"
                  >
                    {isExpanded ? <ChevronUp className="mr-1 h-3.5 w-3.5" /> : <ChevronDown className="mr-1 h-3.5 w-3.5" />}
                    Garments ({ord.item_count})
                  </Button>
                  {renderActionBtn(ord)}
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                    {(ord.items || []).map((it: any) => (
                      <div
                        key={it.barcode}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">{it.barcode}</p>
                          <p className="truncate text-slate-500">
                            {it.product_name || it.meta?.garment_type}
                          </p>
                        </div>
                        <Badge
                          variant="secondary"
                          className={
                            it.status === "QC_FAILED"
                              ? "bg-red-100 text-red-700"
                              : it.status === "QC_PASSED" || it.status === "DELIVERED"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-700"
                          }
                        >
                          {it.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : viewMode === "tile" ? (
        /* TILE VIEW (Compact 4-column high-density tiles) */
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {orders.map((ord) => (
            <Card
              key={ord.id}
              className={`flex flex-col justify-between border bg-white p-3.5 shadow-xs transition-all hover:shadow-md ${
                ord.express ? "border-amber-300 bg-amber-50/20" : "border-slate-200/80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-bold text-slate-900">
                    {ord.order_number}
                  </span>
                  {ord.express && <Zap className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
                </div>
                <p className="mt-1 truncate text-[11px] font-medium text-slate-500">
                  {ord.customer?.customer_name}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <Badge variant="secondary" className="bg-indigo-50 px-1.5 py-0 text-[10px] text-indigo-700">
                    {ord.qc_passed_count}/{ord.item_count} QC
                  </Badge>
                  <span className="font-bold tabular-nums text-slate-800">
                    {Number(ord.total_amount || 0).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="truncate text-[10px] font-medium text-slate-400">
                  {ord.order_status.replaceAll("_", " ")}
                </span>
                {renderActionBtn(ord, true)}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        /* LIST VIEW (Clean structured table rows) */
        <Card className="overflow-hidden border-slate-200/80 bg-white shadow-xs">
          <div className="divide-y divide-slate-100">
            {orders.map((ord) => {
              const isExpanded = expandedId === ord.id;
              return (
                <div key={ord.id} className={ord.express ? "bg-amber-50/30" : ""}>
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setExpandedId(isExpanded ? null : ord.id)}
                        className="h-7 w-7 rounded-lg text-slate-500"
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{ord.order_number}</span>
                          {ord.express && (
                            <Badge className="bg-amber-100 text-amber-800 text-[10px]">EXPRESS</Badge>
                          )}
                          <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 text-[10px]">
                            {ord.order_status}
                          </Badge>
                          {ord.meta?.rack_location && (
                            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 text-[10px]">
                              {ord.meta.rack_location}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {ord.customer?.customer_name} • {ord.qc_passed_count}/{ord.item_count} QC • Balance: LKR{" "}
                          {Number(ord.balance_amount || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {renderActionBtn(ord)}
                  </div>

                  {isExpanded && (
                    <div className="grid grid-cols-1 gap-2 border-t border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
                      {(ord.items || []).map((it: any) => (
                        <div
                          key={it.barcode}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{it.barcode}</p>
                            <p className="text-slate-500">{it.product_name || it.meta?.garment_type}</p>
                            {it.is_blocked && (
                              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-600">
                                <AlertCircle className="h-3 w-3" /> {it.block_reason}
                              </p>
                            )}
                          </div>
                          <Badge variant="secondary">{it.status}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Rack Assignment Dialog */}
      <Dialog open={!!rackModalOrder} onOpenChange={(o) => !o && setRackModalOrder(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Assign Rack — {rackModalOrder?.order_number}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-slate-500">
            Sets order to READY_FOR_PICKUP and triggers SMS/WhatsApp alert.
          </p>
          <Input value={rackInput} onChange={(e) => setRackInput(e.target.value)} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRackModalOrder(null)}>
              Cancel
            </Button>
            <Button type="button" className="bg-emerald-600 hover:bg-emerald-700" onClick={handleAssignRack}>
              Confirm & Alert
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pickup Settlement Dialog */}
      <Dialog open={!!pickupModalOrder} onOpenChange={(o) => !o && setPickupModalOrder(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Pickup & Settlement — {pickupModalOrder?.order_number}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="h-9 w-full rounded-xl border border-slate-200 px-3 text-sm"
            >
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank / QR</option>
            </select>
            <Input
              type="number"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="Amount Collected"
              className="font-semibold tabular-nums"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPickupModalOrder(null)}>
              Cancel
            </Button>
            <Button type="button" className="bg-emerald-600 hover:bg-emerald-700" onClick={handlePickup}>
              Collect & Deliver
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
