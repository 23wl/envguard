import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEnv, parseAnnotation, validateValue } from "../src/lib/env.js";

test("parseEnv parses basic", () => {
  const t = "FOO=bar\nBAZ=123 # type:number\n# comment\n\nQUOTED=\"a=b\"";
  const { map } = parseEnv(t);
  assert.equal(map.get("FOO"), "bar");
  assert.equal(map.get("BAZ"), "123");
  assert.equal(map.get("QUOTED"), "a=b");
});

test("parseAnnotation", () => {
  const a = parseAnnotation("type:number,required");
  assert.equal(a.type, "number");
  assert.equal(a.required, true);
  const b = parseAnnotation("secret");
  assert.equal(b.secret, true);
});

test("validateValue", () => {
  assert.equal(validateValue("123", "number"), true);
  assert.equal(validateValue("abc", "number"), false);
  assert.equal(validateValue("http://x.com", "url"), true);
  assert.equal(validateValue("nope", "url"), false);
  assert.equal(validateValue("a@b.com", "email"), true);
  assert.equal(validateValue("8080", "port"), true);
  assert.equal(validateValue("99999", "port"), false);
});
