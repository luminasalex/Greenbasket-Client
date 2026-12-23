import { NextRequest } from "next/server";
import { redirectGatewayReturn } from "../_callback";

export function POST(request: NextRequest) {
  return redirectGatewayReturn(request, "cancelled");
}

export function GET(request: NextRequest) {
  return redirectGatewayReturn(request, "cancelled");
}
