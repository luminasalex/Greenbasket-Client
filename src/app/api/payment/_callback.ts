import { NextRequest, NextResponse } from "next/server";

type PaymentOutcome = "success" | "failure" | "cancelled";

export async function redirectGatewayReturn(
  request: NextRequest,
  outcome: PaymentOutcome,
): Promise<NextResponse> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16_384) {
    return redirect(request, outcome, null, null);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (
    !contentType.toLowerCase().includes("application/x-www-form-urlencoded")
  ) {
    return redirect(request, outcome, null, null);
  }

  const body = await request.text();
  if (body.length > 16_384) {
    return redirect(request, outcome, null, null);
  }

  const fields = new URLSearchParams(body);
  const transactionId = boundedField(fields.get("tran_id"));
  const validationId =
    outcome === "success" ? boundedField(fields.get("val_id")) : null;
  return redirect(request, outcome, transactionId, validationId);
}

function boundedField(value: string | null): string | null {
  if (!value || value.length > 128 || /[\u0000-\u001f]/.test(value)) {
    return null;
  }
  return value;
}

function redirect(
  request: NextRequest,
  outcome: PaymentOutcome,
  transactionId: string | null,
  validationId: string | null,
): NextResponse {
  const path =
    outcome === "success"
      ? "/checkout/payment/success"
      : outcome === "cancelled"
        ? "/checkout/payment/cancelled"
        : "/checkout/payment/failure";
  const target = new URL(path, request.url);
  if (transactionId) target.searchParams.set("tran_id", transactionId);
  if (validationId) target.searchParams.set("val_id", validationId);
  return NextResponse.redirect(target, 303);
}
