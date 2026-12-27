import { createHash, randomBytes } from "node:crypto";
export const newToken = () => randomBytes(24).toString("base64url");
/** Only hashes are stored, so a copy of the database can't be used to sign in. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
