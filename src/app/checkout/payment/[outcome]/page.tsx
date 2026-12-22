"use client";

import { useParams } from "next/navigation";
import PaymentResultPage, {
  type PaymentResultOutcome,
} from "../payment-result";

const outcomes: PaymentResultOutcome[] = ["success", "failure", "cancelled"];

export default function PaymentOutcomePage() {
  const params = useParams<{ outcome: string }>();
  const outcome = outcomes.includes(params.outcome as PaymentResultOutcome)
    ? (params.outcome as PaymentResultOutcome)
    : "failure";

  return <PaymentResultPage outcome={outcome} />;
}
