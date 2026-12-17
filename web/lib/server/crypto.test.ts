import { describe, expect, it } from "vitest";
import { makeSession, readPayload, readSession, seal, signJwt, storeKey, unseal, verifyJwt } from "./crypto";
import { toProduct } from "./map";

const S = "secret", ID = "client", now = Math.floor(Date.now() / 1000);
const claims = { aud: ID, iss: "bc", sub: "stores/abc123", exp: now + 60, nbf: now, user: { id: 7 }, owner: { id: 7 } };

describe("서명 확인", () => {
  it("올바른 요청에서 스토어를 읽는다", () => expect(readPayload(signJwt(claims, S), S, ID)).toEqual({ store: "abc123", user: "7", owner: "7", email: "" }));
  it.each([
    ["다른 비밀", signJwt(claims, "x")], ["만료", signJwt({ ...claims, exp: now - 1 }, S)], ["다른 앱", signJwt({ ...claims, aud: "other" }, S)],
    ["다른 발급자", signJwt({ ...claims, iss: "evil" }, S)], ["이상한 스토어", signJwt({ ...claims, sub: "stores/../x" }, S)], ["빈 값", ""],
  ])("%s 거부", (_, t) => expect(readPayload(t, S, ID)).toBeNull());
  it("alg none 과 내용 바꿔치기를 거부한다", () => {
    const [h, , sig] = signJwt(claims, S).split(".");
    const b = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    expect(verifyJwt(`${b({ alg: "none" })}.${b(claims)}.`, S)).toBeNull();
    expect(verifyJwt(`${h}.${b({ ...claims, sub: "stores/other" })}.${sig}`, S)).toBeNull();
  });
  it("BigCommerce 요청은 우리 출입증으로 쓸 수 없고 반대도 안 된다", () => {
    expect(readSession(signJwt({ ...claims, store: "abc123" }, S), S)).toBeNull();
    const s = makeSession({ store: "abc123", user: "7", owner: false }, S);
    expect(readSession(s, S)).toEqual({ store: "abc123", user: "7", owner: false });
    expect(readPayload(s, S, ID)).toBeNull();
  });
});
describe("토큰 보관", () => {
  it("암호화하고 되돌린다. 손대면 실패한다", () => {
    const x = seal("tok", S);
    expect(x).not.toContain("tok");
    expect(unseal(x, S)).toBe("tok");
    expect(() => unseal(x, "other")).toThrow();
    expect(storeKey(S, "abc123")).toMatch(/^[0-9a-f]{64}$/);
  });
});
it("상품 변환: 기본 변형은 빼고, 물려받는 값은 null", () => {
  const raw = { id: 1, name: "A", type: "physical", sku: "S", price: 5, weight: 0, is_price_hidden: false, description: "", meta_description: null, categories: [9], images: [{}, {}] };
  expect(toProduct({ ...raw, variants: [{ id: 2, sku: "S", option_values: [] }] }, new Map([[9, "Cat"]]))).toMatchObject({ imageCount: 2, category: "Cat", metaDescription: "", variants: [] });
  expect(toProduct({ ...raw, variants: [{ id: 2, sku: "S1", price: null, weight: 1, option_values: [{ label: "L" }, { label: "Red" }] }] }, new Map()).variants)
    .toEqual([{ id: 2, label: "L / Red", sku: "S1", price: null, weight: 1 }]);
});
