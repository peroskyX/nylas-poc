import { internalQuery } from "../../_generated/server";
import { v } from "convex/values";

export const getGrantByAccountId = internalQuery({
	args: { accountId: v.string() },
	handler: async (ctx, { accountId }) => {
		const grants = await ctx.db
			.query("nylasGrants")
			.withIndex("by_accountId", (q) => q.eq("accountId", accountId))
			.collect();
		return grants[0] ?? null;
	},
});

export const getGrantByGrantId = internalQuery({
	args: { grantId: v.string() },
	handler: async (ctx, { grantId }) => {
		const grants = await ctx.db
			.query("nylasGrants")
			.withIndex("by_grantId", (q) => q.eq("grantId", grantId))
			.collect();
		return grants[0] ?? null;
	},
});

export const listGrants = internalQuery({
	args: {},
	handler: async (ctx) => {
		const grants = await ctx.db.query("nylasGrants").collect();
		return grants.map(g => ({ accountId: g.accountId, grantId: g.grantId, email: g.email }));
	},
});
