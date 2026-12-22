/** next/link for the local edition: an <a> that moves the hash router instead of loading a page. */
import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { navigate } from "./next-navigation";

type Href = string | { pathname?: string; query?: Record<string, string>; hash?: string };
type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: Href; replace?: boolean; scroll?: boolean; prefetch?: boolean };

const toString = (h: Href) =>
  typeof h === "string" ? h : `${h.pathname ?? ""}${h.query ? `?${new URLSearchParams(h.query)}` : ""}${h.hash ? `#${h.hash}` : ""}`;

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, replace, scroll: _scroll, prefetch: _prefetch, onClick, ...rest }, ref) {
  const h = toString(href);
  const internal = h.startsWith("/");
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || !internal || rest.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigate(h, { replace });
  };
  return <a ref={ref} href={internal ? `#${h.split("#")[0]}` : h} onClick={click} {...rest} />;
});

export default Link;
