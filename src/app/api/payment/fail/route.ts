import { NextRequest } from "next/server";
import { redirectGatewayReturn } from "../_callback";

export function POST(request: NextRequest) {
  return redirectGatewayReturn(request, "failure");
}

export function GET(request: NextRequest) {
  return redirectGatewayReturn(request, "failure");
}
