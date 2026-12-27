import { readCookie } from "./cookies";
export const cookies = async () => ({ get: readCookie });
