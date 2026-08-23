import { describe, it, expect } from 'vitest';
import { buildPaginationArgs, formatPaginatedResponse } from '../../src/utils/pagination';

describe('Pagination Helper', () => {
  describe('buildPaginationArgs', () => {
    it('should return default pagination without cursor', () => {
      const args = buildPaginationArgs({ limit: 20 });
      
      expect(args).toEqual({
        take: 21, // limit + 1 for next-page detection
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should include cursor and skip when cursor is provided', () => {
      const cursor = '550e8400-e29b-41d4-a716-446655440000';
      const args = buildPaginationArgs({ cursor, limit: 10 });

      expect(args).toEqual({
        take: 11,
        skip: 1,
        cursor: { id: cursor },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should handle custom limit', () => {
      const args = buildPaginationArgs({ limit: 50 });
      expect(args.take).toBe(51);
    });
  });

  describe('formatPaginatedResponse', () => {
    it('should return data with null next_cursor when no more items', () => {
      const items = [
        { id: '1', name: 'Item 1' },
        { id: '2', name: 'Item 2' },
      ];

      const result = formatPaginatedResponse(items, 5);

      expect(result).toEqual({
        data: items,
        next_cursor: null,
      });
    });

    it('should return next_cursor when there are more items', () => {
      // 3 items means there are more (limit was 2, we fetched limit+1=3)
      const items = [
        { id: '1', name: 'Item 1' },
        { id: '2', name: 'Item 2' },
        { id: '3', name: 'Item 3' }, // Extra item for next-page detection
      ];

      const result = formatPaginatedResponse(items, 2);

      expect(result.data).toHaveLength(2);
      expect(result.next_cursor).toBe('2'); // Last item in returned data
    });

    it('should handle empty results', () => {
      const result = formatPaginatedResponse([], 20);

      expect(result).toEqual({
        data: [],
        next_cursor: null,
      });
    });

    it('should handle exactly limit items (no more pages)', () => {
      const items = [
        { id: '1', name: 'Item 1' },
        { id: '2', name: 'Item 2' },
      ];

      const result = formatPaginatedResponse(items, 2);

      expect(result.data).toHaveLength(2);
      expect(result.next_cursor).toBeNull();
    });
  });
});
