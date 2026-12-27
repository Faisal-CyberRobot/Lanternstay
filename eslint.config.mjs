import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "design/**", "next-env.d.ts", "test-results/**", "playwright-report/**", "lanternstay-android/**"] },
  ...next,
  ...ts,
  // Pictures are local SVG files, which next/image does not optimise.
  { rules: { "@next/next/no-img-element": "off" } },
];
export default config;
