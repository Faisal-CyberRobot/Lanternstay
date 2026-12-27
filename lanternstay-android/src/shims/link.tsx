import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { router } from "./navigation";

export default function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  function go(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented) return;
    e.preventDefault();
    router.push(href);
  }
  return <a href={href} onClick={go} {...rest} />;
}
