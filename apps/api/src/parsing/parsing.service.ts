import { Injectable, Logger } from '@nestjs/common';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Language, Parser, type Node as SyntaxNode } from 'web-tree-sitter';

export interface CodeSymbol {
  kind: string;
  name: string;
  line: number;
  endLine: number;
}

export interface ParsedFile {
  language: string;
  symbols: CodeSymbol[];
}

interface Grammar {
  wasm: string;
  language: string;
}

const GRAMMARS: Record<string, Grammar> = {
  '.ts': { wasm: 'tree-sitter-typescript', language: 'typescript' },
  '.mts': { wasm: 'tree-sitter-typescript', language: 'typescript' },
  '.cts': { wasm: 'tree-sitter-typescript', language: 'typescript' },
  '.tsx': { wasm: 'tree-sitter-tsx', language: 'tsx' },
  '.js': { wasm: 'tree-sitter-javascript', language: 'javascript' },
  '.mjs': { wasm: 'tree-sitter-javascript', language: 'javascript' },
  '.cjs': { wasm: 'tree-sitter-javascript', language: 'javascript' },
  '.jsx': { wasm: 'tree-sitter-javascript', language: 'javascript' },
  '.py': { wasm: 'tree-sitter-python', language: 'python' },
  '.go': { wasm: 'tree-sitter-go', language: 'go' },
  '.rs': { wasm: 'tree-sitter-rust', language: 'rust' },
};

const SYMBOL_KINDS: Record<string, string> = {
  function_declaration: 'function',
  function_definition: 'function',
  function_item: 'function',
  method_definition: 'method',
  class_declaration: 'class',
  class_definition: 'class',
  interface_declaration: 'interface',
  type_alias_declaration: 'type',
  type_spec: 'type',
  type_declaration: 'type',
  enum_declaration: 'enum',
  struct_item: 'struct',
  enum_item: 'enum',
  impl_item: 'impl',
  trait_item: 'trait',
  export_statement: 'export',
};

const MAX_SYMBOLS = 500;

@Injectable()
export class ParsingService {
  private readonly logger = new Logger(ParsingService.name);
  private readonly languages = new Map<string, Promise<Language>>();
  private readonly resolveFromApi = createRequire(
    path.join(process.cwd(), 'package.json'),
  );
  private initPromise: Promise<void> | null = null;

  supports(filePath: string): boolean {
    return this.grammarFor(filePath) !== undefined;
  }

  async parseFile(
    filePath: string,
    content: string,
  ): Promise<ParsedFile | null> {
    const grammar = this.grammarFor(filePath);
    if (!grammar) return null;

    await this.init();
    const language = await this.loadLanguage(grammar);

    const parser = new Parser();
    parser.setLanguage(language);

    const tree = parser.parse(content);
    if (!tree) return null;

    try {
      return {
        language: grammar.language,
        symbols: collectSymbols(tree.rootNode),
      };
    } finally {
      tree.delete();
      parser.delete();
    }
  }

  private grammarFor(filePath: string): Grammar | undefined {
    return GRAMMARS[path.extname(filePath).toLowerCase()];
  }

  private init(): Promise<void> {
    this.initPromise ??= Parser.init().catch((error: unknown) => {
      this.initPromise = null;
      throw error;
    });
    return this.initPromise;
  }

  private loadLanguage(grammar: Grammar): Promise<Language> {
    let pending = this.languages.get(grammar.wasm);

    if (!pending) {
      const wasmPath = this.resolveFromApi.resolve(
        `tree-sitter-wasms/out/${grammar.wasm}.wasm`,
      );
      pending = Language.load(wasmPath).catch((error: unknown) => {
        this.languages.delete(grammar.wasm);
        this.logger.error(
          `Failed to load grammar ${grammar.wasm}: ${(error as Error).message}`,
        );
        throw error;
      });
      this.languages.set(grammar.wasm, pending);
    }

    return pending;
  }
}

function collectSymbols(root: SyntaxNode): CodeSymbol[] {
  const symbols: CodeSymbol[] = [];

  const visit = (node: SyntaxNode): void => {
    if (symbols.length >= MAX_SYMBOLS) return;

    const kind = SYMBOL_KINDS[node.type];

    if (kind && kind !== 'export') {
      const name = symbolName(node);
      if (name) {
        symbols.push({
          kind,
          name,
          line: node.startPosition.row + 1,
          endLine: node.endPosition.row + 1,
        });
      }
    }

    for (const child of node.namedChildren) {
      if (child) visit(child);
    }
  };

  visit(root);
  return symbols;
}

function symbolName(node: SyntaxNode): string | null {
  const named =
    node.childForFieldName('name') ??
    node.childForFieldName('type') ??
    node.namedChildren.find(
      (child) =>
        child &&
        ['identifier', 'type_identifier', 'field_identifier'].includes(
          child.type,
        ),
    );

  return named?.text.trim() || null;
}
