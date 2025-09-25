import { httpAction } from "../../_generated/server";
import { internal } from "../../_generated/api";
import CryptoJS from "crypto-js";

function timingSafeEqualHex(aHex: string, bHex: string): boolean {
	if (aHex.length !== bHex.length) return false;
	let result = 0;
	for (let i = 0; i < aHex.length; i++) {
		// XOR character codes to avoid early-exit timing differences
		result |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i);
	}
	return result === 0;
}

export const nylasWebhook = httpAction(async (ctx, request) => {
	const url = new URL(request.url);
	const method = request.method.toUpperCase();

	// Nylas verification: respond with the challenge query param
	if (method === "GET") {
		const challenge = url.searchParams.get("challenge");
		if (challenge) {
			console.log("[Nylas] Verification challenge received", { challenge });
			return new Response(challenge, {
				status: 200,
				headers: { "content-type": "text/plain" },
			});
		}
		console.warn("[Nylas] GET /webhooks/nylas without challenge query param");
		return new Response("Missing challenge", { status: 400 });
	}

	if (method !== "POST") {
		return new Response("Method Not Allowed", { status: 405 });
	}

	console.log("[Nylas] POST /webhooks/nylas received");
	const rawBody = await request.text();

	// Signature verification (Nylas sends x-nylas-signature HMAC-SHA256 of raw body)
	const signatureHeader = request.headers.get("x-nylas-signature") || request.headers.get("X-Nylas-Signature");
	const webhookSecret = process.env.WEBHOOK_SECRET ?? process.env.NYLAS_WEBHOOK_SECRET;

	if (!webhookSecret) {
		console.error("[Nylas] Missing WEBHOOK_SECRET/NYLAS_WEBHOOK_SECRET env var");
		return new Response("Server misconfigured: missing WEBHOOK_SECRET", { status: 500 });
	}

	if (!signatureHeader) {
		console.warn("[Nylas] Missing x-nylas-signature header");
		return new Response("Missing signature", { status: 401 });
	}

	try {
		const computed = CryptoJS.HmacSHA256(rawBody, webhookSecret).toString(CryptoJS.enc.Hex);
		const provided = signatureHeader.trim();
		const ok = timingSafeEqualHex(computed, provided);
		if (!ok) {
			console.warn("[Nylas] Invalid signature", { provided });
			return new Response("Invalid signature", { status: 401 });
		}
	} catch (err) {
		console.error("[Nylas] Signature verification failed", err);
		return new Response("Signature verification failed", { status: 401 });
	}

	// Parse JSON after verifying signature
	let payload: any;
	try {
		payload = JSON.parse(rawBody);
	} catch (e) {
		console.warn("[Nylas] Invalid JSON payload", e);
		return new Response("Invalid JSON", { status: 400 });
	}

	console.log("[Nylas] Webhook payload", payload);
	const type = payload?.type ?? payload?.data?.type;
	const data = payload?.data ?? {};
	const obj = data?.object ?? data; // prefer data.object from your sample
	// Prefer grant_id/id from object; fallbacks retained
	const grantIdFromEvent: string | undefined = (obj?.grant_id ?? data?.grant_id ?? payload?.grant_id) ?? undefined;
	const accountId: string | undefined = (obj?.account_id ?? data?.account_id ?? payload?.account_id) ?? undefined;
	const messageId: string | undefined = (obj?.id ?? obj?.message_id ?? data?.id ?? data?.message_id ?? payload?.message_id ?? payload?.id) ?? undefined;

	console.log("[Nylas] Webhook event accepted", { type, messageId, accountId, grantIdFromEvent });

	// Only handle new messages
	if (type === "message.created" && messageId) {
		try {
			console.log("[Nylas] Handling message.created event", { messageId });
			// Resolve grantId: event > account lookup > grant lookup by grantId
			let grantId: string | undefined = grantIdFromEvent;
			if (!grantId && accountId) {
				const grantByAccount = await ctx.runQuery(internal.domains.integrations.nylasGrants.getGrantByAccountId, { accountId });
				grantId = (grantByAccount as any)?.grantId;
			}
			if (!grantId && grantIdFromEvent) {
				const grantByGrant = await ctx.runQuery(internal.domains.integrations.nylasGrants.getGrantByGrantId, { grantId: grantIdFromEvent });
				grantId = (grantByGrant as any)?.grantId;
			}

			// Determine if this is received vs sent
			const folders: string[] = Array.isArray(obj?.folders) ? obj.folders : [];
			const foldersLower = folders.map(f => String(f).toUpperCase());
			const toEmails: string[] = Array.isArray(obj?.to) ? obj.to.map((r: any) => (r?.email || '').toLowerCase()) : [];
			const fromEmails: string[] = Array.isArray(obj?.from) ? obj.from.map((r: any) => (r?.email || '').toLowerCase()) : [];

			let userEmailLower: string | undefined;
			if (grantId) {
				const g = await ctx.runQuery(internal.domains.integrations.nylasGrants.getGrantByGrantId, { grantId });
				userEmailLower = ((g as any)?.email || '').toLowerCase() || undefined;
			}

			const inInbox = foldersLower.includes('INBOX');
			const inSent = foldersLower.includes('SENT');
			const deliveredToUser = userEmailLower ? toEmails.includes(userEmailLower) : false;
			const sentByUser = userEmailLower ? fromEmails.includes(userEmailLower) : inSent;
			const isReceived = (inInbox || deliveredToUser) && !sentByUser;

			if (!isReceived) {
				console.log('[Nylas] Ignored non-received message', { messageId, folders });
				return new Response('ok', { status: 200 });
			}

			// If body is already present on the event, store directly without API call
			if (obj?.body) {
				await ctx.runMutation(internal.domains.integrations.storeEmail.storeEmail, {
					accountId: accountId ?? "unknown",
					messageId,
					threadId: obj.thread_id ?? data.thread_id,
					subject: obj.subject ?? data.subject,
					from: obj.from ?? data.from,
					to: obj.to ?? data.to,
					receivedAt: (obj.date ?? data.date) ? Number(obj.date ?? data.date) : undefined,
					body: obj.body,
					raw: obj,
				});
				console.log("[Nylas] Stored email (from webhook body)", { messageId });
			} else {
				// Fall back to fetching full message if body not present
				if (!grantId) {
					const allGrants = await ctx.runQuery(internal.domains.integrations.nylasGrants.listGrants, {});
					for (const g of allGrants as any[]) {
						try {
							const probe: any = await ctx.runAction(internal.domains.integrations.nylasApi.fetchMessageDetail, { grantId: g.grantId, messageId });
							if (probe?.data?.id) {
								grantId = g.grantId;
								break;
							}
						} catch {}
					}
				}

				if (!grantId) {
					console.warn("[Nylas] No grantId resolved for message", { accountId, grantIdFromEvent });
				} else {
					const detail: any = await ctx.runAction(internal.domains.integrations.nylasApi.fetchMessageDetail, { grantId, messageId });
					const d = detail?.data ?? {};
					await ctx.runMutation(internal.domains.integrations.storeEmail.storeEmail, {
						accountId: accountId ?? (d?.account_id ?? "unknown"),
						messageId,
						threadId: d.thread_id ?? data.thread_id,
						subject: d.subject ?? data.subject,
						from: d.from ?? data.from,
						to: d.to ?? data.to,
						receivedAt: (d.date ?? data.date) ? Number(d.date ?? data.date) : undefined,
						body: d.body ?? d.snippet ?? undefined,
						raw: d,
					});
					console.log("[Nylas] Stored email", { messageId });
				}
			}
		} catch (e) {
			console.error("[Nylas] Failed to fetch/store message detail", e);
		}
	}

	return new Response("ok", { status: 200 });
});
