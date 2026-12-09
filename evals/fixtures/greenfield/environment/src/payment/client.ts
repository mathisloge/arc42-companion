import type { ChargeRequest, ChargeResult, PaymentProvider } from "./provider";

const PAYFLOW_URL = "https://api.payflow.example/v2/charges";
const PAYFLOW_TIMEOUT_MS = 2500;

export class PayflowClient implements PaymentProvider {
  constructor(private readonly apiKey: string) {}

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    const response = await fetch(PAYFLOW_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Idempotency-Key": request.idempotencyKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token: request.token, amount: request.amountCents }),
      signal: AbortSignal.timeout(PAYFLOW_TIMEOUT_MS),
    });
    if (!response.ok) {
      return { ok: false, reason: `payflow answered ${response.status}` };
    }
    const body = (await response.json()) as { id: string };
    return { ok: true, id: body.id };
  }
}
