import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Zap,
  Plus,
  Minus,
  Trash2,
  User,
  Printer,
  Tag,
  CheckCircle2,
  Sparkles,
  CreditCard,
  Banknote,
  QrCode,
  Clock,
  AlertTriangle,
  Building2,
  Menu,
  LogOut,
  Users,
  UserCheck,
  LayoutDashboard,
  ScanBarcode,
  ClipboardList,
  Receipt,
  Shirt,
  ChevronRight,
  LayoutGrid,
  List,
  Grid2x2,
  Waves,
  Flame,
  Layers,
  FlaskConical,
  BedDouble,
  Footprints,
  Wallet,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "auth/AuthContext";
import { getIndustryBranding, normalizeIndustry } from "config/industryNavigation";
import {
  laundryApi,
  POSCatalogItem,
  POSCustomer,
  POSWarehouse,
} from "api/laundryApi";

import { Button } from "components/ui/button";
import { Card } from "components/ui/card";
import { Badge } from "components/ui/badge";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import { Separator } from "components/ui/separator";
import { ScrollArea } from "components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "components/ui/tabs";
import { DatePicker } from "components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "components/ui/sheet";

interface CartLine {
  uid: string;
  product: POSCatalogItem;
  quantity: number;
  garment_type: string;
  color: string;
  brand: string;
  damage_notes: string;
  stain_notes: string;
}

function getServiceVisual(name: string, category: string) {
  const s = `${name} ${category}`.toLowerCase();
  if (s.includes("carpet") || s.includes("curtain")) {
    return { Icon: Layers, bg: "bg-amber-50", text: "text-amber-600" };
  }
  if (s.includes("duvet") || s.includes("comforter") || s.includes("bed")) {
    return { Icon: BedDouble, bg: "bg-sky-50", text: "text-sky-600" };
  }
  if (s.includes("shoe") || s.includes("sneaker")) {
    return { Icon: Footprints, bg: "bg-orange-50", text: "text-orange-600" };
  }
  if (s.includes("solvent") || s.includes("detergent") || s.includes("stain")) {
    return { Icon: FlaskConical, bg: "bg-emerald-50", text: "text-emerald-600" };
  }
  if (s.includes("steam") || s.includes("press") || s.includes("iron")) {
    return { Icon: Flame, bg: "bg-rose-50", text: "text-rose-600" };
  }
  if (s.includes("wash") || s.includes("fold")) {
    return { Icon: Waves, bg: "bg-cyan-50", text: "text-cyan-600" };
  }
  if (s.includes("polybag") || s.includes("hanger") || s.includes("pack")) {
    return { Icon: Package, bg: "bg-slate-100", text: "text-slate-600" };
  }
  if (s.includes("dry clean") || s.includes("suit") || s.includes("shirt") || s.includes("saree") || s.includes("gown") || s.includes("blazer")) {
    return { Icon: Shirt, bg: "bg-indigo-50", text: "text-indigo-600" };
  }
  return { Icon: Sparkles, bg: "bg-violet-50", text: "text-violet-600" };
}

export default function KovaPosPage() {
  const navigate = useNavigate();
  const { company, user, activeBranch, branches, switchActiveBranch } = useAuth();
  const industry = company?.industry || user?.industry;
  const industryKey = normalizeIndustry(industry);
  const branding = getIndustryBranding(industry);
  const isLaundry = industryKey === "laundry";

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<POSCatalogItem[]>([]);
  const [customers, setCustomers] = useState<POSCustomer[]>([]);
  const [warehouses, setWarehouses] = useState<POSWarehouse[]>([]);

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [catalogView, setCatalogView] = useState<"card" | "list" | "tile">("card");

  // Walk-in vs Loyal/B2B Customer Mode
  const [customerMode, setCustomerMode] = useState<"walkin" | "loyal">("walkin");
  const [walkinName, setWalkinName] = useState("");
  const [walkinPhone, setWalkinPhone] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number>(0);

  const [express, setExpress] = useState(false);
  const [orderNotes, setOrderNotes] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });

  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMode, setPaymentMode] = useState<
    "PAID" | "PARTIAL_ADVANCE" | "PAY_ON_PICKUP" | "B2B_CREDIT"
  >(isLaundry ? "PAY_ON_PICKUP" : "PAID");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [advanceAmount, setAdvanceAmount] = useState<string>("");
  const [discount, setDiscount] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  const [inspectLineUid, setInspectLineUid] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<any | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const data = await laundryApi.getPOSCatalog();
        if (!mounted) return;
        setProducts(data.products || []);
        setCustomers(data.customers || []);
        setWarehouses(data.warehouses || []);
        if (data.customers?.length > 0) {
          setSelectedCustomerId(data.customers[0].id);
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.error || "Failed to load POS catalog");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [company?.id, activeBranch?.id]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category_name || "General"));
    return ["ALL", ...Array.from(set).slice(0, 5)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.toLowerCase().trim();
    return products.filter((p) => {
      const matchCat = activeCategory === "ALL" || p.category_name === activeCategory;
      const matchSearch =
        !q ||
        p.product_name.toLowerCase().includes(q) ||
        p.product_code.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, activeCategory, search]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.toLowerCase().trim();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.customer_name.toLowerCase().includes(q) ||
        c.customer_code.toLowerCase().includes(q) ||
        (c.primary_contact_number || "").includes(q)
    );
  }, [customers, customerSearch]);

  // Map product_id -> total quantity in cart for live card badges
  const cartQtyByProduct = useMemo(() => {
    const map: Record<number, number> = {};
    cart.forEach((l) => {
      map[l.product.id] = (map[l.product.id] || 0) + l.quantity;
    });
    return map;
  }, [cart]);

  // Clicking a product increments quantity on the existing uninspected line
  const addToCart = (product: POSCatalogItem) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (l) =>
          l.product.id === product.id &&
          !l.color &&
          !l.brand &&
          !l.damage_notes &&
          !l.stain_notes
      );
      if (existingIdx !== -1) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          uid: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          product,
          quantity: 1,
          garment_type: product.product_name,
          color: "",
          brand: "",
          damage_notes: "",
          stain_notes: "",
        },
      ];
    });
  };

  const updateCartLine = (uid: string, patch: Partial<CartLine>) => {
    setCart((prev) => prev.map((l) => (l.uid === uid ? { ...l, ...patch } : l)));
  };

  const removeCartLine = (uid: string) => {
    setCart((prev) => prev.filter((l) => l.uid !== uid));
  };

  const multiplier = express ? 1.5 : 1.0;
  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, l) => sum + l.product.price * multiplier * l.quantity,
        0
      ),
    [cart, multiplier]
  );
  const totalCount = useMemo(
    () => cart.reduce((sum, l) => sum + l.quantity, 0),
    [cart]
  );
  const grandTotal = Math.max(0, subtotal - discount);

  const inspectingLine = cart.find((l) => l.uid === inspectLineUid) || null;
  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId);

  const handleCheckout = async () => {
    const effectiveCustomerId = selectedCustomerId || customers[0]?.id;
    if (!effectiveCustomerId) {
      toast.error("No customer record available");
      return;
    }
    if (cart.length === 0) {
      toast.error("Add at least one item to the ticket");
      return;
    }

    const walkinPart =
      customerMode === "walkin" && (walkinName || walkinPhone)
        ? `Walk-in: ${walkinName || "Guest"} ${walkinPhone ? `(${walkinPhone})` : ""}`
        : "";
    const combinedNotes = [walkinPart, orderNotes.trim()].filter(Boolean).join(" | ") || undefined;

    try {
      setSubmitting(true);
      const res = await laundryApi.createPOSOrder({
        customer_id: effectiveCustomerId,
        branch_id: activeBranch?.id,
        warehouse_id: warehouses[0]?.id,
        due_date: dueDate,
        express,
        payment_mode: paymentMode,
        payment_method: paymentMethod,
        advance_amount:
          paymentMode === "PARTIAL_ADVANCE" ? Number(advanceAmount) || 0 : 0,
        discount,
        notes: combinedNotes,
        items: cart.map((l) => ({
          product_id: l.product.id,
          quantity: l.quantity,
          unit_price: l.product.price,
          garment_type: l.garment_type,
          color: l.color,
          brand: l.brand,
          damage_notes: l.damage_notes,
          stain_notes: l.stain_notes,
          pricing_unit: l.product.unit_code,
        })),
      });

      toast.success(
        `Order ${res?.order?.sales_order_number || ""} created with ${
          res?.tags?.length || cart.length
        } tag(s)`
      );
      setCompletedReceipt({
        ...res,
        customerDisplay:
          customerMode === "walkin"
            ? walkinName || "Walk-in Guest"
            : selectedCustomer?.customer_name,
        express,
        paymentMode,
        grandTotal,
      });
      setCart([]);
      setDiscount(0);
      setAdvanceAmount("");
      setWalkinName("");
      setWalkinPhone("");
      setOrderNotes("");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to complete order");
    } finally {
      setSubmitting(false);
    }
  };

  const quickNavLinks = [
    { label: "Operations Dashboard", path: "/invoice-center/dashboard", icon: LayoutDashboard },
    { label: "Laundry Orders Tracker", path: "/laundry/orders", icon: ClipboardList },
    { label: "Plant Floor Scanner", path: "/laundry/plant-scanner", icon: ScanBarcode },
    { label: "Bills & Invoices", path: "/invoice-center/sales-invoices", icon: Receipt },
    { label: "Services & Supplies", path: "/inventory/products", icon: Shirt },
  ];

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50/90 text-slate-900">
      {/* Top POS Header Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
        <div className="flex items-center gap-3">
          {/* Slide-over Sidebar Drawer Trigger */}
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-100"
                aria-label="Open Navigation Sidebar"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-white p-0">
              <SheetHeader className="border-b border-slate-100 px-5 py-4 text-left">
                <SheetTitle className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <span className="truncate">
                    {company?.company_name || branding.brandTitle}
                  </span>
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-1 p-3">
                <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Quick Navigation
                </p>
                {quickNavLinks.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      navigate(item.path);
                    }}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
                  >
                    <span className="flex items-center gap-2.5">
                      <item.icon className="h-4 w-4 text-slate-400" />
                      {item.label}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                  </button>
                ))}
                <Separator className="my-2" />
                <button
                  type="button"
                  onClick={() => navigate("/invoice-center/dashboard")}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Exit Fullscreen POS
                </button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-slate-900">
                  {branding.posTitle}
                </h1>
                <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50">
                  {company?.company_name || branding.brandTitle}
                </Badge>
              </div>
              <p className="hidden text-xs text-slate-500 sm:block">
                {branding.posSubtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {branches.length > 0 && (
            <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
              <Building2 className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={activeBranch?.id || ""}
                onChange={(e) => switchActiveBranch(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
              >
                {branches.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.branch_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isLaundry && (
            <Button
              type="button"
              variant={express ? "default" : "outline"}
              size="sm"
              onClick={() => {
                const next = !express;
                setExpress(next);
                const d = new Date();
                d.setDate(d.getDate() + (next ? 0 : 2));
                setDueDate(d.toISOString().slice(0, 10));
              }}
              className={
                express
                  ? "rounded-xl bg-amber-500 text-white hover:bg-amber-600"
                  : "rounded-xl border-slate-200 text-slate-700"
              }
            >
              <Zap className="mr-1.5 h-3.5 w-3.5" />
              {express ? "Express 1.5x Active" : "Express Same-Day"}
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate("/invoice-center/dashboard")}
            className="rounded-xl text-slate-600 hover:bg-slate-100"
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Exit POS
          </Button>
        </div>
      </header>

      {/* Main Split-Pane Workspace (Left Scrollable, Right Fixed) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-hidden p-4 lg:grid-cols-12 lg:p-5">
        {/* LEFT: Fixed Search/Categories + Scrollable Service Grid */}
        <div className="flex min-h-0 flex-col gap-4 lg:col-span-7 xl:col-span-8">
          <Card className="shrink-0 border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="relative mb-3">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isLaundry
                    ? "Search dry-cleaning, wash & fold, carpet, or item code..."
                    : "Search product name, SKU, or scan barcode..."
                }
                className="h-10 rounded-xl border-slate-200 bg-slate-50/70 pl-10 text-sm focus-visible:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const vis = getServiceVisual(cat, cat);
                  const CatIcon = cat === "ALL" ? LayoutGrid : vis.Icon;
                  return (
                    <Button
                      key={cat}
                      type="button"
                      size="sm"
                      variant={activeCategory === cat ? "default" : "secondary"}
                      onClick={() => setActiveCategory(cat)}
                      className={
                        activeCategory === cat
                          ? "h-8 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white hover:bg-slate-800"
                          : "h-8 rounded-lg bg-slate-100 px-3 text-xs font-medium text-slate-600 hover:bg-slate-200"
                      }
                    >
                      <CatIcon className="mr-1.5 h-3.5 w-3.5" />
                      {cat === "ALL" ? "All Services" : cat}
                    </Button>
                  );
                })}
              </div>

              <Tabs
                value={catalogView}
                onValueChange={(v) => setCatalogView(v as "card" | "list" | "tile")}
              >
                <TabsList className="h-8 rounded-lg bg-slate-100 p-0.5">
                  <TabsTrigger value="card" className="h-7 rounded-md px-2 text-[11px] gap-1">
                    <LayoutGrid className="h-3 w-3" /> Card
                  </TabsTrigger>
                  <TabsTrigger value="list" className="h-7 rounded-md px-2 text-[11px] gap-1">
                    <List className="h-3 w-3" /> List
                  </TabsTrigger>
                  <TabsTrigger value="tile" className="h-7 rounded-md px-2 text-[11px] gap-1">
                    <Grid2x2 className="h-3 w-3" /> Tile
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </Card>

          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : catalogView === "list" ? (
            <Card className="divide-y divide-slate-100 overflow-hidden border-slate-200/80 bg-white shadow-xs">
              {filteredProducts.map((item) => {
                const displayPrice = item.price * multiplier;
                const qtyInCart = cartQtyByProduct[item.id] || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addToCart(item)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Badge variant="secondary" className="rounded-md bg-slate-100 text-[10px] font-semibold text-slate-600">
                        {item.unit_code || "PCS"}
                      </Badge>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {item.product_name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {item.product_code} • {item.category_name}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {qtyInCart > 0 && (
                        <Badge className="bg-indigo-600 text-white">{qtyInCart} in ticket</Badge>
                      )}
                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        LKR {displayPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Plus className="h-4 w-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </Card>
          ) : catalogView === "tile" ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filteredProducts.map((item) => {
                const displayPrice = item.price * multiplier;
                const qtyInCart = cartQtyByProduct[item.id] || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addToCart(item)}
                    className={`relative flex flex-col justify-between rounded-xl border bg-white p-3 text-left transition-all hover:shadow-sm ${
                      qtyInCart > 0 ? "border-indigo-500 bg-indigo-50/20" : "border-slate-200/80"
                    }`}
                  >
                    {qtyInCart > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                        {qtyInCart}
                      </span>
                    )}
                    <p className="line-clamp-2 text-xs font-semibold text-slate-800">
                      {item.product_name}
                    </p>
                    <p className="mt-2 text-xs font-bold tabular-nums text-indigo-700">
                      LKR {displayPrice.toLocaleString()}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((item) => {
                const displayPrice = item.price * multiplier;
                const qtyInCart = cartQtyByProduct[item.id] || 0;
                const vis = getServiceVisual(item.product_name, item.category_name);
                const SvcIcon = vis.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addToCart(item)}
                    className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      qtyInCart > 0
                        ? "border-indigo-500 ring-1 ring-indigo-500/20"
                        : "border-slate-200/80 hover:border-indigo-300"
                    }`}
                  >
                    {qtyInCart > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-bold text-white shadow-sm">
                        {qtyInCart}
                      </span>
                    )}

                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${vis.bg} ${vis.text}`}>
                          <SvcIcon className="h-4.5 w-4.5" />
                        </div>
                        <Badge
                          variant="secondary"
                          className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                        >
                          {item.unit_code || "PCS"}
                        </Badge>
                      </div>
                      <p className="line-clamp-2 text-sm font-semibold leading-snug text-slate-800 group-hover:text-indigo-700">
                        {item.product_name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{item.product_code}</p>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        LKR {displayPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                        <Plus className="h-4 w-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          </div>
        </div>

        {/* RIGHT: Fixed Walk-in / Loyal Customer & Ticket Settlement */}
        <Card className="flex h-full min-h-0 flex-col overflow-hidden border-slate-200/80 bg-white shadow-sm lg:col-span-5 xl:col-span-4">
          {/* Customer Type Switcher (Walk-in vs Loyal / B2B) */}
          <div className="border-b border-slate-100 p-4">
            <Tabs
              value={customerMode}
              onValueChange={(v) => setCustomerMode(v as "walkin" | "loyal")}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 rounded-xl bg-slate-100 p-1">
                <TabsTrigger
                  value="walkin"
                  className="flex items-center gap-1.5 rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  <User className="h-3.5 w-3.5" />
                  Walk-in Guest
                </TabsTrigger>
                <TabsTrigger
                  value="loyal"
                  className="flex items-center gap-1.5 rounded-lg text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-indigo-700 data-[state=active]:shadow-xs"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Loyal / B2B
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {customerMode === "walkin" ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Input
                  value={walkinName}
                  onChange={(e) => setWalkinName(e.target.value)}
                  placeholder="Guest name (optional)"
                  className="h-9 rounded-xl border-slate-200 text-xs"
                />
                <Input
                  value={walkinPhone}
                  onChange={(e) => setWalkinPhone(e.target.value)}
                  placeholder="Phone for SMS alert"
                  className="h-9 rounded-xl border-slate-200 text-xs"
                />
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Filter loyal or B2B customers..."
                    className="h-8 rounded-lg border-slate-200 pl-8 text-xs"
                  />
                </div>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(Number(e.target.value))}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                >
                  {filteredCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.customer_name} ({c.customer_code})
                    </option>
                  ))}
                </select>
                {selectedCustomer && (
                  <div className="flex items-center justify-between rounded-lg bg-indigo-50/70 px-3 py-1.5 text-[11px] text-indigo-800">
                    <span className="font-medium">
                      Type: {selectedCustomer.customer_type || "Loyal"}
                    </span>
                    <span className="font-semibold tabular-nums">
                      Credit Limit: LKR{" "}
                      {Number(selectedCustomer.credit_limit || 0).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            )}

            {isLaundry && (
              <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Clock className="h-3.5 w-3.5" /> Promised Due Date
                  </span>
                  <DatePicker
                    value={dueDate}
                    onChange={setDueDate}
                    clearable={false}
                    aria-label="Promised Due Date"
                    triggerClassName="h-8 w-[150px] rounded-lg border-slate-200 bg-white text-xs font-medium"
                  />
                </div>
                <Input
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Order remark / delivery instruction (optional)"
                  className="h-8 rounded-lg border-slate-200 text-xs"
                />
              </div>
            )}
          </div>

          {/* Cart Items */}
          <ScrollArea className="min-h-0 flex-1 p-4">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Tag className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  No items in ticket
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Click any service card on the left to add or increment count
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {cart.map((line, idx) => (
                  <div
                    key={line.uid}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 transition-colors hover:bg-white"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="secondary"
                            className="h-5 rounded-md bg-indigo-50 px-1.5 text-[10px] font-bold text-indigo-700"
                          >
                            #{idx + 1}
                          </Badge>
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {line.product.product_name}
                          </p>
                        </div>
                        {(line.color || line.stain_notes || line.damage_notes) && (
                          <p className="mt-1 text-[11px] font-medium text-amber-700">
                            {[line.color, line.brand, line.stain_notes, line.damage_notes]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartLine(line.uid)}
                        className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            line.quantity <= 1
                              ? removeCartLine(line.uid)
                              : updateCartLine(line.uid, {
                                  quantity: line.quantity - 1,
                                })
                          }
                          className="h-7 w-7 rounded-lg border-slate-200 bg-white"
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <input
                          type="number"
                          step="0.5"
                          min="0.1"
                          value={line.quantity}
                          onChange={(e) =>
                            updateCartLine(line.uid, {
                              quantity: Math.max(0.1, Number(e.target.value) || 1),
                            })
                          }
                          className="h-7 w-12 rounded-lg border border-slate-200 bg-white text-center text-xs font-semibold tabular-nums text-slate-800"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() =>
                            updateCartLine(line.uid, { quantity: line.quantity + 1 })
                          }
                          className="h-7 w-7 rounded-lg border-slate-200 bg-white"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>

                        {isLaundry && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setInspectLineUid(line.uid)}
                            className="ml-1 h-7 rounded-lg bg-indigo-50 px-2.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            Inspect
                          </Button>
                        )}
                      </div>

                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        LKR{" "}
                        {(line.product.price * multiplier * line.quantity).toLocaleString(
                          undefined,
                          { minimumFractionDigits: 2 }
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Settlement Terminal */}
          <div className="border-t border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-3 grid grid-cols-2 gap-1.5">
              {(
                [
                  ["PAID", "Pay Now", CheckCircle2],
                  ["PARTIAL_ADVANCE", "Partial Advance", Wallet],
                  ["PAY_ON_PICKUP", "Pay on Pickup", Clock],
                  ["B2B_CREDIT", "B2B Credit", Building2],
                ] as const
              ).map(([mode, label, ModeIcon]) => (
                <Button
                  key={mode}
                  type="button"
                  size="sm"
                  variant={paymentMode === mode ? "default" : "outline"}
                  onClick={() => setPaymentMode(mode)}
                  className={
                    paymentMode === mode
                      ? "h-8 rounded-lg bg-slate-900 text-xs font-semibold text-white"
                      : "h-8 rounded-lg border-slate-200 bg-white text-xs font-medium text-slate-600"
                  }
                >
                  <ModeIcon className="mr-1.5 h-3.5 w-3.5" />
                  {label}
                </Button>
              ))}
            </div>

            {paymentMode === "PARTIAL_ADVANCE" && (
              <div className="mb-3">
                <Input
                  type="number"
                  placeholder="Advance Amount (LKR)"
                  value={advanceAmount}
                  onChange={(e) => setAdvanceAmount(e.target.value)}
                  className="h-9 rounded-xl bg-white text-sm font-semibold tabular-nums"
                />
              </div>
            )}

            {(paymentMode === "PAID" || paymentMode === "PARTIAL_ADVANCE") && (
              <div className="mb-3 flex gap-1.5">
                {[
                  { id: "cash", label: "Cash", icon: Banknote },
                  { id: "card", label: "Card", icon: CreditCard },
                  { id: "bank_transfer", label: "Bank / QR", icon: QrCode },
                ].map((m) => (
                  <Button
                    key={m.id}
                    type="button"
                    size="sm"
                    variant={paymentMethod === m.id ? "default" : "outline"}
                    onClick={() => setPaymentMethod(m.id)}
                    className={
                      paymentMethod === m.id
                        ? "h-8 flex-1 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
                        : "h-8 flex-1 rounded-lg border-slate-200 bg-white text-xs font-medium text-slate-600"
                    }
                  >
                    <m.icon className="mr-1 h-3.5 w-3.5" />
                    {m.label}
                  </Button>
                ))}
              </div>
            )}

            <div className="mb-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal ({totalCount} item{totalCount === 1 ? "" : "s"})</span>
                <span className="font-medium tabular-nums">
                  LKR {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900">
                <span>Total Due</span>
                <span className="tabular-nums">
                  LKR {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <Button
              type="button"
              disabled={submitting || cart.length === 0}
              onClick={handleCheckout}
              className="h-11 w-full rounded-xl bg-indigo-600 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              {submitting
                ? "Processing..."
                : isLaundry
                ? "Create Order & Print Garment Tags"
                : "Complete Sale & Print Receipt"}
            </Button>
          </div>
        </Card>
      </div>

      {/* Garment Inspection Dialog */}
      <Dialog open={!!inspectingLine} onOpenChange={(open) => !open && setInspectLineUid(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Garment Inspection — {inspectingLine?.product.product_name}
            </DialogTitle>
          </DialogHeader>
          {inspectingLine && (
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Color</Label>
                  <Input
                    value={inspectingLine.color}
                    onChange={(e) =>
                      updateCartLine(inspectingLine.uid, { color: e.target.value })
                    }
                    placeholder="e.g. Navy Blue"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Brand</Label>
                  <Input
                    value={inspectingLine.brand}
                    onChange={(e) =>
                      updateCartLine(inspectingLine.uid, { brand: e.target.value })
                    }
                    placeholder="e.g. Zara / Raymond"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Pre-Existing Stains</Label>
                <Input
                  value={inspectingLine.stain_notes}
                  onChange={(e) =>
                    updateCartLine(inspectingLine.uid, { stain_notes: e.target.value })
                  }
                  placeholder="e.g. Coffee spill on left cuff"
                />
              </div>
              <div className="space-y-1">
                <Label className="flex items-center gap-1 text-xs text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> Pre-Existing Damage
                </Label>
                <Input
                  value={inspectingLine.damage_notes}
                  onChange={(e) =>
                    updateCartLine(inspectingLine.uid, { damage_notes: e.target.value })
                  }
                  placeholder="e.g. Loose top button"
                  className="border-amber-200 bg-amber-50/40"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" onClick={() => setInspectLineUid(null)}>
              Save Inspection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Printable Tag & Receipt Dialog */}
      <Dialog
        open={!!completedReceipt}
        onOpenChange={(open) => !open && setCompletedReceipt(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              Order {completedReceipt?.order?.sales_order_number} Confirmed
            </DialogTitle>
          </DialogHeader>

          {completedReceipt && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{completedReceipt.customerDisplay}</span>
                  <span className="tabular-nums">
                    LKR {completedReceipt.grandTotal?.toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-slate-500">
                  Payment: {completedReceipt.paymentMode} •{" "}
                  {completedReceipt.express ? "EXPRESS PRIORITY" : "Standard"}
                </p>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Generated Garment Tags (50×25mm)
                </p>
                <div className="max-h-56 space-y-2 overflow-y-auto">
                  {(completedReceipt.tags || []).map((t: any) => (
                    <div
                      key={t.barcode}
                      className="flex items-center justify-between rounded-xl border border-dashed border-slate-300 bg-white p-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{t.barcode}</p>
                        <p className="text-[11px] text-slate-500">{t.tag_label}</p>
                      </div>
                      <Badge variant="secondary" className="bg-indigo-50 text-indigo-700">
                        {t.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-4 w-4" /> Print Tags & Receipt
            </Button>
            <Button type="button" onClick={() => setCompletedReceipt(null)}>
              New Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
