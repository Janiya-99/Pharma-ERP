import apiClient from "./client";

export interface POSCatalogItem {
  id: number;
  product_code: string;
  product_name: string;
  product_type: string;
  category_name: string;
  unit_code: string;
  unit_name: string;
  price: number;
}

export interface POSCustomer {
  id: number;
  customer_code: string;
  customer_name: string;
  customer_type: string;
  primary_contact_number?: string;
  email?: string;
  credit_limit?: number;
  current_balance?: number;
}

export interface POSWarehouse {
  id: number;
  branch_id: number;
  warehouse_code: string;
  warehouse_name: string;
  warehouse_type: string;
}

export interface POSCatalogResponse {
  products: POSCatalogItem[];
  customers: POSCustomer[];
  warehouses: POSWarehouse[];
  locations: any[];
}

export interface POSOrderItemPayload {
  product_id: number;
  quantity: number;
  unit_price: number;
  garment_type?: string;
  color?: string;
  brand?: string;
  damage_notes?: string;
  stain_notes?: string;
  photo_url?: string;
  pricing_unit?: string;
}

export interface CreatePOSOrderPayload {
  customer_id: number;
  branch_id?: number;
  warehouse_id?: number;
  due_date?: string;
  express: boolean;
  payment_mode: "PAID" | "PARTIAL_ADVANCE" | "PAY_ON_PICKUP" | "B2B_CREDIT";
  payment_method?: string;
  advance_amount?: number;
  discount?: number;
  tax_rate?: number;
  notes?: string;
  items: POSOrderItemPayload[];
}

export const laundryApi = {
  getPOSCatalog: async (): Promise<POSCatalogResponse> => {
    const res = await apiClient.get("/laundry/pos/catalog");
    return res.data?.data || res.data;
  },

  createPOSOrder: async (payload: CreatePOSOrderPayload) => {
    const res = await apiClient.post("/laundry/pos/orders", payload);
    return res.data?.data || res.data;
  },

  listOrders: async (params?: { status?: string; search?: string; express?: boolean }) => {
    const res = await apiClient.get("/laundry/orders", { params });
    return res.data?.data || [];
  },

  scanItem: async (payload: {
    barcode: string;
    to_status: string;
    station?: string;
    reason_code?: string;
    notes?: string;
  }) => {
    const res = await apiClient.post("/laundry/scan", payload);
    return res.data?.data || res.data;
  },

  packOrder: async (orderId: number, assemblySlot: string) => {
    const res = await apiClient.post(`/laundry/orders/${orderId}/pack`, {
      assembly_slot: assemblySlot,
    });
    return res.data?.data || res.data;
  },

  assignRack: async (orderId: number, rackLocation: string, sendAlert = true) => {
    const res = await apiClient.post(`/laundry/orders/${orderId}/rack`, {
      rack_location: rackLocation,
      send_alert: sendAlert,
    });
    return res.data?.data || res.data;
  },

  pickupSettle: async (
    orderId: number,
    payload: { payment_method: string; amount_paid: number; reference?: string }
  ) => {
    const res = await apiClient.post(`/laundry/orders/${orderId}/pickup`, payload);
    return res.data?.data || res.data;
  },

  listManifests: async () => {
    const res = await apiClient.get("/laundry/manifests");
    return res.data?.data || [];
  },

  createManifest: async (payload: {
    from_warehouse_id: number;
    to_warehouse_id: number;
    order_ids: number[];
    driver_notes?: string;
  }) => {
    const res = await apiClient.post("/laundry/manifests", payload);
    return res.data?.data || res.data;
  },

  receiveManifest: async (manifestId: number) => {
    const res = await apiClient.post(`/laundry/manifests/${manifestId}/receive`);
    return res.data?.data || res.data;
  },

  getUnclaimedAging: async () => {
    const res = await apiClient.get("/laundry/aging");
    return res.data?.data || { days_30_plus: [], days_60_plus: [], days_90_plus: [] };
  },

  listRacks: async () => {
    const res = await apiClient.get("/laundry/racks");
    return res.data?.data || [];
  },
};

