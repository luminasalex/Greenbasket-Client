import { NextRequest } from "next/server";
import { redirectGatewayReturn } from "../_callback";

export function POST(request: NextRequest) {
  return redirectGatewayReturn(request, "cancelled");
}
