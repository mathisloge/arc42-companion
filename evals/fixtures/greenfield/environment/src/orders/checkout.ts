import type { Request, Response } from "express";
import type { Pool } from "pg";
import { PayflowClient } from "../payment/client";

const payments = new PayflowClient(process.env.PAYFLOW_API_KEY ?? "");

// The browser sends the card to the provider's hosted fields and gets a token back.
// Card numbers never reach this service and are never logged.
export async function checkout(db: Pool, req: Request, res: Response): Promise<void> {
  const { cartId, paymentToken } = req.body as { cartId: string; paymentToken: string };
  const cart = await db.query("SELECT total_cents FROM carts WHERE id = $1", [cartId]);
  if (cart.rowCount === 0) {
    res.status(404).json({ error: "unknown cart" });
    return;
  }
  const charge = await payments.charge({
    token: paymentToken,
    amountCents: cart.rows[0].total_cents,
    idempotencyKey: cartId,
  });
  if (!charge.ok) {
    res.status(402).json({ error: "payment declined" });
    return;
  }
  await db.query("UPDATE carts SET status = 'paid', charge_id = $2 WHERE id = $1", [cartId, charge.id]);
  res.json({ status: "paid" });
}
