// NOTE: You can remove this file. Declaring the shape
// of the database is entirely optional in Convex.
// See https://docs.convex.dev/database/schemas.

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema(
	{
		emails: defineTable({
			accountId: v.string(),
			messageId: v.string(),
			threadId: v.optional(v.string()),
			subject: v.optional(v.string()),
			from: v.optional(v.array(v.object({ name: v.optional(v.string()), email: v.string() }))),
			to: v.optional(v.array(v.object({ name: v.optional(v.string()), email: v.string() }))),
			receivedAt: v.optional(v.number()),
			body: v.optional(v.string()),
			raw: v.optional(v.any()),
		}),
		nylasGrants: defineTable({
			accountId: v.string(),
			grantId: v.string(),
			email: v.optional(v.string()),
		}).index("by_accountId", ["accountId"]).index("by_grantId", ["grantId"]),
	},
	{ schemaValidation: true }
);
