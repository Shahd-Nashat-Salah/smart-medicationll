import React from "react";
import Image from "next/image";
import { clsx } from "clsx";

interface BrandLogoProps {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  xs: { box: "w-7 h-7 rounded-[7px]", px: 28 },
  sm: { box: "w-8 h-8 rounded-[8px]", px: 32 },
  md: { box: "w-9 h-9 rounded-[9px]", px: 36 },
  lg: { box: "w-11 h-11 rounded-[11px]", px: 44 },
} as const;

export function BrandLogo({ size = "md", className }: BrandLogoProps) {
  const { box, px } = SIZE_MAP[size];

  return (
    <span
      className={clsx(
        "relative inline-flex items-center justify-center overflow-hidden flex-shrink-0 border border-black/10 dark:border-white/15 bg-[#0d1520] shadow-subtle",
        box,
        className
      )}
    >
      <Image
        src="/brand-logo.jpg"
        alt=""
        aria-hidden="true"
        width={px}
        height={px}
        priority
        className="w-full h-full object-cover select-none"
      />
    </span>
  );
}
