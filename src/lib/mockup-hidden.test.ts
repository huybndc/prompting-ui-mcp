import { expect, it } from "vitest";
import {
  changeHiddenFiles,
  visibleReviewFiles,
  computeTaskStatus,
} from "./mockups";

it("hides idempotently, preserves order, and restores files after an approval rename", () => {
  const files = [{ name: "phone-01-a.png" }, { name: "laptop-02-b.png" }];
  const hidden = changeHiddenFiles([], files[0].name, true);
  expect(changeHiddenFiles(hidden, files[0].name, true)).toEqual(hidden);
  expect(visibleReviewFiles(files, hidden)).toEqual(files.slice(1));
  expect(changeHiddenFiles(hidden, "_Selected-phone-01-a.png", false)).toEqual(
    [],
  );
});

it("excludes hidden approvals and their change requests from status and visible count", () => {
  const files = [
    { name: "_Selected-phone-01-a.png", mtimeMs: 1, approved: true },
    { name: "laptop-02-b.png", mtimeMs: 1, approved: false },
  ];
  const hidden = ["phone-01-a.png"];
  expect(visibleReviewFiles(files, hidden)).toHaveLength(1);
  expect(
    computeTaskStatus({
      done: false,
      files,
      hiddenFiles: hidden,
      requests: [
        {
          id: "r",
          scope: "file",
          fileName: files[0].name,
          text: "Sửa chữ",
          who: "User",
          via: "loopback",
          at: "2026-12-01",
        },
      ],
    }),
  ).toEqual({ status: "wait", activeRequests: [] });
});

it("splits hidden tasks out and counts only visible waiting tasks", async () => {
  const { splitHiddenTasks, countWaiting } = await import("./mockups");
  const tasks = [
    { id: "a", hidden: true, status: "wait" as const, files: [{}] },
    { id: "b", status: "wait" as const, files: [{}] },
    { id: "c", status: "wait" as const, files: [] },
    { id: "d", hidden: false, status: "ok" as const, files: [{}] },
  ];
  const { shown, hidden } = splitHiddenTasks(tasks);
  expect(shown.map((t) => t.id)).toEqual(["b", "c", "d"]);
  expect(hidden.map((t) => t.id)).toEqual(["a"]);
  expect(countWaiting(tasks)).toBe(1);
});

it("treats a task folder named _Selected- as approved even when its files have no prefix", () => {
  const files = [{ name: "laptop-01-a.png", mtimeMs: 1, approved: false }];
  expect(computeTaskStatus({ done: false, files, requests: [] }).status).toBe("wait");
  expect(computeTaskStatus({ done: false, folderApproved: true, files, requests: [] }).status).toBe("ok");
  const req = { id: "r", scope: "task" as const, text: "sửa", who: "User", via: "loopback" as const, at: new Date(10_000).toISOString() };
  expect(computeTaskStatus({ done: false, folderApproved: true, files, requests: [req] }).status).toBe("change");
});
