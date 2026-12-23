"use client";

import Image from "next/image";

export function GreenBasketLogo({
  className = "h-8 w-8",
}: {
  className?: string;
}) {
  return (
    <Image
      src="/greenbasket-logo.png"
      alt=""
      width={32}
      height={32}
      className={className}
      priority={false}
    />
  );
}
