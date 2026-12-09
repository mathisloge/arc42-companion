import type { Request, Response } from "express";
import type { Pool } from "pg";

// nginx gives up after 3 s, so the query has to give up before that.
const SEARCH_TIMEOUT_MS = 2500;

export async function search(db: Pool, req: Request, res: Response): Promise<void> {
  const term = String(req.query.q ?? "").trim();
  if (term.length === 0) {
    res.json({ items: [] });
    return;
  }
  const client = await db.connect();
  try {
    await client.query(`SET statement_timeout = ${SEARCH_TIMEOUT_MS}`);
    const result = await client.query(
      "SELECT id, name, price_cents FROM products WHERE search @@ plainto_tsquery($1) LIMIT 24",
      [term],
    );
    res.json({ items: result.rows });
  } finally {
    client.release();
  }
}
