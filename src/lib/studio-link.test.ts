import { describe, expect, it } from "vitest";
import { appKitCommands, guCommands } from "./command-search";
import { buildStudioHref, buildStudioQuery, readStudioApp, readStudioLink } from "./studio-link";

const query = (href: string) => href.split("?")[1] ?? "";

describe("readStudioLink", () => {
  it.each([
    ["/studio", "screens"],
    ["/studio?tab=flows", "flows"],
    ["/studio?tab=assemble", "assemble"],
    ["/studio?tab=appkit", "appkit"],
    ["/studio?tab=review", "review"],
    ["/studio?app=Desk", "screens"],
    ["/studio?tab=nope", "screens"],
  ])("%s opens the %s tab", (href, tab) => {
    expect(readStudioLink(query(href))).toEqual({ tab });
  });

  it("reads the saved screen a Ctrl+K entry points at", () => {
    expect(readStudioLink("app=Desk&screen=abc-123")).toEqual({ tab: "screens", screenId: "abc-123" });
  });

  it("sends old Template links to App Kit with the matching Gu", () => {
    expect(readStudioLink("tab=templates&template=braun-silver")).toEqual({ tab: "appkit", gu: "Braun · Cool Silver", fromTemplate: true });
    expect(readStudioLink("template=linear")).toEqual({ tab: "appkit", gu: "Linear", fromTemplate: true });
    expect(readStudioLink("app=Desk&tab=templates")).toEqual({ tab: "appkit", fromTemplate: true });
    expect(readStudioLink("template=gone")).toEqual({ tab: "appkit", fromTemplate: true });
  });

  it("reads Gu links from Ctrl+K and ignores unknown names", () => {
    expect(readStudioLink(query(guCommands()[0].href))).toEqual({ tab: "appkit", gu: "Linear" });
    expect(readStudioLink("gu=Nope")).toEqual({ tab: "appkit" });
  });

  it("opens the App Kit tab for a kit link even without `tab`", () => {
    expect(readStudioLink("kit=bank")).toEqual({ tab: "appkit", kitId: "bank" });
  });

  it("reads App Kit Ctrl+K links", () => {
    expect(readStudioLink(query(appKitCommands()[0].href))).toEqual({ tab: "appkit", kitId: "saas" });
  });
});

describe("Bug 5 — Studio URL sync & history helpers", () => {
  it("reads the app query parameter when present", () => {
    expect(readStudioApp("app=Notes&tab=flows")).toBe("Notes");
    expect(readStudioApp("tab=flows")).toBeUndefined();
    expect(readStudioApp("")).toBeUndefined();
  });

  it("includes screen id on saved Screens tab so F5 and copied links restore exact state", () => {
    expect(buildStudioQuery({ app: "Prompting", tab: "screens", screenId: "scr-42", mode: "saved" })).toBe(
      "app=Prompting&screen=scr-42",
    );
    expect(buildStudioHref({ app: "Prompting", tab: "screens", screenId: "scr-42", mode: "saved" })).toBe(
      "/studio?app=Prompting&screen=scr-42",
    );
  });

  it("omits screen id in live mode or non-screen tabs so Ctrl+K can re-open the same screen", () => {
    expect(buildStudioHref({ app: "Prompting", tab: "screens", screenId: "scr-42", mode: "live" })).toBe(
      "/studio?app=Prompting",
    );
    expect(buildStudioHref({ app: "Prompting", tab: "flows", screenId: "scr-42", mode: "saved" })).toBe(
      "/studio?app=Prompting&tab=flows",
    );
    expect(buildStudioHref({ tab: "screens" })).toBe("/studio");
  });

  it("reads and builds review tab links with viec and file params", () => {
    expect(readStudioLink("tab=review&viec=0123456789abcdef&file=fedcba9876543210")).toEqual({
      tab: "review",
      viecId: "0123456789abcdef",
      fileId: "fedcba9876543210",
    });
    expect(readStudioLink("viec=0123456789abcdef")).toEqual({
      tab: "review",
      viecId: "0123456789abcdef",
    });
    expect(buildStudioHref({ tab: "review", viecId: "0123456789abcdef", fileId: "fedcba9876543210" })).toBe(
      "/studio?tab=review&viec=0123456789abcdef&file=fedcba9876543210",
    );
  });
});
