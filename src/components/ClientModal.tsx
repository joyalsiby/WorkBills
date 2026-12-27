import React, { useEffect, useState } from "react";
import { Building2, Save, Star } from "lucide-react";
import { BillingCycle, Client } from "../types";
import { BILLING_CYCLE_OPTIONS } from "../utils/billingDates";
import { deriveClientCode, PAYMENT_TERMS_OPTIONS } from "../utils/invoiceMeta";
import {
  ActionButton,
  OrvenDialog,
  OrvenInput,
  OrvenSelect,
  OrvenSubpanel,
  OrvenSwitch,
} from "./ui/OrvenUI";

const CLIENT_CURRENCY_OPTIONS = [
  { value: "", label: "Use global currency" },
  { value: "$", label: "$ - US Dollar (USD)" },
  { value: "₹", label: "₹ - Indian Rupee (INR)" },
  { value: "€", label: "€ - Euro (EUR)" },
  { value: "£", label: "£ - British Pound (GBP)" },
  { value: "¥", label: "¥ - Japanese Yen (JPY)" },
  { value: "A$", label: "A$ - Australian Dollar" },
  { value: "C$", label: "C$ - Canadian Dollar" },
];

interface ClientModalProps {
  open: boolean;
  onClose: () => void;
  initialClient?: Partial<Client> | null;
  mode?: "create" | "edit";
  showSyncOption?: boolean;
  showDefaultOption?: boolean;
  isCurrentlyDefault?: boolean;
  onSubmit: (
    client: Client,
    options: { makeDefault: boolean; saveToSettings: boolean }
  ) => void | Promise<void>;
}

export const ClientModal: React.FC<ClientModalProps> = ({
  open,
  onClose,
  initialClient,
  mode = "create",
  showSyncOption = false,
  showDefaultOption = true,
  isCurrentlyDefault = false,
  onSubmit,
}) => {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [taxId, setTaxId] = useState("");
  const [defaultCurrencySymbol, setDefaultCurrencySymbol] = useState("");
  const [defaultBillingCycle, setDefaultBillingCycle] = useState<string>("");
  const [defaultPaymentTermsDays, setDefaultPaymentTermsDays] =
    useState<string>("");
  const [notes, setNotes] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [saveToSettings, setSaveToSettings] = useState(true);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initialClient?.name || "");
    setCode(initialClient?.code || "");
    setContactName(initialClient?.contactName || "");
    setEmail(initialClient?.email || "");
    setPhone(initialClient?.phone || "");
    setAddress(initialClient?.address || "");
    setTaxId(initialClient?.taxId || "");
    setDefaultCurrencySymbol(initialClient?.defaultCurrencySymbol || "");
    setDefaultBillingCycle(initialClient?.defaultBillingCycle || "");
    setDefaultPaymentTermsDays(
      initialClient?.defaultPaymentTermsDays !== undefined
        ? String(initialClient.defaultPaymentTermsDays)
        : ""
    );
    setNotes(initialClient?.notes || "");
    setMakeDefault(isCurrentlyDefault);
    setSaveToSettings(true);
    setShowError(false);
  }, [open, initialClient, isCurrentlyDefault]);

  const suggestedCode = deriveClientCode(name);

  const handleSave = () => {
    if (!name.trim()) {
      setShowError(true);
      return;
    }

    const clientData: Client = {
      id: initialClient?.id || crypto.randomUUID(),
      name: name.trim(),
      code: code.trim()
        ? code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8)
        : undefined,
      contactName: contactName.trim() || undefined,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      taxId: taxId.trim() || undefined,
      defaultCurrencySymbol: defaultCurrencySymbol.trim() || undefined,
      defaultBillingCycle: (defaultBillingCycle || undefined) as
        | BillingCycle
        | undefined,
      defaultPaymentTermsDays:
        defaultPaymentTermsDays !== ""
          ? Number(defaultPaymentTermsDays)
          : undefined,
      notes: notes.trim() || undefined,
    };

    onSubmit(clientData, { makeDefault, saveToSettings });
    onClose();
  };

  return (
    <OrvenDialog
      open={open}
      onClose={onClose}
      title={mode === "edit" ? "Edit Client" : "New Client"}
      subtitle="Client details appear in the Bill To section of exported invoices and can carry optional billing defaults."
      icon={<Building2 className="w-4 h-4" />}
      maxWidthClass="max-w-xl"
      footerLeft={
        showDefaultOption ? (
          <button
            type="button"
            onClick={() => setMakeDefault((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
              makeDefault
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                : "text-slate-500 dark:text-zinc-400 hover:bg-slate-200/60 dark:hover:bg-white/[0.06]"
            }`}
          >
            <Star
              className={`w-3.5 h-3.5 ${makeDefault ? "fill-current" : ""}`}
            />
            <span>{makeDefault ? "Default Client" : "Set as Default"}</span>
          </button>
        ) : undefined
      }
      footerRight={
        <>
          <ActionButton variant="glass" size="md" onClick={onClose}>
            Cancel
          </ActionButton>
          <ActionButton variant="pearl" size="md" onClick={handleSave}>
            <Save className="w-3.5 h-3.5" />
            <span>{mode === "edit" ? "Save Client" : "Add Client"}</span>
          </ActionButton>
        </>
      }
    >
      <div className="space-y-4">
        {/* Name & Short Code */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8 space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Client / Company Name *
            </label>
            <OrvenInput
              size="md"
              value={name}
              hasError={showError && !name.trim()}
              onChange={(e) => {
                setName(e.target.value);
                if (showError) setShowError(false);
              }}
              onClear={() => setName("")}
              placeholder="e.g. Acme Studio LLC"
              autoFocus
            />
          </div>
          <div className="sm:col-span-4 space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Short Code
            </label>
            <OrvenInput
              size="md"
              value={code}
              onChange={(e) =>
                setCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 8)
                )
              }
              placeholder={suggestedCode || "ACME"}
              className="tabular-nums"
            />
          </div>
        </div>

        {/* Contact & Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Contact Person (Attn)
            </label>
            <OrvenInput
              size="md"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              onClear={() => setContactName("")}
              placeholder="e.g. Jane Doe"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Email
            </label>
            <OrvenInput
              size="md"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onClear={() => setEmail("")}
              placeholder="billing@acme.com"
            />
          </div>
        </div>

        {/* Phone & Tax ID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Phone
            </label>
            <OrvenInput
              size="md"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onClear={() => setPhone("")}
              placeholder="+1 (555) 234-5678"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Tax ID / GST / VAT
            </label>
            <OrvenInput
              size="md"
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              onClear={() => setTaxId("")}
              placeholder="Optional tax registration"
            />
          </div>
        </div>

        {/* Billing Address */}
        <div className="space-y-1.5">
          <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
            Billing Address
          </label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street address, City, State / Postal Code, Country"
            className="w-full rounded-xl px-3 py-2 text-xs bg-slate-100/90 dark:bg-[#090b10]/90 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 border border-slate-200/80 dark:border-white/[0.08] focus:outline-none focus:border-emerald-500/60 transition-colors resize-none"
          />
        </div>

        {/* Client Billing Defaults */}
        <OrvenSubpanel className="space-y-3">
          <div className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
            Client Billing Preferences (Optional)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Currency
              </label>
              <OrvenSelect
                size="sm"
                value={defaultCurrencySymbol}
                onChange={setDefaultCurrencySymbol}
                options={CLIENT_CURRENCY_OPTIONS}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Billing Cycle
              </label>
              <OrvenSelect
                size="sm"
                value={defaultBillingCycle}
                onChange={setDefaultBillingCycle}
                options={[
                  { value: "", label: "Global default" },
                  ...BILLING_CYCLE_OPTIONS,
                ]}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
                Payment Terms
              </label>
              <OrvenSelect
                size="sm"
                value={defaultPaymentTermsDays}
                onChange={setDefaultPaymentTermsDays}
                options={[
                  { value: "", label: "Global default" },
                  ...PAYMENT_TERMS_OPTIONS.map((t) => ({
                    value: t.value,
                    label: t.label,
                  })),
                ]}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
              Default Client Notes
            </label>
            <OrvenInput
              size="sm"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onClear={() => setNotes("")}
              placeholder="Optional default note or vendor reference for this client"
            />
          </div>
        </OrvenSubpanel>

        {showSyncOption && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-100/75 dark:bg-white/[0.03]">
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-900 dark:text-white">
                Also update saved client in Clients Directory
              </div>
              <div className="text-[0.6875rem] text-slate-500 dark:text-zinc-400">
                Turn off to edit the client snapshot on this invoice only
              </div>
            </div>
            <OrvenSwitch
              checked={saveToSettings}
              ariaLabel="Also update saved client in Clients Directory"
              onCheckedChange={setSaveToSettings}
            />
          </div>
        )}
      </div>
    </OrvenDialog>
  );
};
