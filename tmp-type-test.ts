import { authClient } from "./src/lib/auth";
type P0 = Parameters<typeof authClient.requestPasswordReset>[0];
declare const x: P0;
const s: string = x;
