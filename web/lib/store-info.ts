export type StoreInfo = { hash: string; name: string; currency: string; weightUnit: string };
/** can: 쇼핑몰에 반영할 수 있는지 */
export type Member = { id: string; label: string; can: boolean };
export type Me = { id: string; owner: boolean; can: boolean };

/** 주소로 바로 열었을 때 안내할 곳. 지금은 시험용 쇼핑몰 하나다. 정식 출시 때 앱 마켓 주소로 바꾼다. */
export const STORE_APP_URL = "https://store-nbrlqhuljx.mybigcommerce.com/manage/app/69446";
