import Image from "next/image";
import Link from "next/link";

interface BrandLogoProps {
  className?: string;
  imageClassName?: string;
  onClick?: () => void;
  priority?: boolean;
}

export function BrandLogo({
  className = "inline-flex shrink-0 items-center",
  imageClassName = "h-14 w-auto object-contain",
  onClick,
  priority = false,
}: BrandLogoProps) {
  return (
    <Link
      href="/"
      aria-label="GreenBasket home"
      className={className}
      onClick={onClick}
    >
      <Image
        src="/greenbasket-logo.png"
        alt="GreenBasket"
        width={240}
        height={160}
        loading={priority ? "eager" : "lazy"}
        className={imageClassName}
      />
    </Link>
  );
}
