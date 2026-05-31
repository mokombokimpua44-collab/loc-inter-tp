import Image from "next/image";

interface LogoProps {
  width?: number;
  height?: number;
  className?: string;
}

export function Logo({ width = 120, height = 120, className }: LogoProps) {
  return (
    <Image
      src="/images/logo.svg"
      alt="Loc Inter TP — Location Matériel BTP"
      width={width}
      height={height}
      className={className}
      priority
      unoptimized
    />
  );
}
