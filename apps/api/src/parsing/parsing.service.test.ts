import { describe, expect, it } from 'vitest';
import { ParsingService } from './parsing.service.ts';

const service = new ParsingService();

describe('ParsingService', () => {
  it('extracts TypeScript declarations with line numbers', async () => {
    const source = [
      'export interface SearchHit {',
      '  id: string;',
      '}',
      '',
      'export async function search(query: string): Promise<SearchHit[]> {',
      '  return [];',
      '}',
      '',
      'export class Indexer {',
      '  run(): void {}',
      '}',
      '',
    ].join('\n');

    const parsed = await service.parseFile('src/search.ts', source);

    expect(parsed?.language).toBe('typescript');
    expect(parsed?.symbols).toEqual([
      { kind: 'interface', name: 'SearchHit', line: 1, endLine: 3 },
      { kind: 'function', name: 'search', line: 5, endLine: 7 },
      { kind: 'class', name: 'Indexer', line: 9, endLine: 11 },
      { kind: 'method', name: 'run', line: 10, endLine: 10 },
    ]);
  });

  it('parses Python definitions', async () => {
    const parsed = await service.parseFile(
      'worker.py',
      'class Worker:\n    def run(self):\n        pass\n\ndef main():\n    pass\n',
    );

    expect(parsed?.language).toBe('python');
    expect(parsed?.symbols.map((symbol) => symbol.name)).toEqual([
      'Worker',
      'run',
      'main',
    ]);
  });

  it('returns null for unsupported files', async () => {
    expect(service.supports('README.md')).toBe(false);
    await expect(service.parseFile('README.md', '# hi')).resolves.toBeNull();
  });
});
