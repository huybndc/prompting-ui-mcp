export interface UsedPatterns { ids: string[]; none: boolean; reason: string }
export interface Declaration { used: Map<string, UsedPatterns>; otherWay: Map<string, string> }
export function versionOf(name: string): string | null;
export function parseDeclaration(note: string): Declaration;
export function idsForFile(declaration: Declaration, fileName: string, opts?: { wholeTask?: boolean }): string[];
export function noteNames(note: string, folder: string): boolean;
