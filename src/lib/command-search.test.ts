import { describe, expect, it } from "vitest";
import { KITS } from "./appkit";
import { PRESET_NAMES } from "./appkit-theme";
import { appKitCommands, filterCommands, guCommands } from "./command-search";

describe("Gu in Ctrl+K", () => {
  it("finds Linear first when typing 'linear' and opens App Kit with it", () => {
    const hits = filterCommands(guCommands(), "linear");
    expect(hits[0]?.id).toBe("gu-Linear");
    expect(hits[0]?.href).toBe("/studio?tab=appkit&gu=Linear");
  });

  it.each(PRESET_NAMES)("finds %s by its name", (name) => {
    expect(filterCommands(guCommands(), ` ${name.toUpperCase()} `).map((c) => c.id)).toContain(`gu-${name}`);
  });

  it("still answers people who type 'template'", () => {
    expect(filterCommands(guCommands(), "template", 3)).toHaveLength(3);
    expect(filterCommands(guCommands(), "không có mẫu này")).toEqual([]);
  });
});

describe("App Kit in Ctrl+K", () => {
  it("creates one command per kit linking to /studio?tab=appkit&kit=<id>", () => {
    const cmds = appKitCommands();
    expect(cmds).toHaveLength(KITS.length);
    const saas = filterCommands(cmds, "saas")[0];
    expect(saas?.id).toBe("kit-saas");
    expect(saas?.href).toBe("/studio?tab=appkit&kit=saas");
  });

  it.each(KITS.map((k) => [k.name, k.id] as const))("finds %s by its name", (name, id) => {
    expect(filterCommands(appKitCommands(), ` ${name.toUpperCase()} `).map((c) => c.id)).toContain(`kit-${id}`);
  });

  it("matches all kits when searching 'app kit'", () => {
    expect(filterCommands(appKitCommands(), "app kit")).toHaveLength(KITS.length);
  });
});
