import { afterEach, describe, expect, it } from "vitest";
import { MissingEnvError, requireEnv } from "@/lib/env";

const KEY = "ERULIA_TEST_ENV_VAR";

afterEach(() => {
  delete process.env[KEY];
});

describe("requireEnv", () => {
  it("throws a named MissingEnvError when the variable is absent", () => {
    delete process.env[KEY];
    expect(() => requireEnv(KEY)).toThrow(MissingEnvError);
  });

  it("throws when the variable is present but empty", () => {
    process.env[KEY] = "";
    expect(() => requireEnv(KEY)).toThrow(MissingEnvError);
  });

  it("returns the value when present", () => {
    process.env[KEY] = "hello";
    expect(requireEnv(KEY)).toBe("hello");
  });
});
