import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ORVEN_EASE } from "../utils/motion";
import {
  Building2,
  Calendar,
  CalendarRange,
  Edit2,
  Plus,
  RotateCcw,
} from "lucide-react";
import { useAppContext } from "../store/AppContext";
import { BillingCycle, Client } from "../types";
import {
  BILLING_CYCLE_OPTIONS,
  WEEKDAY_OPTIONS,
  buildDefaultBillDates,
  computePeriodForBillingDate,
  diffDaysInclusive,
  formatDateLong,
  formatDateRange,
  formatOrdinal,
  getBillingCycleLabel,
  normalizeBillingSchedule,
  todayYmd,
} from "../utils/billingDates";
import {
  PAYMENT_TERMS_OPTIONS,
  computeDueDateYmd,
  deriveClientCode,
  normalizeInvoiceDefaults,
  toClientSnapshot,
} from "../utils/invoiceMeta";
import { ClientModal } from "./ClientModal";
import {
  ActionButton,
  IconActionButton,
  OrvenDatePicker,
  OrvenDialog,
  OrvenInput,
  OrvenSelect,
  OrvenSubpanel,
  SegmentedTabs,
  StatusPill,
} from "./ui/OrvenUI";

export const NewBillModal: React.FC = () => {
  const {
    settings,
    newBillModalOpen,
    closeNewBillModal,
    createNewBillWithOptions,
    previewNextInvoiceNumber,
    previewLinkedTitle,
    saveClient,
  } = useAppContext();

  const schedule = useMemo(
    () => normalizeBillingSchedule(settings.billingSchedule),
    [settings.billingSchedule]
  );
  const invoiceDefaults = useMemo(
    () => normalizeInvoiceDefaults(settings.invoiceDefaults),
    [settings.invoiceDefaults]
  );
  const clients = useMemo(() => settings.clients || [], [settings.clients]);

  const [cycle, setCycle] = useState<BillingCycle>(schedule.defaultCycle);
  const [billingDate, setBillingDate] = useState<string>(() => todayYmd());
  const [periodStart, setPeriodStart] = useState<string>(() => todayYmd());
  const [periodEnd, setPeriodEnd] = useState<string>(() => todayYmd());
  const [dueDate, setDueDate] = useState<string>(() => todayYmd());
  const [paymentTermsValue, setPaymentTermsValue] = useState<string>(
    String(invoiceDefaults.paymentTermsDays)
  );
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [poNumber, setPoNumber] = useState<string>("");

  const [clientModalMode, setClientModalMode] = useState<"create" | "edit" | null>(
    null
  );
  const wasOpenRef = useRef(false);

  // Initialize from Settings defaults ONLY on the false -> true transition so creating/editing
  // a client inside the modal never resets the user's selected dates, cycle, or PO #.
  useEffect(() => {
    const justOpened = newBillModalOpen && !wasOpenRef.current;
    wasOpenRef.current = newBillModalOpen;
    if (!justOpened) return;

    const defaultClient = settings.defaultClientId
      ? clients.find((c) => c.id === settings.defaultClientId) || null
      : null;

    const initialCycle =
      defaultClient?.defaultBillingCycle || schedule.defaultCycle;
    const defaults = buildDefaultBillDates(initialCycle, schedule);
    const initialTerms =
      defaultClient?.defaultPaymentTermsDays !== undefined
        ? defaultClient.defaultPaymentTermsDays
        : invoiceDefaults.paymentTermsDays;

    setSelectedClientId(defaultClient?.id || "");
    setCycle(initialCycle);
    setBillingDate(defaults.billingDate);
    setPeriodStart(defaults.periodStart);
    setPeriodEnd(defaults.periodEnd);
    setPaymentTermsValue(String(initialTerms));
    setDueDate(computeDueDateYmd(defaults.billingDate, initialTerms));
    setPoNumber("");
  }, [
    newBillModalOpen,
    schedule,
    invoiceDefaults.paymentTermsDays,
    settings.defaultClientId,
    clients,
  ]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const handleClientSelect = (nextClientId: string) => {
    setSelectedClientId(nextClientId);
    const client = clients.find((c) => c.id === nextClientId);
    if (!client) return;
    if (client.defaultBillingCycle) {
      const nextCycle = client.defaultBillingCycle;
      setCycle(nextCycle);
      const defaults = buildDefaultBillDates(nextCycle, schedule);
      setBillingDate(defaults.billingDate);
      setPeriodStart(defaults.periodStart);
      setPeriodEnd(defaults.periodEnd);
      const terms =
        client.defaultPaymentTermsDays !== undefined
          ? client.defaultPaymentTermsDays
          : Number(paymentTermsValue) || invoiceDefaults.paymentTermsDays;
      if (client.defaultPaymentTermsDays !== undefined) {
        setPaymentTermsValue(String(client.defaultPaymentTermsDays));
      }
      setDueDate(computeDueDateYmd(defaults.billingDate, terms));
    } else if (client.defaultPaymentTermsDays !== undefined) {
      setPaymentTermsValue(String(client.defaultPaymentTermsDays));
      setDueDate(computeDueDateYmd(billingDate, client.defaultPaymentTermsDays));
    }
  };

  const handleCycleChange = (nextCycle: BillingCycle) => {
    setCycle(nextCycle);
    const defaults = buildDefaultBillDates(nextCycle, schedule);
    if (nextCycle === "custom") {
      if (!periodStart || !periodEnd) {
        setPeriodStart(defaults.periodStart);
        setPeriodEnd(defaults.periodEnd);
      }
      return;
    }
    setBillingDate(defaults.billingDate);
    setPeriodStart(defaults.periodStart);
    setPeriodEnd(defaults.periodEnd);
    if (paymentTermsValue !== "custom") {
      setDueDate(
        computeDueDateYmd(defaults.billingDate, Number(paymentTermsValue) || 0)
      );
    }
  };

  const handleBillingDateChange = (nextDate: string) => {
    setBillingDate(nextDate);
    if (cycle !== "custom") {
      const nextPeriod = computePeriodForBillingDate(cycle, nextDate, schedule);
      setPeriodStart(nextPeriod.periodStart);
      setPeriodEnd(nextPeriod.periodEnd);
    }
    if (paymentTermsValue !== "custom") {
      setDueDate(
        computeDueDateYmd(nextDate, Number(paymentTermsValue) || 0)
      );
    }
  };

  const handlePaymentTermsChange = (val: string) => {
    setPaymentTermsValue(val);
    if (val !== "custom") {
      setDueDate(computeDueDateYmd(billingDate, Number(val) || 0));
    }
  };

  const handleDueDateChange = (nextDue: string) => {
    setDueDate(nextDue);
    setPaymentTermsValue("custom");
  };

  const handlePeriodStartChange = (nextStart: string) => {
    setPeriodStart(nextStart);
    if (nextStart > periodEnd) {
      setPeriodEnd(nextStart);
    }
  };

  const handlePeriodEndChange = (nextEnd: string) => {
    setPeriodEnd(nextEnd);
    if (nextEnd < periodStart) {
      setPeriodStart(nextEnd);
    }
  };

  const autoPeriod = useMemo(
    () => computePeriodForBillingDate(cycle, billingDate, schedule),
    [cycle, billingDate, schedule]
  );

  const isPeriodCustomized =
    cycle !== "custom" &&
    cycle !== "daily" &&
    (periodStart !== autoPeriod.periodStart ||
      periodEnd !== autoPeriod.periodEnd);

  const handleResetRange = () => {
    setPeriodStart(autoPeriod.periodStart);
    setPeriodEnd(autoPeriod.periodEnd);
  };

  const effectiveStart = cycle === "daily" ? billingDate : periodStart;
  const effectiveEnd = cycle === "daily" ? billingDate : periodEnd;
  const dayCount = diffDaysInclusive(effectiveStart, effectiveEnd);

  const clientCode = selectedClient
    ? deriveClientCode(selectedClient.name, selectedClient.code)
    : undefined;
  const previewInvoice = previewNextInvoiceNumber(billingDate, clientCode);
  const previewTitle = previewLinkedTitle({
    invoiceNumber: previewInvoice,
    billingDateYmd: billingDate,
    billingCycle: cycle,
    periodStart: effectiveStart,
    periodEnd: effectiveEnd,
    clientName: selectedClient?.name,
  });

  const scheduleHint = useMemo(() => {
    if (cycle === "weekly") {
      const weekday =
        WEEKDAY_OPTIONS.find(
          (w) => Number(w.value) === schedule.weeklyBillingDay
        )?.label || "Sunday";
      const modeNote =
        schedule.weeklyPeriodMode === "next-day"
          ? "Next-day billing (7-day window ending the day before)"
          : "Rolling same-day (7-day window ending on invoice date)";
      return `Weekly schedule defaults to ${weekday}. ${modeNote}.`;
    }
    if (cycle === "monthly") {
      const ord = formatOrdinal(schedule.monthlyBillingDay);
      const clampNote =
        schedule.monthlyBillingDay >= 29
          ? " (fits shorter months like Feb 28/29)"
          : "";
      const modeNote =
        schedule.monthlyPeriodMode === "next-day"
          ? "Next-day billing (ends day before)"
          : "Rolling same-day (ends on invoice date)";
      return `Monthly schedule defaults to the ${ord}${clampNote}. ${modeNote}.`;
    }
    if (cycle === "daily") {
      return "Single-day invoice covering the selected invoice date.";
    }
    return "Pick any custom service period start date, end date, and invoice date.";
  }, [cycle, schedule]);

  const handleSaveModalClient = async (
    client: Client,
    opts: { makeDefault: boolean; saveToSettings: boolean }
  ) => {
    const saved = await saveClient(client, opts.makeDefault);
    setSelectedClientId(saved.id);
    if (saved.defaultBillingCycle && clientModalMode === "create") {
      handleCycleChange(saved.defaultBillingCycle);
    }
    if (saved.defaultPaymentTermsDays !== undefined) {
      setPaymentTermsValue(String(saved.defaultPaymentTermsDays));
      setDueDate(computeDueDateYmd(billingDate, saved.defaultPaymentTermsDays));
    }
  };

  const handleCreate = () => {
    createNewBillWithOptions({
      billingCycle: cycle,
      billingDate,
      periodStart: effectiveStart,
      periodEnd: effectiveEnd,
      dueDate,
      ...(selectedClient
        ? {
            clientId: selectedClient.id,
            client: toClientSnapshot(selectedClient),
            currencySymbol: selectedClient.defaultCurrencySymbol,
          }
        : {}),
      ...(poNumber.trim() ? { poNumber: poNumber.trim() } : {}),
    });
  };

  const clientOptions = useMemo(
    () => [
      { value: "", label: "No Client (Standalone)" },
      ...clients.map((c) => ({
        value: c.id,
        label:
          c.id === settings.defaultClientId ? `${c.name} (Default)` : c.name,
        sublabel: c.code || c.email || undefined,
      })),
    ],
    [clients, settings.defaultClientId]
  );

  return (
    <>
      <OrvenDialog
        open={newBillModalOpen}
        closeOnEscape={clientModalMode === null}
        onClose={closeNewBillModal}
        title="New Invoice / Work Bill"
        subtitle="Pre-filled from your Billing Schedule & Client defaults. Customize the client, cycle, or dates if needed."
        icon={<CalendarRange className="w-4 h-4" />}
        maxWidthClass="max-w-xl"
        headerBadge={
          <StatusPill tone="emerald">
            <span className="tabular-nums text-xs">{previewInvoice}</span>
          </StatusPill>
        }
        footerLeft={
          <span className="text-[0.6875rem] text-slate-500 dark:text-zinc-400">
            Defaults can be changed anytime in Settings
          </span>
        }
        footerRight={
          <>
            <ActionButton
              variant="glass"
              size="md"
              onClick={closeNewBillModal}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="pearl"
              size="md"
              onClick={handleCreate}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Invoice</span>
            </ActionButton>
          </>
        }
      >
        <div className="space-y-4">
          {/* Client Selector + Create / Edit */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                Client (Bill To)
              </label>
              {selectedClient && (
                <span className="text-xs text-slate-500 dark:text-zinc-400 truncate max-w-[60%]">
                  {[selectedClient.contactName, selectedClient.email]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <OrvenSelect
                  size="md"
                  value={selectedClientId}
                  onChange={handleClientSelect}
                  options={clientOptions}
                  placeholder="Select a client..."
                />
              </div>
              {selectedClient && (
                <IconActionButton
                  size="md"
                  title={`Edit ${selectedClient.name}`}
                  onClick={() => setClientModalMode("edit")}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </IconActionButton>
              )}
              <ActionButton
                variant="glass"
                size="md"
                onClick={() => setClientModalMode("create")}
                title="Create a new client"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-500" />
                <span>New Client</span>
              </ActionButton>
            </div>
          </div>

          {/* Cycle Selector */}
          <div className="space-y-2">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              Billing Cycle
            </label>
            <SegmentedTabs
              size="md"
              value={cycle}
              onChange={handleCycleChange}
              options={BILLING_CYCLE_OPTIONS}
              ariaLabel="Select billing cycle"
              className="w-full !grid grid-cols-2 sm:grid-cols-4"
            />
            <p className="text-[0.6875rem] text-slate-500 dark:text-zinc-400 leading-relaxed">
              {scheduleHint}
            </p>
          </div>

          {/* Invoice Date + Due Date / Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                Invoice Date
              </label>
              <OrvenDatePicker
                size="md"
                value={billingDate}
                onChange={handleBillingDateChange}
                ariaLabel="Invoice date"
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                  Due Date
                </label>
                <div className="w-36 max-w-full">
                  <OrvenSelect
                    size="sm"
                    value={paymentTermsValue}
                    onChange={handlePaymentTermsChange}
                    options={[
                      ...PAYMENT_TERMS_OPTIONS.map((t) => ({
                        value: t.value,
                        label: t.label,
                      })),
                      { value: "custom", label: "Custom Date" },
                    ]}
                  />
                </div>
              </div>
              <OrvenDatePicker
                size="md"
                value={dueDate}
                onChange={handleDueDateChange}
                align="right"
                ariaLabel="Due date"
              />
            </div>
          </div>

          {/* Covered Service Period */}
          <AnimatePresence mode="wait" initial={false}>
            {cycle !== "daily" ? (
              <motion.div
                key="newbill-period-range"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: ORVEN_EASE }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
                    Service Period
                  </label>
                  {isPeriodCustomized && (
                    <button
                      type="button"
                      onClick={handleResetRange}
                      className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset to {getBillingCycleLabel(cycle)} range</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="block text-xs text-slate-500 dark:text-zinc-400">
                      Start Date
                    </span>
                    <OrvenDatePicker
                      size="md"
                      value={periodStart}
                      onChange={handlePeriodStartChange}
                      ariaLabel="Service period start date"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-xs text-slate-500 dark:text-zinc-400">
                      End Date
                    </span>
                    <OrvenDatePicker
                      size="md"
                      value={periodEnd}
                      onChange={handlePeriodEndChange}
                      align="right"
                      ariaLabel="Service period end date"
                    />
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="newbill-period-daily"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: ORVEN_EASE }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-white/[0.03] text-xs text-slate-600 dark:text-zinc-300"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  Single-day service period:{" "}
                  <strong className="text-slate-900 dark:text-white">
                    {formatDateLong(billingDate)}
                  </strong>
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Optional PO / Reference # */}
          <div className="space-y-1.5">
            <label className="block fl-label font-medium text-slate-600 dark:text-zinc-300">
              PO / Reference #{" "}
              <span className="text-slate-400 dark:text-zinc-500 font-normal">
                (optional)
              </span>
            </label>
            <OrvenInput
              size="md"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              onClear={() => setPoNumber("")}
              placeholder="e.g. PO-2026-884 or Sprint 14"
            />
          </div>

          {/* Live Bill Summary */}
          <OrvenSubpanel className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                Invoice Summary
              </span>
              <StatusPill tone="neutral">
                {getBillingCycleLabel(cycle)}, {dayCount}{" "}
                {dayCount === 1 ? "day" : "days"}
              </StatusPill>
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {previewTitle}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-xs tabular-nums">
              <div className="text-slate-500 dark:text-zinc-400">
                Invoice #:{" "}
                <span className="font-medium tabular-nums text-slate-800 dark:text-zinc-200">
                  {previewInvoice}
                </span>
              </div>
              <div className="text-slate-500 dark:text-zinc-400 flex items-center gap-1 truncate">
                <Building2 className="w-3 h-3 shrink-0" />
                <span className="font-medium text-slate-800 dark:text-zinc-200 truncate">
                  {selectedClient ? selectedClient.name : "No Client"}
                </span>
              </div>
              <div className="text-slate-500 dark:text-zinc-400">
                Invoice Date:{" "}
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {formatDateLong(billingDate)}
                </span>
              </div>
              <div className="text-slate-500 dark:text-zinc-400">
                Due Date:{" "}
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {formatDateLong(dueDate)}
                </span>
              </div>
              <div className="sm:col-span-2 text-slate-500 dark:text-zinc-400">
                Service Period:{" "}
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {formatDateRange(effectiveStart, effectiveEnd, "short")}
                </span>
              </div>
            </div>
          </OrvenSubpanel>
        </div>
      </OrvenDialog>

      <ClientModal
        open={clientModalMode !== null}
        onClose={() => setClientModalMode(null)}
        mode={clientModalMode || "create"}
        initialClient={clientModalMode === "edit" ? selectedClient : null}
        isCurrentlyDefault={
          clientModalMode === "edit" &&
          Boolean(selectedClient && selectedClient.id === settings.defaultClientId)
        }
        onSubmit={handleSaveModalClient}
      />
    </>
  );
};
