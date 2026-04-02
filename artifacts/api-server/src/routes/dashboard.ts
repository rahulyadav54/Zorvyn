import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { transactionsTable } from "@workspace/db";
import { eq, sql, and, gte, lte } from "drizzle-orm";

const router: IRouter = Router();

router.get("/summary", async (_req, res) => {
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    .toISOString()
    .split("T")[0];
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
    .toISOString()
    .split("T")[0];

  const allRows = await db.select().from(transactionsTable);

  let totalIncome = 0;
  let totalExpenses = 0;
  let thisMonthIncome = 0;
  let thisMonthExpenses = 0;
  let lastMonthIncome = 0;
  let lastMonthExpenses = 0;

  for (const row of allRows) {
    const amount = parseFloat(row.amount);
    if (row.type === "income") {
      totalIncome += amount;
      if (row.date >= thisMonthStart) thisMonthIncome += amount;
      if (row.date >= lastMonthStart && row.date <= lastMonthEnd) lastMonthIncome += amount;
    } else {
      totalExpenses += amount;
      if (row.date >= thisMonthStart) thisMonthExpenses += amount;
      if (row.date >= lastMonthStart && row.date <= lastMonthEnd) lastMonthExpenses += amount;
    }
  }

  res.json({
    totalBalance: totalIncome - totalExpenses,
    totalIncome,
    totalExpenses,
    transactionCount: allRows.length,
    thisMonthIncome,
    thisMonthExpenses,
    lastMonthIncome,
    lastMonthExpenses,
  });
});

router.get("/balance-trend", async (_req, res) => {
  const now = new Date();
  const months: { month: string; start: string; end: string }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = d.toISOString().split("T")[0];
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split("T")[0];
    const label = d.toLocaleString("default", { month: "short", year: "numeric" });
    months.push({ month: label, start, end });
  }

  const allRows = await db.select().from(transactionsTable);

  const trend = months.map(({ month, start, end }) => {
    let income = 0;
    let expenses = 0;
    for (const row of allRows) {
      if (row.date >= start && row.date <= end) {
        const amount = parseFloat(row.amount);
        if (row.type === "income") income += amount;
        else expenses += amount;
      }
    }
    return { month, income, expenses, balance: income - expenses };
  });

  res.json(trend);
});

router.get("/category-breakdown", async (_req, res) => {
  const rows = await db.select().from(transactionsTable).where(eq(transactionsTable.type, "expense"));

  const map: Record<string, { total: number; count: number }> = {};
  let grand = 0;

  for (const row of rows) {
    const amount = parseFloat(row.amount);
    if (!map[row.category]) map[row.category] = { total: 0, count: 0 };
    map[row.category].total += amount;
    map[row.category].count += 1;
    grand += amount;
  }

  const result = Object.entries(map)
    .map(([category, { total, count }]) => ({
      category,
      total,
      count,
      percentage: grand > 0 ? Math.round((total / grand) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  res.json(result);
});

router.get("/insights", async (_req, res) => {
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    .toISOString()
    .split("T")[0];
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
    .toISOString()
    .split("T")[0];

  const allRows = await db.select().from(transactionsTable);

  let topCategory = "";
  let topAmount = 0;
  const categoryMap: Record<string, number> = {};

  let thisMonthIncome = 0;
  let thisMonthExpenses = 0;
  let lastMonthIncome = 0;
  let lastMonthExpenses = 0;
  let totalAmount = 0;
  let biggestExpense: (typeof allRows)[0] | undefined;
  let totalIncome = 0;

  for (const row of allRows) {
    const amount = parseFloat(row.amount);
    totalAmount += amount;

    if (row.type === "expense") {
      categoryMap[row.category] = (categoryMap[row.category] ?? 0) + amount;
      if (!biggestExpense || amount > parseFloat(biggestExpense.amount)) {
        biggestExpense = row;
      }
    }
    if (row.type === "income") totalIncome += amount;

    if (row.date >= thisMonthStart) {
      if (row.type === "income") thisMonthIncome += amount;
      else thisMonthExpenses += amount;
    }
    if (row.date >= lastMonthStart && row.date <= lastMonthEnd) {
      if (row.type === "income") lastMonthIncome += amount;
      else lastMonthExpenses += amount;
    }
  }

  for (const [cat, total] of Object.entries(categoryMap)) {
    if (total > topAmount) {
      topAmount = total;
      topCategory = cat;
    }
  }

  const monthOverMonthExpenseChange =
    lastMonthExpenses > 0
      ? ((thisMonthExpenses - lastMonthExpenses) / lastMonthExpenses) * 100
      : 0;
  const monthOverMonthIncomeChange =
    lastMonthIncome > 0
      ? ((thisMonthIncome - lastMonthIncome) / lastMonthIncome) * 100
      : 0;

  const totalExpenses = Object.values(categoryMap).reduce((a, b) => a + b, 0);
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpenses) / totalIncome) * 100 : 0;

  res.json({
    topSpendingCategory: topCategory || "N/A",
    topSpendingAmount: topAmount,
    monthOverMonthExpenseChange,
    monthOverMonthIncomeChange,
    averageTransactionAmount: allRows.length > 0 ? totalAmount / allRows.length : 0,
    biggestExpense: biggestExpense
      ? {
          ...biggestExpense,
          amount: parseFloat(biggestExpense.amount),
          date: biggestExpense.date,
          createdAt: biggestExpense.createdAt.toISOString(),
          updatedAt: biggestExpense.updatedAt.toISOString(),
        }
      : undefined,
    savingsRate,
  });
});

export default router;
