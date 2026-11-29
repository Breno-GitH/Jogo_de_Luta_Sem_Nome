import { expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import versions from "../src/data/arena-assets.json";
import { withArenaRevision } from "../src/asset-base";
it("versions every arena image by its actual content, without changing fighter URLs", () => {
  expect(Object.keys(versions).length).toBeGreaterThan(50);
  for (const [path, version] of Object.entries(versions)) {
    expect(createHash("sha256").update(readFileSync(`public/${path}`)).digest("hex").slice(0, 16)).toBe(version);
    expect(withArenaRevision(`/game/${path}`, path)).toBe(`/game/${path}?v=${version}`);
  }
  expect(withArenaRevision("/game/sprites/goku/base.png", "sprites/goku/base.png")).toBe("/game/sprites/goku/base.png");
});
