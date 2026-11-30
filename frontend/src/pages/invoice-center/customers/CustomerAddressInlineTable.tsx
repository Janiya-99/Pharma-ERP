import React, { useState } from "react";
import { invoiceCenterApi } from "../../../api/invoiceCenterApi";
import {
  AddressTypeBadge,
  DefaultAddressBadge,
} from "../../../components/invoice-center";
import CustomerAddressModal from "./CustomerAddressModal";
import PermissionGuard from "../../../auth/PermissionGuard";
import { Plus, Edit, Trash2, MapPin } from "lucide-react";
import { confirmAction, notifyError } from "../../../utils/alerts";

interface Address {
  id: number;
  address_title?: string;
  address_type: string;
  street_address?: string;
  address_line_1?: string;
  address_line_2?: string;
  city: string;
  state_province?: string;
  district?: string;
  province?: string;
  postal_code?: string;
  country: string;
  is_default?: boolean;
  is_default_billing?: boolean;
  is_default_shipping?: boolean;
  status?: string;
}

interface CustomerAddressInlineTableProps {
  customerId: number | string;
  addresses?: Address[];
  onRefresh: () => void;
}

const CustomerAddressInlineTable: React.FC<CustomerAddressInlineTableProps> = ({
  customerId,
  addresses = [],
  onRefresh,
}) => {
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    address: Address | null;
  }>({
    isOpen: false,
    address: null,
  });

  const handleDelete = async (addressId: number, title: string) => {
    if (!(await confirmAction({ title: "Confirm Action", text: `Are you sure you want to delete address "${title}"?`, confirmText: "Yes, Continue", variant: "danger" })))
      return;
    try {
      await invoiceCenterApi.deleteCustomerAddress(customerId, addressId);
      onRefresh();
    } catch (err) {
      console.error("Delete address error:", err);
      notifyError("Failed to delete address.");
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm  ">
      <div className="flex items-center justify-between border-b border-gray-100 p-5 ">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-brand-500" />
          <h3 className="text-lg font-bold text-navy-900 ">
            Customer Addresses
          </h3>
        </div>
        <PermissionGuard permission="invoice_center.customer.update">
          <button
            onClick={() => setModalState({ isOpen: true, address: null })}
            className="flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-600 transition-all hover:bg-brand-100   "
          >
            <Plus className="h-4 w-4" /> Add Address
          </button>
        </PermissionGuard>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-400 ">
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Address</th>
              <th className="px-4 py-3">City / State</th>
              <th className="px-4 py-3">Defaults</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm ">
            {addresses.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-8 text-center text-gray-500 "
                >
                  No branch or delivery addresses registered.
                </td>
              </tr>
            ) : (
              addresses.map((addr) => (
                <tr
                  key={addr.id}
                  className="transition-colors hover:bg-gray-50/80 "
                >
                  <td className="px-4 py-3 font-bold text-navy-900 ">
                    {addr.address_title || `${addr.address_type ? addr.address_type.charAt(0).toUpperCase() + addr.address_type.slice(1) : "Site"} Address`}
                  </td>
                  <td className="px-4 py-3">
                    <AddressTypeBadge type={addr.address_type} />
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-gray-600 ">
                    {addr.address_line_1 || addr.street_address || "-"}
                  </td>
                  <td className="px-4 py-3 text-gray-600 ">
                    {addr.city || "-"}{" "}
                    {addr.province || addr.state_province ? `(${addr.province || addr.state_province})` : ""}
                  </td>
                  <td className="px-4 py-3">
                    <DefaultAddressBadge
                      isDefaultBilling={Boolean(addr.is_default_billing || (addr.is_default && addr.address_type === "billing"))}
                      isDefaultShipping={Boolean(addr.is_default_shipping || (addr.is_default && addr.address_type !== "billing"))}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <PermissionGuard permission="invoice_center.customer.update">
                        <button
                          onClick={() =>
                            setModalState({ isOpen: true, address: addr })
                          }
                          className="rounded-lg p-1.5 text-indigo-600 transition-colors hover:bg-indigo-50 "
                          title="Edit Address"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() =>
                            handleDelete(addr.id, addr.address_title)
                          }
                          className="text-rose-600 hover:bg-rose-50 rounded-lg p-1.5 transition-colors "
                          title="Delete Address"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </PermissionGuard>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <CustomerAddressModal
        isOpen={modalState.isOpen}
        customerId={customerId}
        address={modalState.address}
        onClose={() => setModalState({ isOpen: false, address: null })}
        onSuccess={onRefresh}
      />
    </div>
  );
};

export default CustomerAddressInlineTable;
