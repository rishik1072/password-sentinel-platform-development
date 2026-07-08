import { z } from "zod";

export const vaultItemSchema = z.object({
  title: z.string().min(1).max(160),
  username: z.string().max(160).optional().nullable(),
  url: z.string().max(500).optional().nullable(),
  notes: z.string().max(4000).optional().nullable(),
  tags: z.array(z.string().max(40)).max(20).default([]),
  favorite: z.boolean().default(false),
  password: z.string().min(1).max(512),
  folderId: z.string().uuid().optional().nullable(),
});

export type VaultItemInput = z.infer<typeof vaultItemSchema>;
