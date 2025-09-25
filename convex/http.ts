import { httpRouter } from "convex/server";
import { nylasWebhook } from "./domains/integrations/nylasWebhook";

const http = httpRouter();

http.route({ path: "/webhooks/nylas", method: "GET", handler: nylasWebhook });
http.route({ path: "/webhooks/nylas", method: "POST", handler: nylasWebhook });

export default http;
