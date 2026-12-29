"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useTurkish } from "../language";

export function LearnLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const tr = useTurkish();
  const path = tr ? href + (href.includes("?") ? "&" : "?") + "lang=tr" : href;
  return <Link href={path} {...props} />;
}
