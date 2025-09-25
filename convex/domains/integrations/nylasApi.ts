import { internalAction } from "../../_generated/server";
import { v } from "convex/values";

export const fetchMessageDetail = internalAction({
	args: { grantId: v.string(), messageId: v.string(), region: v.optional(v.string()) },
	handler: async (ctx, { grantId, messageId, region }) => {
		const base = (region ?? process.env.NYLAS_REGION ?? "us") === "eu"
			? "https://api.eu.nylas.com"
			: (process.env.NYLAS_API_BASE ?? "https://api.us.nylas.com");
		const url = `${base}/v3/messages/${encodeURIComponent(messageId)}?view=raw`;
		const res = await fetch(url, {
			method: "GET",
			headers: {
				"Authorization": `Bearer ${grantId}`,
				"Content-Type": "application/json",
			},
		});
		if (!res.ok) {
			const text = await res.text();
			throw new Error(`Nylas message fetch failed: ${res.status} ${text}`);
		}
		return await res.json();
	},
});
