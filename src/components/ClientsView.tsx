import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  Edit2,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useAppContext } from "../store/AppContext";
import { Client, computeBillTotal } from "../types";
import { getBillingCycleLabel } from "../utils/billingDates";
import { formatCurrencyAmount, getBillCurrencySymbol } from "../utils/invoiceMeta";
import { isModalDialogOpen } from "../hooks/useHotkey";
import { ORVEN_EASE } from "../utils/motion";
import { ClientModal } from "./ClientModal";
import {
  ActionButton,
  ConfirmModal,
  EmptyStateBox,
  IconActionButton,
  OrvenInput,
  SectionHeader,
  StatusPill,
  SurfaceCard,
} from "./ui/OrvenUI";

export const ClientsView: React.FC = () => {
  const {
    settings,
    history,
    saveClient,
    deleteClient,
    setDefaultClient,
  } = useAppContext();

  const [searchQuery, setSearchQuery] = useState("");
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [pendingDeleteClient, setPendingDeleteClient] = useState<Client | null>(
    null
  );
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "f" &&
        !clientModalOpen &&
        !pendingDeleteClient &&
        !isModalDialogOpen()
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clientModalOpen, pendingDeleteClient]);

  const clients = useMemo(() => settings.clients || [], [settings.clients]);

  // Precompute invoice count & billed volume per clientId from billing history
  const clientStats = useMemo(() => {
    const map = new Map<string, { count: number; total: number; sym: string }>();
    for (const bill of history) {
      if (!bill.clientId) continue;
      const prev = map.get(bill.clientId);
      const amt = computeBillTotal(bill);
      const sym = getBillCurrencySymbol(bill, settings);
      if (!prev) {
        map.set(bill.clientId, { count: 1, total: amt, sym });
      } else {
        map.set(bill.clientId, {
          count: prev.count + 1,
          total: prev.total + amt,
          sym: prev.sym,
        });
      }
    }
    return map;
  }, [history, settings]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? clients
      : clients.filter((c) => {
          const haystack = [
            c.name,
            c.code,
            c.contactName,
            c.email,
            c.phone,
            c.address,
            c.taxId,
            c.notes,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(q);
        });
    return [...list].sort((a, b) => {
      const aDef = a.id === settings.defaultClientId ? 1 : 0;
      const bDef = b.id === settings.defaultClientId ? 1 : 0;
      if (aDef !== bDef) return bDef - aDef;
      return a.name.localeCompare(b.name);
    });
  }, [clients, searchQuery, settings.defaultClientId]);

  const openCreateModal = () => {
    setEditingClient(null);
    setClientModalOpen(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    setClientModalOpen(true);
  };

  return (
    <div className="fl-stack">
      {/* Header & Search Card */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<Building2 className="w-4 h-4" />}
          title="Clients Directory"
          description="Manage client billing profiles, contact details, default billing cycles, and preferred payment terms."
          badge={
            <StatusPill tone="emerald">
              <span className="tabular-nums">
                {clients.length} {clients.length === 1 ? "client" : "clients"}
              </span>
            </StatusPill>
          }
          actions={
            <ActionButton
              variant="pearl"
              size="md"
              onClick={openCreateModal}
              tooltip="Add a new client billing profile"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Client</span>
            </ActionButton>
          }
        />

        {clients.length > 0 && (
          <OrvenInput
            size="md"
            inputRef={searchRef}
            leftIcon={<Search className="w-3.5 h-3.5" />}
            placeholder="Search clients by name, code, contact, email, address, or tax ID (Ctrl+F)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery("")}
          />
        )}
      </SurfaceCard>

      {/* Client Cards Grid */}
      <AnimatePresence mode="wait" initial={false}>
        {filteredClients.length === 0 ? (
          <motion.div
            key="clients-empty"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: ORVEN_EASE }}
          >
            <SurfaceCard>
              <EmptyStateBox
                icon={<Building2 className="w-5 h-5" />}
                title={
                  clients.length === 0
                    ? "No clients saved yet"
                    : `No clients matching "${searchQuery}"`
                }
                subtitle={
                  clients.length === 0
                    ? "Save your clients here to pre-fill Bill To details, short codes, currencies, and payment terms on every invoice."
                    : "Try a different keyword or clear the search filter."
                }
                action={
                  clients.length === 0 ? (
                    <ActionButton
                      variant="pearl"
                      size="md"
                      onClick={openCreateModal}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add First Client
                    </ActionButton>
                  ) : (
                    <ActionButton
                      variant="glass"
                      size="sm"
                      onClick={() => setSearchQuery("")}
                    >
                      Clear Search
                    </ActionButton>
                  )
                }
              />
            </SurfaceCard>
          </motion.div>
        ) : (
          <motion.div
            key="clients-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: ORVEN_EASE }}
            className="grid grid-cols-1 lg:grid-cols-2 fl-grid-gap"
          >
            {filteredClients.map((client) => {
              const isDefault = client.id === settings.defaultClientId;
              const stats = clientStats.get(client.id);
              const billingPrefs = [
                client.defaultCurrencySymbol
                  ? `Currency: ${client.defaultCurrencySymbol}`
                  : null,
                client.defaultBillingCycle
                  ? `Cycle: ${getBillingCycleLabel(client.defaultBillingCycle)}`
                  : null,
                client.defaultPaymentTermsDays !== undefined
                  ? client.defaultPaymentTermsDays === 0
                    ? "Due on Receipt"
                    : `Net ${client.defaultPaymentTermsDays}`
                  : null,
              ].filter(Boolean);

              return (
                <SurfaceCard
                  key={client.id}
                  glow={isDefault ? "amber" : "none"}
                  className="flex flex-col justify-between gap-3 group"
                >
                  <div
                    onDoubleClick={() => openEditModal(client)}
                    className="space-y-2.5 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white break-words">
                            {client.name}
                          </h3>
                          {client.code && (
                            <StatusPill tone="neutral">
                              <span className="tabular-nums text-[0.6875rem]">
                                {client.code}
                              </span>
                            </StatusPill>
                          )}
                          {isDefault && (
                            <StatusPill tone="amber" dot>
                              Default
                            </StatusPill>
                          )}
                        </div>
                        {client.contactName && (
                          <div className="text-xs text-slate-600 dark:text-zinc-300">
                            Attn: {client.contactName}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <IconActionButton
                          size="sm"
                          variant={isDefault ? "amber" : "glass"}
                          tooltip={
                            isDefault
                              ? "Remove as default client"
                              : "Set as default client for new bills"
                          }
                          onClick={() =>
                            setDefaultClient(isDefault ? undefined : client.id)
                          }
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              isDefault ? "fill-current" : ""
                            }`}
                          />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          tooltip={`Edit ${client.name}`}
                          onClick={() => openEditModal(client)}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                        <IconActionButton
                          size="sm"
                          variant="danger"
                          tooltip={`Delete ${client.name}`}
                          onClick={() => setPendingDeleteClient(client)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </IconActionButton>
                      </div>
                    </div>

                    {/* Contact & Address details */}
                    <div className="space-y-1 text-xs text-slate-500 dark:text-zinc-400">
                      {client.email && (
                        <div className="flex items-center gap-2 min-w-0">
                          <Mail className="w-3.5 h-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{client.email}</span>
                        </div>
                      )}
                      {client.phone && (
                        <div className="flex items-center gap-2 min-w-0 tabular-nums">
                          <Phone className="w-3.5 h-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{client.phone}</span>
                        </div>
                      )}
                      {client.address && (
                        <div className="flex items-start gap-2 min-w-0">
                          <MapPin className="w-3.5 h-3.5 shrink-0 opacity-70 mt-0.5" />
                          <span className="line-clamp-2 whitespace-pre-line">
                            {client.address}
                          </span>
                        </div>
                      )}
                      {!client.email && !client.phone && !client.address && (
                        <div className="text-slate-400 dark:text-zinc-500">
                          No contact or address details added yet.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer Metadata Strip */}
                  <div className="pt-2.5 border-t border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-slate-500 dark:text-zinc-400">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      {billingPrefs.length > 0 ? (
                        billingPrefs.map((pref) => (
                          <StatusPill key={pref} tone="neutral">
                            {pref}
                          </StatusPill>
                        ))
                      ) : (
                        <span>Uses workspace defaults</span>
                      )}
                      {client.taxId && (
                        <StatusPill tone="neutral">
                          <span className="tabular-nums">Tax ID: {client.taxId}</span>
                        </StatusPill>
                      )}
                    </div>

                    {stats && (
                      <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-slate-600 dark:text-zinc-300 shrink-0">
                        <FileText className="w-3 h-3 text-emerald-500" />
                        <span>
                          {stats.count} {stats.count === 1 ? "bill" : "bills"} ·{" "}
                          {formatCurrencyAmount(stats.total, stats.sym)}
                        </span>
                      </span>
                    )}
                  </div>
                </SurfaceCard>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <ClientModal
        open={clientModalOpen}
        onClose={() => {
          setClientModalOpen(false);
          setEditingClient(null);
        }}
        mode={editingClient ? "edit" : "create"}
        initialClient={editingClient}
        isCurrentlyDefault={
          Boolean(editingClient && editingClient.id === settings.defaultClientId)
        }
        onSubmit={async (clientData, opts) => {
          await saveClient(clientData, opts.makeDefault);
          if (
            editingClient &&
            editingClient.id === settings.defaultClientId &&
            !opts.makeDefault
          ) {
            await setDefaultClient(undefined);
          }
        }}
      />

      <ConfirmModal
        open={Boolean(pendingDeleteClient)}
        title={
          pendingDeleteClient
            ? `Delete client "${pendingDeleteClient.name}"?`
            : ""
        }
        description="Existing bills keep their saved client snapshot, so historical invoices remain unchanged."
        confirmLabel="Delete Client"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={() => {
          if (pendingDeleteClient) {
            deleteClient(pendingDeleteClient.id);
          }
          setPendingDeleteClient(null);
        }}
        onCancel={() => setPendingDeleteClient(null)}
      />
    </div>
  );
};
