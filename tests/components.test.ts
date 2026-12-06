import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import CategoryChips from '../src/components/CategoryChips.astro';

describe('CategoryChips', () => {
  it('renders nothing for a post with no categories', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CategoryChips, { props: { categories: [] } });
    expect(html.trim()).toBe('');
  });

  it('renders a linked chip per category', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(CategoryChips, { props: { categories: ['C#', 'SQL Server'] } });
    expect(html).toContain('href="/categories/c/"');
    expect(html).toContain('href="/categories/sql-server/"');
  });
});
