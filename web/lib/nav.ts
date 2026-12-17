// 목록에서 상품을 열었는지 기억해, "목록으로"를 누르면 보던 조건과 위치로 돌아간다.
let fromList = false;
export const markFromList = () => { fromList = true; };
export function takeFromList() { const v = fromList; fromList = false; return v; }
