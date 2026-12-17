// BigCommerce Catalog API v3 상품 모양을 따르되 점검에 쓰는 필드만 둔다.
export type Variant = {
  id: number;
  label: string;
  sku: string;
  /** null 이면 상품 가격을 그대로 쓴다 */
  price: number | null;
  /** null 이면 상품 무게를 그대로 쓴다 */
  weight: number | null;
};

export type Product = {
  id: number;
  name: string;
  type: "physical" | "digital";
  category: string;
  sku: string;
  price: number;
  /** 견적 상품처럼 가격을 일부러 숨긴 경우 */
  isPriceHidden: boolean;
  weight: number;
  description: string;
  imageCount: number;
  metaDescription: string;
  variants: Variant[];
};

export type Severity = "high" | "medium" | "low";

export type RuleId =
  | "CAT-001"
  | "CAT-002"
  | "CAT-003"
  | "CAT-004"
  | "CAT-005"
  | "CAT-006";

export type Issue = {
  rule: RuleId;
  severity: Severity;
  productId: number;
  variantId?: number;
  field: string;
  value: string;
  /** CAT-003: 같은 SKU를 쓰는 다른 상품 */
  conflictsWith?: number[];
};

export type ExceptionReason = "digital-weight" | "hidden-price";
export type RuleException = { productId: number; reason: ExceptionReason };

export type ScanResult = { issues: Issue[]; exceptions: RuleException[] };
