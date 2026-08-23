import { z } from 'zod';

export const paginationSchema = z.object({
  cursor: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationParams = z.infer<typeof paginationSchema>;

export function buildPaginationArgs(params: PaginationParams) {
  const { cursor, limit } = params;

  return {
    take: limit + 1, 
    ...(cursor
      ? {
          skip: 1,
          cursor: { id: cursor },
        }
      : {}),
    orderBy: { createdAt: 'desc' as const },
  };
}
export function formatPaginatedResponse<T extends { id: string }>(
  items: T[],
  limit: number
) {
  const hasMore = items.length > limit;
  const data = hasMore ? items.slice(0, limit) : items;
  const nextCursor = hasMore ? data[data.length - 1]?.id ?? null : null;

  return {
    data,
    next_cursor: nextCursor,
  };
}
