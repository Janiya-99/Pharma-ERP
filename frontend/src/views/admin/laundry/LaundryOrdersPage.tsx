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
  Columns3,
  MessageSquare,
  Tag,
  Truck,
  ShieldCheck,
  Wallet,
  Calendar,
  StickyNote,
  Plus,
  Phone,
  Star,
  Paperclip,
  MoreVertical,
} from "lucide-react";
import { toast } from "sonner";
import { laundryApi } from "api/laundryApi";

import { Button } from "components/ui/button";
import { Card } from "components/ui/card";
import { Badge } from "components/ui/badge";
import { Input } from "components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "components/ui/tabs";
import { DatePicker } from "components/ui/date-picker";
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
  const [viewMode, setViewMode] = useState<"kanban" | "card" | "list" | "tile">("kanban");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [dragOrderId, setDragOrderId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const [rackModalOrder, setRackModalOrder] = useState<any | null>(null);
  const [rackInput, setRackInput] = useState("");
  const [racks, setRacks] = useState<any[]>([]);

  const openRackModal = async (ord: any) => {
    setRackModalOrder(ord);
    try {
      const list = await laundryApi.listRacks();
      setRacks(list);
      const firstFree = list.find((r: any) => r.is_free);
      setRackInput(firstFree?.location_code || ord.meta?.rack_location || "");
    } catch {
      setRackInput(ord.meta?.rack_location || "");
    }
  };

  const [pickupModalOrder, setPickupModalOrder] = useState<any | null>(null);
  const [payMethod, setPayMethod] = useState("cash");
  const [payAmount, setPayAmount] = useState("");
  const [detailOrder, setDetailOrder] = useState<any | null>(null);
  const [itemUpdating, setItemUpdating] = useState<string | null>(null);

  const handleAdvanceItemToQC = async (barcode: string, currentStatus: string) => {
    try {
      setItemUpdating(barcode);
      const st = (currentStatus || "").toUpperCase();
      if (st === "QC_FAILED") {
        await laundryApi.scanItem({ barcode, to_status: "FINISHING", station: "FINISHING", reason_code: "REWORK_DONE" });
        await laundryApi.scanItem({ barcode, to_status: "FINISHED", station: "FINISHING" });
        await laundryApi.scanItem({ barcode, to_status: "QC_PASSED", station: "QC" });
      } else if (st === "FINISHED") {
        await laundryApi.scanItem({ barcode, to_status: "QC_PASSED", station: "QC" });
      } else if (st === "FINISHING") {
        await laundryApi.scanItem({ barcode, to_status: "FINISHED", station: "FINISHING" });
        await laundryApi.scanItem({ barcode, to_status: "QC_PASSED", station: "QC" });
      } else if (st === "TAGGED" || st === "AT_PLANT" || st === "IN_TRANSIT_TO_PLANT") {
        if (st === "IN_TRANSIT_TO_PLANT") {
          await laundryApi.scanItem({ barcode, to_status: "AT_PLANT", station: "PLANT" });
        }
        await laundryApi.scanItem({ barcode, to_status: "SORTED", station: "SORTING" });
        await laundryApi.scanItem({ barcode, to_status: "FINISHING", station: "FINISHING" });
        await laundryApi.scanItem({ barcode, to_status: "FINISHED", station: "FINISHING" });
        await laundryApi.scanItem({ barcode, to_status: "QC_PASSED", station: "QC" });
      } else {
        await laundryApi.scanItem({ barcode, to_status: "FINISHING", station: "FINISHING" });
        await laundryApi.scanItem({ barcode, to_status: "FINISHED", station: "FINISHING" });
        await laundryApi.scanItem({ barcode, to_status: "QC_PASSED", station: "QC" });
      }
      toast.success(`${barcode} passed QC!`);
      const fresh = await laundryApi.listOrders({ status: statusFilter, search, express: expressOnly });
      setOrders(fresh);
      const updated = fresh.find((o: any) => o.id === detailOrder?.id);
      if (updated) setDetailOrder(updated);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update garment status");
    } finally {
      setItemUpdating(null);
    }
  };

  // Quick Order Modal State
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickCatalog, setQuickCatalog] = useState<{ products: any[]; customers: any[] }>({
    products: [],
    customers: [],
  });
  const [qCustomerId, setQCustomerId] = useState<number>(0);
  const [qProductId, setQProductId] = useState<number>(0);
  const [qQty, setQQty] = useState<number>(1);
  const [qDueDate, setQDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [qExpress, setQExpress] = useState(false);
  const [qRemark, setQRemark] = useState("");
  const [qSubmitting, setQSubmitting] = useState(false);

  const openQuickOrder = async () => {
    setQuickOpen(true);
    if (quickCatalog.products.length === 0) {
      try {
        const data = await laundryApi.getPOSCatalog();
        setQuickCatalog({ products: data.products || [], customers: data.customers || [] });
        if (data.customers?.[0]) setQCustomerId(data.customers[0].id);
        if (data.products?.[0]) setQProductId(data.products[0].id);
      } catch {
        toast.error("Failed to load services/customers");
      }
    }
  };

  const handleQuickCreate = async () => {
    if (!qCustomerId || !qProductId) {
      toast.error("Select customer and service");
      return;
    }
    const prod = quickCatalog.products.find((p) => p.id === qProductId);
    try {
      setQSubmitting(true);
      const res = await laundryApi.createPOSOrder({
        customer_id: qCustomerId,
        due_date: qDueDate,
        express: qExpress,
        payment_mode: "PAY_ON_PICKUP",
        notes: qRemark.trim() || undefined,
        items: [
          {
            product_id: qProductId,
            quantity: qQty,
            unit_price: prod?.price || 500,
            pricing_unit: prod?.unit_code || "PCS",
          },
        ],
      });
      toast.success(`Quick Order ${res?.order?.sales_order_number || ""} added!`);
      setQuickOpen(false);
      setQRemark("");
      setQQty(1);
      setQExpress(false);
      loadOrders();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to create quick order");
    } finally {
      setQSubmitting(false);
    }
  };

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

  const handleKanbanDrop = async (targetColKey: string) => {
    setDragOverCol(null);
    if (!dragOrderId) return;
    const ord = orders.find((o) => o.id === dragOrderId);
    setDragOrderId(null);
    if (!ord) return;

    if (targetColKey === "packed") {
      await handlePack(ord.id);
    } else if (targetColKey === "pickup") {
      await openRackModal(ord);
    } else if (targetColKey === "delivered") {
      setPickupModalOrder(ord);
      setPayAmount(String(ord.balance_amount || 0));
    } else {
      toast.info("Use Plant Floor Scanner to advance garments through sorting, washing & QC.");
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
          onClick={() => openRackModal(ord)}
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
    <div className="w-full bg-slate-50/80 p-4 md:p-6 pb-4">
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
          {/* Kanban / Card / List / Tile View Switcher */}
          <Tabs
            value={viewMode}
            onValueChange={(v) => setViewMode(v as "kanban" | "card" | "list" | "tile")}
          >
            <TabsList className="h-9 rounded-xl bg-slate-100 p-1">
              <TabsTrigger value="kanban" className="h-7 rounded-lg px-2.5 text-xs gap-1.5">
                <Columns3 className="h-3.5 w-3.5" /> Kanban
              </TabsTrigger>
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

          <Button
            type="button"
            size="sm"
            onClick={openQuickOrder}
            className="h-9 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Quick Order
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
      ) : viewMode === "kanban" ? (
        /* MODERN GRADIENT SUMMARY + WHITE KANBAN BOARD */
        <div className="space-y-5">
          {/* Top 4 Stage Summary Gradient Cards (Reference Style) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Intake & Plant",
                sub: "Tagged & active in wash/press",
                count: orders.filter((o) =>
                  ["RECEIVED", "IN_TRANSIT_TO_PLANT", "AT_PLANT"].includes(o.order_status)
                ).length,
                grad: "from-violet-500 to-purple-500",
                bar: "bg-violet-700/60",
                pct: 65,
              },
              {
                title: "Assembly & QC",
                sub: "Inspecting & uniting garment sets",
                count: orders.filter((o) =>
                  ["PARTIALLY_ASSEMBLED", "PACKED"].includes(o.order_status)
                ).length,
                grad: "from-sky-500 to-blue-500",
                bar: "bg-sky-700/60",
                pct: 48,
              },
              {
                title: "Ready for Pickup",
                sub: "Racked & customer alerted",
                count: orders.filter((o) =>
                  ["READY_FOR_PICKUP", "RACKED_AT_BRANCH"].includes(o.order_status)
                ).length,
                grad: "from-amber-400 to-orange-400",
                bar: "bg-amber-600/60",
                pct: 78,
              },
              {
                title: "Delivered & Closed",
                sub: "Settled & handed over",
                count: orders.filter((o) => o.order_status === "DELIVERED").length,
                grad: "from-pink-500 to-rose-500",
                bar: "bg-rose-700/60",
                pct: 92,
              },
            ].map((s) => (
              <div
                key={s.title}
                className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${s.grad} p-4 text-white shadow-sm`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-full bg-white/25 px-2 text-xs font-bold backdrop-blur-xs">
                    {s.count}
                  </span>
                  <MoreVertical className="h-4 w-4 text-white/70" />
                </div>
                <h3 className="text-sm font-bold tracking-tight">{s.title}</h3>
                <p className="mt-0.5 truncate text-[11px] text-white/85">{s.sub}</p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                  <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${s.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Clean White Kanban Columns with Colored Initials & Drag-and-Drop */}
          <div className="flex gap-4 overflow-x-auto pb-4">
            {[
              {
                key: "intake",
                title: "Intake & Tagged",
                icon: Tag,
                avatarBg: "bg-violet-500",
                statuses: ["RECEIVED"],
              },
              {
                key: "plant",
                title: "At Plant",
                icon: Truck,
                avatarBg: "bg-sky-500",
                statuses: ["IN_TRANSIT_TO_PLANT", "AT_PLANT"],
              },
              {
                key: "assembly",
                title: "Assembly & QC",
                icon: ShieldCheck,
                avatarBg: "bg-amber-500",
                statuses: ["PARTIALLY_ASSEMBLED"],
              },
              {
                key: "packed",
                title: "Packed",
                icon: PackageCheck,
                avatarBg: "bg-indigo-500",
                statuses: ["PACKED"],
              },
              {
                key: "pickup",
                title: "Ready for Pickup",
                icon: MapPin,
                avatarBg: "bg-emerald-500",
                statuses: ["READY_FOR_PICKUP", "RACKED_AT_BRANCH"],
              },
              {
                key: "delivered",
                title: "Delivered",
                icon: CheckCircle2,
                avatarBg: "bg-pink-500",
                statuses: ["DELIVERED"],
              },
            ].map((col) => {
              const colOrders = orders.filter((o) =>
                col.statuses.includes(o.order_status)
              );
              const ColIcon = col.icon;
              return (
                <div
                  key={col.key}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverCol(col.key);
                  }}
                  onDragLeave={() => setDragOverCol(null)}
                  onDrop={() => handleKanbanDrop(col.key)}
                  className={`flex w-80 shrink-0 flex-col rounded-2xl border bg-white p-4 shadow-xs transition-all ${
                    dragOverCol === col.key
                      ? "border-indigo-400 ring-2 ring-indigo-200"
                      : "border-slate-200/80"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ColIcon className="h-4 w-4 text-slate-500" />
                      <h3 className="text-sm font-bold text-slate-900">{col.title}</h3>
                      <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-[11px] font-bold">
                        {colOrders.length}
                      </Badge>
                    </div>
                    <MoreVertical className="h-4 w-4 text-slate-400" />
                  </div>

                  <div className="flex max-h-[62vh] flex-col gap-3 overflow-y-auto pr-1">
                    {colOrders.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                        Drop order here
                      </div>
                    ) : (
                      colOrders.slice(0, 25).map((ord) => {
                        const custName = ord.customer?.customer_name || "Walk-in Guest";
                        const initials = custName
                          .split(" ")
                          .slice(0, 2)
                          .map((w: string) => w[0])
                          .join("")
                          .toUpperCase();
                        return (
                          <div
                            key={ord.id}
                            draggable
                            onClick={() => setDetailOrder(ord)}
                            onDragStart={() => setDragOrderId(ord.id)}
                            onDragEnd={() => {
                              setDragOrderId(null);
                              setDragOverCol(null);
                            }}
                            className={`shrink-0 cursor-pointer rounded-xl border bg-slate-50/70 p-3 transition-all hover:bg-white hover:shadow-sm ${
                              dragOrderId === ord.id ? "opacity-50 ring-2 ring-indigo-400" : ""
                            } ${
                              ord.express ? "border-amber-300 bg-amber-50/30" : "border-slate-200/70"
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-xs ${col.avatarBg}`}
                              >
                                {initials || "WG"}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate text-xs font-bold text-slate-900">
                                    {custName}
                                  </span>
                                  {ord.express && (
                                    <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                                  )}
                                </div>
                                <p className="text-[11px] font-semibold text-indigo-600">
                                  {ord.order_number}
                                </p>
                                {(ord.customer?.primary_contact_number || ord.customer?.phone) && (
                                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                                    <Phone className="h-3 w-3 text-slate-400" />
                                    {ord.customer?.primary_contact_number || ord.customer?.phone}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-slate-400" />
                                {ord.due_date ? String(ord.due_date).slice(0, 10) : String(ord.order_date || "").slice(0, 10)}
                              </span>
                              <span className="font-bold tabular-nums text-slate-900">
                                LKR {Number(ord.total_amount || 0).toLocaleString()}
                              </span>
                            </div>

                            {ord.meta?.notes && (
                              <div className="mt-1.5 flex items-start gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                                <StickyNote className="mt-0.5 h-3 w-3 shrink-0" />
                                <span className="line-clamp-1">{ord.meta.notes}</span>
                              </div>
                            )}

                            {/* Bottom Footer Bar: Garment Count + QC Checks + Action */}
                            <div
                              className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                                  <Paperclip className="h-3 w-3" /> {ord.item_count}
                                </span>
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> {ord.qc_passed_count}/{ord.item_count}
                                </span>
                              </div>
                              {renderActionBtn(ord, true)}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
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

      {/* Rack Assignment Dialog (Free Rack Dropdown) */}
      <Dialog open={!!rackModalOrder} onOpenChange={(o) => !o && setRackModalOrder(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Assign Free Rack — {rackModalOrder?.order_number}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-slate-500">
            Select a free rack from your plant/branch rack locations. Sets order to READY_FOR_PICKUP and triggers SMS/WhatsApp alert.
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Available Racks</span>
              <span className="font-semibold text-emerald-700">
                {racks.filter((r) => r.is_free).length} free / {racks.length} total
              </span>
            </div>
            <select
              value={rackInput}
              onChange={(e) => setRackInput(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              <option value="">-- Select a free rack --</option>
              {racks.map((r) => (
                <option
                  key={r.id}
                  value={r.location_code}
                  disabled={!r.is_free}
                >
                  {r.location_code} — {r.location_name}{" "}
                  {r.is_free ? "(Free)" : `(Occupied by ${r.occupied_by})`}
                </option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRackModalOrder(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!rackInput}
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleAssignRack}
            >
              Assign Rack & Alert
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

      {/* Quick Order Dialog */}
      <Dialog open={quickOpen} onOpenChange={setQuickOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <Plus className="h-4 w-4 text-indigo-600" /> Quick Laundry Order
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Customer</label>
              <select
                value={qCustomerId}
                onChange={(e) => setQCustomerId(Number(e.target.value))}
                className="h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-medium"
              >
                {quickCatalog.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.customer_name} ({c.customer_code})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Service</label>
                <select
                  value={qProductId}
                  onChange={(e) => setQProductId(Number(e.target.value))}
                  className="h-9 w-full rounded-xl border border-slate-200 px-3 text-xs font-medium"
                >
                  {quickCatalog.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.product_name} (LKR {p.price})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Qty / Wt</label>
                <Input
                  type="number"
                  min={1}
                  value={qQty}
                  onChange={(e) => setQQty(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 text-xs font-semibold"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Delivery Date</label>
                <DatePicker
                  value={qDueDate}
                  onChange={setQDueDate}
                  clearable={false}
                  aria-label="Delivery Date"
                  triggerClassName="h-9 w-full rounded-xl border-slate-200 bg-white text-xs font-medium"
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant={qExpress ? "default" : "outline"}
                  onClick={() => setQExpress(!qExpress)}
                  className={`h-9 w-full rounded-xl text-xs font-semibold ${
                    qExpress ? "bg-amber-500 text-white hover:bg-amber-600" : ""
                  }`}
                >
                  <Zap className="mr-1 h-3.5 w-3.5" />
                  {qExpress ? "Express 1.5x" : "Standard"}
                </Button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Remark / Special Notes</label>
              <Input
                value={qRemark}
                onChange={(e) => setQRemark(e.target.value)}
                placeholder="e.g. Fold shirts, heavy starch, call before delivery"
                className="h-9 text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setQuickOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={qSubmitting} onClick={handleQuickCreate}>
              {qSubmitting ? "Creating..." : "Create Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Full Order & Garment Details Dialog */}
      <Dialog open={!!detailOrder} onOpenChange={(o) => !o && setDetailOrder(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2 text-base font-bold">
              <span className="flex items-center gap-2">
                {detailOrder?.order_number}
                {detailOrder?.express && (
                  <Badge className="bg-amber-100 text-amber-800 text-[10px]">EXPRESS</Badge>
                )}
              </span>
              <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 text-xs">
                {detailOrder?.order_status}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          {detailOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-slate-400">Customer</p>
                  <p className="font-semibold text-slate-900">{detailOrder.customer?.customer_name}</p>
                  <p className="text-slate-500">{detailOrder.customer?.primary_contact_number || detailOrder.customer?.phone || "-"}</p>
                </div>
                <div>
                  <p className="text-slate-400">Dates</p>
                  <p className="font-medium text-slate-700">In: {String(detailOrder.order_date || "").slice(0, 10)}</p>
                  <p className="font-semibold text-slate-900">Due: {String(detailOrder.due_date || "").slice(0, 10)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Billing</p>
                  <p className="font-bold text-slate-900">LKR {Number(detailOrder.total_amount || 0).toLocaleString()}</p>
                  <p className="text-slate-600">Bal: LKR {Number(detailOrder.balance_amount || 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-400">Location & QC</p>
                  <p className="font-semibold text-emerald-700">{detailOrder.meta?.rack_location || "Not Racked"}</p>
                  <p className="font-semibold text-indigo-700">{detailOrder.qc_passed_count}/{detailOrder.item_count} QC Passed</p>
                </div>
              </div>

              {detailOrder.meta?.notes && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <StickyNote className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>{detailOrder.meta.notes}</span>
                </div>
              )}

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Garment Items ({detailOrder.item_count})
                </p>
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {(detailOrder.items || []).map((it: any) => {
                    const isPassed = ["QC_PASSED", "PACKED", "RACKED_AT_BRANCH", "DELIVERED"].includes(it.status);
                    return (
                      <div
                        key={it.barcode}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                          it.status === "QC_FAILED" || it.is_blocked
                            ? "border-red-200 bg-red-50/40"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{it.barcode}</span>
                            <Badge
                              variant="secondary"
                              className={
                                it.status === "QC_FAILED"
                                  ? "bg-red-100 text-red-700"
                                  : isPassed
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-slate-100 text-slate-700"
                              }
                            >
                              {it.status}
                            </Badge>
                          </div>
                          <p className="mt-0.5 font-medium text-slate-700">
                            {it.product_name || it.meta?.garment_type} • Qty: {it.quantity} • LKR {Number(it.line_total || 0).toLocaleString()}
                          </p>
                          {(it.meta?.color || it.meta?.brand || it.meta?.stain_notes || it.meta?.damage_notes) && (
                            <p className="text-[11px] text-slate-500">
                              {[it.meta?.color, it.meta?.brand, it.meta?.stain_notes, it.meta?.damage_notes].filter(Boolean).join(" • ")}
                            </p>
                          )}
                          {it.block_reason && (
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-red-600">
                              <AlertCircle className="h-3 w-3" /> Reason: {it.block_reason}
                            </p>
                          )}
                        </div>

                        {!isPassed && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={itemUpdating === it.barcode}
                            onClick={() => handleAdvanceItemToQC(it.barcode, it.status)}
                            className="h-7 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                          >
                            {itemUpdating === it.barcode ? "Updating..." : "Pass QC"}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {detailOrder && renderActionBtn(detailOrder)}
            <Button type="button" variant="outline" onClick={() => setDetailOrder(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
