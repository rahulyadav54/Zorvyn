import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { transactionsTable } from "@workspace/db";
import { eq, and, like, gte, lte, sql } from "drizzle-orm";
import {
  ListTransactionsQueryParams,
  CreateTransactionBody,
  UpdateTransactionBody,
  GetTransactionParams,
  UpdateTransactionParams,
  DeleteTransactionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const parsed = ListTransactionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { category, type, search, sortBy, sortOrder, startDate, endDate } = parsed.data;

  let query = db.select().from(transactionsTable);

  const filters: ReturnType<typeof eq>[] = [];

  if (category) filters.push(eq(transactionsTable.category, category));
  if (type) filters.push(eq(transactionsTable.type, type));
  if (search) filters.push(like(transactionsTable.description, `%${search}%`));
  if (startDate) filters.push(gte(transactionsTable.date, startDate));
  if (endDate) filters.push(lte(transactionsTable.date, endDate));

  const rows = await (filters.length > 0
    ? query.where(and(...filters))
    : query);

  let result = rows.map((r) => ({
    ...r,
    amount: parseFloat(r.amount),
    date: r.date,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  if (sortBy) {
    result.sort((a, b) => {
      let aVal: string | number = a[sortBy as keyof typeof a] as string | number;
      let bVal: string | number = b[sortBy as keyof typeof b] as string | number;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortOrder === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      const aNum = Number(aVal);
      const bNum = Number(bVal);
      return sortOrder === "asc" ? aNum - bNum : bNum - aNum;
    });
  } else {
    result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  res.json(result);
});

router.post("/", async (req, res) => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { date, description, amount, category, type } = parsed.data;

  const [inserted] = await db
    .insert(transactionsTable)
    .values({
      date,
      description,
      amount: String(amount),
      category,
      type,
    })
    .returning();

  res.status(201).json({
    ...inserted,
    amount: parseFloat(inserted.amount),
    date: inserted.date,
    createdAt: inserted.createdAt.toISOString(),
    updatedAt: inserted.updatedAt.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const parsed = GetTransactionParams.safeParse({ id: parseInt(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [row] = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.id, parsed.data.id));

  if (!row) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json({
    ...row,
    amount: parseFloat(row.amount),
    date: row.date,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

router.put("/:id", async (req, res) => {
  const paramsParsed = UpdateTransactionParams.safeParse({ id: parseInt(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const bodyParsed = UpdateTransactionBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  const { date, description, amount, category, type } = bodyParsed.data;

  if (date !== undefined) updateData.date = date;
  if (description !== undefined) updateData.description = description;
  if (amount !== undefined) updateData.amount = String(amount);
  if (category !== undefined) updateData.category = category;
  if (type !== undefined) updateData.type = type;

  const [updated] = await db
    .update(transactionsTable)
    .set(updateData)
    .where(eq(transactionsTable.id, paramsParsed.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  res.json({
    ...updated,
    amount: parseFloat(updated.amount),
    date: updated.date,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteTransactionParams.safeParse({ id: parseInt(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  await db
    .delete(transactionsTable)
    .where(eq(transactionsTable.id, parsed.data.id));

  res.status(204).send();
});

export default router;
