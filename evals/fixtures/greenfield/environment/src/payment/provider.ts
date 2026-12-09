export interface ChargeRequest {
  token: string;
  amountCents: number;
  idempotencyKey: string;
}

export type ChargeResult = { ok: true; id: string } | { ok: false; reason: string };

export interface PaymentProvider {
  charge(request: ChargeRequest): Promise<ChargeResult>;
}
