import React, { useMemo } from "react";
import {
  ArrowRight,
  FileText,
  PieChart,
  Plus,
  TrendingUp,
} from "lucide-react";
import { useAppContext } from "../store/AppContext";
import { computeBillTotal, computeTaskTotal } from "../types";
import {
  formatDateRange,
  formatDateShort,
  getBillingCycleLabel,
} from "../utils/billingDates";
import {
  formatCurrencyAmount,
  getBillCurrencySymbol,
  getEffectiveInvoiceStatus,
  getInvoiceStatusMeta,
} from "../utils/invoiceMeta";
import {
  ActionButton,
  EmptyStateBox,
  KpiCardHeader,
  OrvenBarChartBucket,
  OrvenDonutRing,
  OrvenDonutSegment,
  OrvenTrajectoryChart,
  SectionHeader,
  SegmentedMeter,
  StatusPill,
  SurfaceCard,
  TrendBadge,
} from "./ui/OrvenUI";

export type DashboardTimeRange = "7d" | "30d" | "90d" | "all";

interface DashboardProps {
  timeRange: DashboardTimeRange;
  onChangeTimeRange?: (range: DashboardTimeRange) => void;
}

const RANGE_LABELS: Record<DashboardTimeRange, string> = {
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  "90d": "Last 90 Days",
  all: "All Time",
};

const ORVEN_RING_COLORS = [
  "#10b981",
  "#38bdf8",
  "#f59e0b",
  "#a855f7",
  "#f43f5e",
  "#14b8a6",
  "#6366f1",
];

export const Dashboard: React.FC<DashboardProps> = ({ timeRange }) => {
  const { history, settings, requestNavigation } = useAppContext();
  const sym = settings.currencySymbol || "$";

  const formatMoney = (val: number, compact = false) => {
    if (compact) {
      if (Math.abs(val) >= 1_000_000) return `${sym}${(val / 1_000_000).toFixed(1)}M`;
      if (Math.abs(val) >= 10_000) return `${sym}${(val / 1_000).toFixed(1)}k`;
    }
    return `${sym}${val.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatAxisMoney = (val: number) => {
    if (val >= 1_000_000) return `${sym}${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${sym}${(val / 1_000).toFixed(1)}k`;
    return `${sym}${Math.round(val)}`;
  };

  const filteredHistory = useMemo(() => {
    const now = Date.now();
    const limitDays =
      timeRange === "7d"
        ? 7
        : timeRange === "30d"
        ? 30
        : timeRange === "90d"
        ? 90
        : null;
    return history.filter((bill) => {
      if (limitDays === null) return true;
      const diffDays =
        (now - new Date(bill.date).getTime()) / (1000 * 3600 * 24);
      return diffDays <= limitDays;
    });
  }, [history, timeRange]);

  const metrics = useMemo(() => {
    const allTimeEarnings = history.reduce(
      (acc, bill) => acc + computeBillTotal(bill),
      0
    );
    const totalEarnings = filteredHistory.reduce(
      (acc, bill) => acc + computeBillTotal(bill),
      0
    );
    const totalTasks = filteredHistory.reduce(
      (acc, bill) => acc + (bill.tasks?.length || 0),
      0
    );
    const avgPerBill =
      filteredHistory.length > 0 ? totalEarnings / filteredHistory.length : 0;
    const avgTasksPerBill =
      filteredHistory.length > 0 ? totalTasks / filteredHistory.length : 0;

    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
    const monthlyBills = history.filter((b) => new Date(b.date) >= fourWeeksAgo);
    const monthlyEarnings = monthlyBills.reduce(
      (acc, bill) => acc + computeBillTotal(bill),
      0
    );
    const monthlySharePct =
      allTimeEarnings > 0
        ? Math.min(100, Math.round((monthlyEarnings / allTimeEarnings) * 100))
        : 0;

    let paidTotal = 0;
    let unpaidTotal = 0;
    let overdueCount = 0;
    let hasStatusTracking = false;
    const totalsByCurrency = new Map<string, number>();
    for (const bill of filteredHistory) {
      const eff = getEffectiveInvoiceStatus(bill);
      if (bill.status && bill.status !== "draft") hasStatusTracking = true;
      const amt = computeBillTotal(bill);
      const bSym = getBillCurrencySymbol(bill, settings);
      totalsByCurrency.set(bSym, (totalsByCurrency.get(bSym) || 0) + amt);
      if (eff === "paid") paidTotal += amt;
      else if (eff === "sent" || eff === "overdue") {
        unpaidTotal += amt;
        if (eff === "overdue") overdueCount += 1;
      }
    }

    const currencyBreakdown = Array.from(totalsByCurrency.entries()).map(
      ([c, amount]) => formatCurrencyAmount(amount, c)
    );
    const hasMixedCurrencies = totalsByCurrency.size > 1;

    return {
      totalEarnings,
      totalTasks,
      avgPerBill,
      avgTasksPerBill,
      monthlyEarnings,
      monthlyBillCount: monthlyBills.length,
      monthlySharePct,
      paidTotal,
      unpaidTotal,
      overdueCount,
      hasStatusTracking,
      hasMixedCurrencies,
      currencyBreakdown,
    };
  }, [filteredHistory, history, settings]);

  const { buckets, maxVal, latestTotal } = useMemo(() => {
    const chronological = [...filteredHistory].reverse();
    const totals = chronological.map((b) => computeBillTotal(b));
    const max = totals.length > 0 ? Math.max(...totals) : 0;
    const peakIdx = max > 0 ? totals.indexOf(max) : -1;

    const chartBuckets: OrvenBarChartBucket[] = chronological.map((bill, idx) => {
      const dt = new Date(bill.date);
      const shortDate = new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
      }).format(dt);
      return {
        key: bill.id,
        label: shortDate,
        fullLabel: bill.title,
        primaryValue: totals[idx],
        taskCount: bill.tasks?.length || 0,
        isHighlight: idx === peakIdx,
        onClick: () => requestNavigation({ type: "bill", bill }),
      };
    });

    return {
      buckets: chartBuckets,
      maxVal: max > 0 ? Math.ceil(max * 1.12) : 100,
      latestTotal: totals.length > 0 ? totals[totals.length - 1] : 0,
    };
  }, [filteredHistory, requestNavigation]);

  // Top billed tasks / deliverables breakdown for OrvenDonutRing (case-insensitive grouping)
  const donutSegments = useMemo<OrvenDonutSegment[]>(() => {
    const map = new Map<
      string,
      { label: string; amount: number; count: number }
    >();
    for (const bill of filteredHistory) {
      for (const task of bill.tasks || []) {
        const amt = computeTaskTotal(task);
        if (amt <= 0) continue;
        const rawLabel = (task.name || "Untitled Task").trim();
        const key = rawLabel.toLowerCase();
        const prev = map.get(key);
        if (!prev) {
          map.set(key, { label: rawLabel, amount: amt, count: 1 });
        } else {
          // Prefer a capitalized label if the previous one was all lowercase
          const bestLabel =
            prev.label === prev.label.toLowerCase() &&
            rawLabel !== rawLabel.toLowerCase()
              ? rawLabel
              : prev.label;
          map.set(key, {
            label: bestLabel,
            amount: prev.amount + amt,
            count: prev.count + 1,
          });
        }
      }
    }
    const sorted = Array.from(map.values()).sort(
      (a, b) => b.amount - a.amount
    );
    const total = sorted.reduce((s, v) => s + v.amount, 0);
    if (total <= 0) return [];

    const top = sorted.slice(0, 6);
    const rest = sorted.slice(6);
    const segments: OrvenDonutSegment[] = top.map((val, idx) => ({
      name: val.label,
      amount: val.amount,
      count: val.count,
      pct: Math.round((val.amount / total) * 100),
      color: ORVEN_RING_COLORS[idx % ORVEN_RING_COLORS.length],
    }));

    if (rest.length > 0) {
      const otherAmt = rest.reduce((s, v) => s + v.amount, 0);
      const otherCount = rest.reduce((s, v) => s + v.count, 0);
      segments.push({
        name: "Other Deliverables",
        amount: otherAmt,
        count: otherCount,
        pct: Math.max(1, Math.round((otherAmt / total) * 100)),
        color: "#64748b",
      });
    }

    return segments;
  }, [filteredHistory]);

  return (
    <div className="fl-stack">
      {/* 4-Card Orven KPI Bento Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 fl-grid-gap">
        <SurfaceCard
          glow={metrics.monthlyEarnings > 0 ? "emerald" : "none"}
          className="flex flex-col justify-between gap-2"
        >
          <KpiCardHeader
            title="Monthly Revenue"
            tooltip="Total billed across the past 28 days (4 weeks)"
          />
          <div
            className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white truncate"
            title={formatMoney(metrics.monthlyEarnings)}
          >
            {formatMoney(metrics.monthlyEarnings, true)}
          </div>
          <SegmentedMeter
            percent={metrics.monthlySharePct}
            segments={20}
            tone="emerald"
            label={`${metrics.monthlyBillCount} ${
              metrics.monthlyBillCount === 1 ? "bill" : "bills"
            }`}
          />
        </SurfaceCard>

        <SurfaceCard className="flex flex-col justify-between gap-2">
          <KpiCardHeader
            title={`Revenue (${RANGE_LABELS[timeRange]})`}
            tooltip={
              metrics.hasMixedCurrencies
                ? `Mixed currencies: ${metrics.currencyBreakdown.join(" + ")}`
                : `Total billed in ${RANGE_LABELS[timeRange]}`
            }
          />
          <div
            className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white truncate"
            title={
              metrics.hasMixedCurrencies
                ? metrics.currencyBreakdown.join(" + ")
                : formatMoney(metrics.totalEarnings)
            }
          >
            {metrics.hasMixedCurrencies
              ? metrics.currencyBreakdown[0]
              : formatMoney(metrics.totalEarnings, true)}
          </div>
          {metrics.hasMixedCurrencies ? (
            <StatusPill tone="amber" wrap>
              Mixed currencies ({metrics.currencyBreakdown.join(" + ")})
            </StatusPill>
          ) : (
            <TrendBadge
              direction={metrics.overdueCount > 0 ? "down" : metrics.totalEarnings > 0 ? "up" : "neutral"}
              positiveIsGood={true}
              text={
                metrics.hasStatusTracking
                  ? `${formatMoney(metrics.paidTotal, true)} paid`
                  : `${filteredHistory.length} ${
                      filteredHistory.length === 1 ? "bill" : "bills"
                    }`
              }
              subtext={
                metrics.hasStatusTracking
                  ? metrics.overdueCount > 0
                    ? `${metrics.overdueCount} overdue, ${formatMoney(metrics.unpaidTotal, true)} open`
                    : metrics.unpaidTotal > 0
                    ? `${formatMoney(metrics.unpaidTotal, true)} pending`
                    : RANGE_LABELS[timeRange].toLowerCase()
                  : RANGE_LABELS[timeRange].toLowerCase()
              }
            />
          )}
        </SurfaceCard>

        <SurfaceCard className="flex flex-col justify-between gap-2">
          <KpiCardHeader
            title="Average Per Bill"
            tooltip="Mean bill total across the selected time period"
          />
          <div
            className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white truncate"
            title={formatMoney(metrics.avgPerBill)}
          >
            {formatMoney(metrics.avgPerBill, true)}
          </div>
          <TrendBadge
            direction="neutral"
            text={`${metrics.avgTasksPerBill.toFixed(1)} tasks/bill`}
            subtext="average density"
          />
        </SurfaceCard>

        <div
          role="button"
          tabIndex={0}
          onClick={() => requestNavigation("history")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              requestNavigation("history");
            }
          }}
          title="Open Billing History"
          className="cursor-pointer rounded-2xl"
        >
          <SurfaceCard className="h-full flex flex-col justify-between gap-2 transition-all hover:brightness-[0.985] dark:hover:brightness-[1.09]">
            <KpiCardHeader
              title="Work Volume"
              tooltip="Number of bills and completed tasks in the active window (click to view history)"
            />
            <div className="fl-metric font-bold tabular-nums text-slate-900 dark:text-white truncate">
              {filteredHistory.length}{" "}
              <span className="text-base font-medium text-slate-400 dark:text-zinc-500">
                {filteredHistory.length === 1 ? "Bill" : "Bills"}
              </span>
            </div>
            <TrendBadge
              direction="neutral"
              text={`${metrics.totalTasks} ${
                metrics.totalTasks === 1 ? "task" : "tasks"
              }`}
              subtext="billed deliverables"
            />
          </SurfaceCard>
        </div>
      </div>

      {/* 12-Col Orven Analytics Row: Trajectory Bar Chart + Deliverables Donut Ring */}
      <div className="grid grid-cols-1 xl:grid-cols-12 fl-grid-gap">
        <SurfaceCard className="xl:col-span-8 space-y-3">
          <SectionHeader
            icon={<TrendingUp className="w-4 h-4" />}
            title="Earnings Trajectory"
            description={`All ${buckets.length} ${
              buckets.length === 1 ? "bill" : "bills"
            } within ${RANGE_LABELS[timeRange]}. Click any bar to open that bill.`}
            actions={
              <div className="text-right">
                <div className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                  Latest Bill
                </div>
                <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatMoney(latestTotal)}
                </div>
              </div>
            }
          />

          {buckets.length === 0 ? (
            <EmptyStateBox
              icon={<FileText className="w-5 h-5" />}
              title="No bills in this window yet"
              subtitle="Create a new bill or switch to All Time in the header to inspect older invoices."
              action={
                <ActionButton
                  variant="pearl"
                  size="md"
                  onClick={() => requestNavigation("new-bill")}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create New Bill
                </ActionButton>
              }
            />
          ) : (
            <OrvenTrajectoryChart
              buckets={buckets}
              maxVal={maxVal}
              primaryLabel="Bill Total"
              formatValue={(v) => formatMoney(v)}
              formatAxisLabel={formatAxisMoney}
            />
          )}
        </SurfaceCard>

        <SurfaceCard className="xl:col-span-4 space-y-3">
          <SectionHeader
            icon={<PieChart className="w-4 h-4" />}
            title="Deliverables Mix"
            description="Revenue share by top tasks"
          />
          <OrvenDonutRing
            total={metrics.totalEarnings}
            centerLabel={RANGE_LABELS[timeRange]}
            items={donutSegments}
            formatValue={formatMoney}
            emptyText="Add tasks with cost items to see your revenue breakdown"
          />
        </SurfaceCard>
      </div>

      {/* Recent Bills Quick-Access Table */}
      <SurfaceCard className="space-y-3">
        <SectionHeader
          icon={<FileText className="w-4 h-4" />}
          title="Recent Bills"
          description="Pick up where you left off or review your latest work bills"
          actions={
            history.length > 0 ? (
              <ActionButton
                variant="glass"
                size="sm"
                onClick={() => requestNavigation("history")}
              >
                <span>View All ({history.length})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </ActionButton>
            ) : undefined
          }
        />

        {history.length === 0 ? (
          <EmptyStateBox
            title="Your billing ledger is empty"
            subtitle="Start your first bill to track tasks, cost breakdowns, assets, and export clean PDFs."
            action={
              <ActionButton
                variant="pearl"
                size="md"
                onClick={() => requestNavigation("new-bill")}
              >
                <Plus className="w-3.5 h-3.5" />
                New Bill
              </ActionButton>
            }
          />
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
            {history.slice(0, 6).map((bill) => {
              const total = computeBillTotal(bill);
              const billSym = getBillCurrencySymbol(bill, settings);
              const effStatus = getEffectiveInvoiceStatus(bill);
              const statusMeta = getInvoiceStatusMeta(effStatus);
              const dateStr = formatDateShort(bill.date);
              const rangeStr =
                bill.periodStart && bill.periodEnd
                  ? formatDateRange(bill.periodStart, bill.periodEnd, "short")
                  : "";
              return (
                <button
                  key={bill.id}
                  type="button"
                  onClick={() => requestNavigation({ type: "bill", bill })}
                  className="w-full fl-cell -mx-1 px-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 text-left hover:bg-slate-100/80 dark:hover:bg-white/[0.035] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                      <span className="font-semibold text-slate-900 dark:text-white break-words">
                        {bill.title}
                      </span>
                      {bill.status && (
                        <StatusPill tone={statusMeta.tone} dot>
                          {statusMeta.label}
                        </StatusPill>
                      )}
                      {bill.client?.name && (
                        <StatusPill tone="neutral">{bill.client.name}</StatusPill>
                      )}
                      {bill.billingCycle && (
                        <StatusPill tone="sky">
                          {getBillingCycleLabel(bill.billingCycle)}
                        </StatusPill>
                      )}
                      {bill.invoiceNumber && (
                        <StatusPill tone="neutral">
                          <span className="tabular-nums text-[0.6875rem]">
                            {bill.invoiceNumber}
                          </span>
                        </StatusPill>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                      Invoice Date {dateStr}
                      {rangeStr && bill.billingCycle !== "daily"
                        ? ` | Service Period: ${rangeStr}`
                        : ""}{" "}
                      | {bill.tasks.length}{" "}
                      {bill.tasks.length === 1 ? "task" : "tasks"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrencyAmount(total, billSym)}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
};
