import { internalMutation } from "../../_generated/server";
import { v } from "convex/values";

export const storeEmail = internalMutation({
	args: {
		accountId: v.string(),
		messageId: v.string(),
		threadId: v.optional(v.string()),
		subject: v.optional(v.string()),
		from: v.optional(v.array(v.object({ name: v.optional(v.string()), email: v.string() }))),
		to: v.optional(v.array(v.object({ name: v.optional(v.string()), email: v.string() }))),
		receivedAt: v.optional(v.number()),
		body: v.optional(v.string()),
		raw: v.optional(v.any()),
	},
	handler: async (ctx, args) => {
		await ctx.db.insert("emails", args);
		return true;
	},
});
