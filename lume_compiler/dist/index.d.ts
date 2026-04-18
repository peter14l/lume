/**
 * Lume Compiler - Main entry point
 *
 * Provides programmatic access to the Lume compiler functionality.
 */
export * from './schema/index.js';
export * from './compiler/index.js';
import { BundleResult } from './compiler/bundler.js';
import { Manifest, Chapter } from './schema/index.js';
export interface CompileOptions {
    sourcePath: string;
    outputPath: string;
    assetsPath?: string;
    validate?: boolean;
}
export interface CompileResult {
    success: boolean;
    result?: BundleResult;
    chapters?: Chapter[];
    manifest?: Manifest;
    errors: string[];
}
/**
 * Compile a LumeDown file programmatically
 */
export declare function compile(content: string, options: CompileOptions): Promise<CompileResult>;
//# sourceMappingURL=index.d.ts.map