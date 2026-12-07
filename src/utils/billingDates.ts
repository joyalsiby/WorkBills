import { BillingCycle, BillingSchedule, PeriodCycleMode } from "../types";

export const DEFAULT_BILLING_SCHEDULE: BillingSchedule = {
  defaultCycle: "weekly",
  weeklyBillingDay: 0, // Sunday
  weeklyPeriodMode: "same-day",
  monthlyBillingDay: 31,
  monthlyPeriodMode: "same-day",
};

export const BILLING_CYCLE_OPTIONS: { value: BillingCycle; label: string }[] = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "daily", label: "Daily" },
  { value: "custom", label: "Custom" },
];

export const WEEKDAY_OPTIONS: { value: string; label: string; short: string }[] = [
  { value: "0", label: "Sunday", short: "Sun" },
  { value: "1", label: "Monday", short: "Mon" },
  { value: "2", label: "Tuesday", short: "Tue" },
  { value: "3", label: "Wednesday", short: "Wed" },
  { value: "4", label: "Thursday", short: "Thu" },
  { value: "5", label: "Friday", short: "Fri" },
  { value: "6", label: "Saturday", short: "Sat" },
];

export const PERIOD_CYCLE_MODE_OPTIONS: {
  value: PeriodCycleMode;
  label: string;
  sublabel: string;
}[] = [
  {
    value: "same-day",
    label: "Rolling (Same-Day)",
    sublabel: "Period ends on billing day",
  },
  {
    value: "next-day",
    label: "Next-Day Billing",
    sublabel: "Period ends day before",
  },
];

export function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export const MONTHLY_DAY_OPTIONS: {
  value: string;
  label: string;
  sublabel?: string;
}[] = Array.from({ length: 31 }, (_, i) => {
  const day = i + 1;
  const ord = formatOrdinal(day);
  if (day === 31) {
    return { value: String(day), label: `${ord} of month`, sublabel: "Last day" };
  }
  if (day === 29 || day === 30) {
    return {
      value: String(day),
      label: `${ord} of month`,
      sublabel: "Fits shorter months",
    };
  }
  return { value: String(day), label: `${ord} of month` };
});

function normalizePeriodMode(raw: unknown): PeriodCycleMode {
  if (raw === "next-day") return "next-day";
  // Map "same-day" as well as legacy "rolling"/"calendar" values to "same-day"
  return "same-day";
}

export function normalizeBillingSchedule(
  partial?: Partial<BillingSchedule> | null
): BillingSchedule {
  const cycle = partial?.defaultCycle;
  const defaultCycle: BillingCycle =
    cycle === "weekly" ||
    cycle === "monthly" ||
    cycle === "daily" ||
    cycle === "custom"
      ? cycle
      : DEFAULT_BILLING_SCHEDULE.defaultCycle;

  const rawWeekday = Number(partial?.weeklyBillingDay);
  const weeklyBillingDay =
    Number.isInteger(rawWeekday) && rawWeekday >= 0 && rawWeekday <= 6
      ? rawWeekday
      : DEFAULT_BILLING_SCHEDULE.weeklyBillingDay;

  const weeklyPeriodMode = normalizePeriodMode(partial?.weeklyPeriodMode);

  const rawMonthDay = Number(partial?.monthlyBillingDay);
  const monthlyBillingDay =
    Number.isInteger(rawMonthDay) && rawMonthDay >= 1 && rawMonthDay <= 31
      ? rawMonthDay
      : DEFAULT_BILLING_SCHEDULE.monthlyBillingDay;

  const monthlyPeriodMode = normalizePeriodMode(partial?.monthlyPeriodMode);

  return {
    defaultCycle,
    weeklyBillingDay,
    weeklyPeriodMode,
    monthlyBillingDay,
    monthlyPeriodMode,
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toYmd(year: number, monthIndex0: number, day: number): string {
  return `${year}-${pad2(monthIndex0 + 1)}-${pad2(day)}`;
}

export function extractYmd(value?: string | null): string {
  if (!value) return todayYmd();
  const [datePart] = value.split("T");
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart;
  }
  const dt = new Date(value);
  if (!Number.isNaN(dt.getTime())) {
    return toYmd(dt.getFullYear(), dt.getMonth(), dt.getDate());
  }
  return todayYmd();
}

export function parseYmd(value: string): {
  year: number;
  month: number;
  day: number;
} {
  const clean = extractYmd(value);
  const [yStr, mStr, dStr] = clean.split("-");
  const now = new Date();
  return {
    year: Number(yStr) || now.getFullYear(),
    month: (Number(mStr) || now.getMonth() + 1) - 1,
    day: Number(dStr) || now.getDate(),
  };
}

export function ymdToNoonIso(ymd: string): string {
  return `${extractYmd(ymd)}T12:00:00.000Z`;
}

export function todayYmd(): string {
  const now = new Date();
  return toYmd(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function clampDayOfMonth(
  year: number,
  monthIndex0: number,
  preferredDay: number
): number {
  const maxDay = getDaysInMonth(year, monthIndex0);
  return Math.min(Math.max(1, Math.round(preferredDay)), maxDay);
}

export function addDaysYmd(ymd: string, deltaDays: number): string {
  const { year, month, day } = parseYmd(ymd);
  const dt = new Date(year, month, day + deltaDays);
  return toYmd(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function diffDaysInclusive(startYmd: string, endYmd: string): number {
  const s = parseYmd(startYmd);
  const e = parseYmd(endYmd);
  const utcStart = Date.UTC(s.year, s.month, s.day);
  const utcEnd = Date.UTC(e.year, e.month, e.day);
  const diff = Math.round((utcEnd - utcStart) / 86_400_000);
  return Math.max(1, diff + 1);
}

export function normalizeDateRange(
  startYmd: string,
  endYmd: string
): { periodStart: string; periodEnd: string } {
  const s = extractYmd(startYmd);
  const e = extractYmd(endYmd);
  return s <= e
    ? { periodStart: s, periodEnd: e }
    : { periodStart: e, periodEnd: s };
}

/**
 * Next (or same-day) occurrence of the user's preferred weekly billing day (0=Sun..6=Sat).
 */
export function getNextWeeklyBillingDate(
  weeklyBillingDay: number,
  refYmd = todayYmd()
): string {
  const { year, month, day } = parseYmd(refYmd);
  const currentDow = new Date(year, month, day).getDay();
  const targetDow = ((weeklyBillingDay % 7) + 7) % 7;
  const delta = (targetDow - currentDow + 7) % 7;
  return addDaysYmd(refYmd, delta);
}

/**
 * Current month's clamped billing date if today <= that date, otherwise next month's clamped billing date.
 */
export function getNextMonthlyBillingDate(
  monthlyBillingDay: number,
  refYmd = todayYmd()
): string {
  const { year, month, day } = parseYmd(refYmd);
  const thisMonthClamped = clampDayOfMonth(year, month, monthlyBillingDay);
  if (day <= thisMonthClamped) {
    return toYmd(year, month, thisMonthClamped);
  }
  const nextMonth = month === 11 ? 0 : month + 1;
  const nextYear = month === 11 ? year + 1 : year;
  const nextMonthClamped = clampDayOfMonth(
    nextYear,
    nextMonth,
    monthlyBillingDay
  );
  return toYmd(nextYear, nextMonth, nextMonthClamped);
}

/**
 * Computes the default covered date range [periodStart, periodEnd] for a given cycle & billing date.
 */
export function computePeriodForBillingDate(
  cycle: BillingCycle,
  billingDateYmd: string,
  schedule: BillingSchedule
): { periodStart: string; periodEnd: string } {
  const cleanDate = extractYmd(billingDateYmd);

  if (cycle === "daily") {
    return { periodStart: cleanDate, periodEnd: cleanDate };
  }

  if (cycle === "weekly") {
    if (schedule.weeklyPeriodMode === "next-day") {
      // Period covers the 7 days ending the day BEFORE the billing date
      return {
        periodStart: addDaysYmd(cleanDate, -7),
        periodEnd: addDaysYmd(cleanDate, -1),
      };
    }
    // Rolling same-day: 7 days ending ON the billing date
    return {
      periodStart: addDaysYmd(cleanDate, -6),
      periodEnd: cleanDate,
    };
  }

  if (cycle === "monthly") {
    const { year, month, day } = parseYmd(cleanDate);
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;

    // If the billing date matches this month's clamped preferred day (e.g. Feb 28 for preferred 31),
    // preserve the preferred day when clamping the previous month (Jan 31 -> +1 day = Feb 1).
    const clampedPreferredThisMonth = clampDayOfMonth(
      year,
      month,
      schedule.monthlyBillingDay
    );
    const effectiveAnchorDay =
      day === clampedPreferredThisMonth ? schedule.monthlyBillingDay : day;
    const prevClampedDay = clampDayOfMonth(
      prevYear,
      prevMonth,
      effectiveAnchorDay
    );
    const prevBillingDate = toYmd(prevYear, prevMonth, prevClampedDay);

    if (schedule.monthlyPeriodMode === "next-day") {
      // Period runs from previous billing date through the day BEFORE the current billing date
      // (e.g. preferred day 1st -> Dec 1 – Dec 31, billed Jan 1)
      const periodEnd = addDaysYmd(cleanDate, -1);
      return normalizeDateRange(prevBillingDate, periodEnd);
    }

    // Rolling same-day: (previous month's clamped billing date + 1 day) -> current billing date
    // (e.g. preferred day 31st -> Feb 1 – Feb 28, billed Feb 28; Mar 1 – Mar 31, billed Mar 31)
    const periodStart = addDaysYmd(prevBillingDate, 1);
    return normalizeDateRange(periodStart, cleanDate);
  }

  // Custom default seed: 7-day window ending on billing date
  return {
    periodStart: addDaysYmd(cleanDate, -6),
    periodEnd: cleanDate,
  };
}

/**
 * Builds the default Billing Date + Period Start/End for a new bill in the given cycle.
 */
export function buildDefaultBillDates(
  cycle: BillingCycle,
  schedule: BillingSchedule,
  refYmd = todayYmd()
): { billingDate: string; periodStart: string; periodEnd: string } {
  let billingDate = refYmd;
  if (cycle === "weekly") {
    billingDate = getNextWeeklyBillingDate(schedule.weeklyBillingDay, refYmd);
  } else if (cycle === "monthly") {
    billingDate = getNextMonthlyBillingDate(schedule.monthlyBillingDay, refYmd);
  } else if (cycle === "daily" || cycle === "custom") {
    billingDate = refYmd;
  }

  const { periodStart, periodEnd } = computePeriodForBillingDate(
    cycle,
    billingDate,
    schedule
  );

  return { billingDate, periodStart, periodEnd };
}

export function getBillingCycleLabel(cycle?: BillingCycle): string {
  switch (cycle) {
    case "weekly":
      return "Weekly";
    case "monthly":
      return "Monthly";
    case "daily":
      return "Daily";
    case "custom":
      return "Custom";
    default:
      return "Custom";
  }
}

export function formatDateLong(ymd: string): string {
  const { year, month, day } = parseYmd(ymd);
  return new Date(year, month, day).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateShort(ymd: string): string {
  const { year, month, day } = parseYmd(ymd);
  return new Date(year, month, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateWithWeekday(ymd: string): string {
  const { year, month, day } = parseYmd(ymd);
  return new Date(year, month, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getWeekdayName(dayIndex: number, format: "long" | "short" = "long"): string {
  const normalized = ((dayIndex % 7) + 7) % 7;
  const entry = WEEKDAY_OPTIONS[normalized] || WEEKDAY_OPTIONS[0];
  return format === "short" ? entry.short : entry.label;
}

export function formatDateRange(
  startYmd?: string,
  endYmd?: string,
  style: "short" | "long" = "short"
): string {
  if (!startYmd && !endYmd) return "";
  const s = extractYmd(startYmd || endYmd);
  const e = extractYmd(endYmd || startYmd);
  const fmtMonth = style === "long" ? "long" : "short";

  const sp = parseYmd(s);
  const ep = parseYmd(e);
  const sDate = new Date(sp.year, sp.month, sp.day);
  const eDate = new Date(ep.year, ep.month, ep.day);

  if (s === e) {
    return sDate.toLocaleDateString("en-US", {
      month: fmtMonth,
      day: "numeric",
      year: "numeric",
    });
  }

  if (sp.year === ep.year) {
    const startPart = sDate.toLocaleDateString("en-US", {
      month: fmtMonth,
      day: "numeric",
    });
    const endPart = eDate.toLocaleDateString("en-US", {
      month: fmtMonth,
      day: "numeric",
      year: "numeric",
    });
    return `${startPart} - ${endPart}`;
  }

  const startPart = sDate.toLocaleDateString("en-US", {
    month: fmtMonth,
    day: "numeric",
    year: "numeric",
  });
  const endPart = eDate.toLocaleDateString("en-US", {
    month: fmtMonth,
    day: "numeric",
    year: "numeric",
  });
  return `${startPart} - ${endPart}`;
}

export function buildUniformBillTitle(billingDateYmd: string): string {
  return `Work Bill - ${formatDateLong(billingDateYmd)}`;
}
