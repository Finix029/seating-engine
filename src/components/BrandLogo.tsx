import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({
  className,
  alt = "Intelligent Exam Seating Engine logo",
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <GraduationCap className={cn("h-6 w-6", className)} aria-label={alt} />;
  }

  return (
    <img
      src="/logo.png"
      alt={alt}
      className={cn("h-6 w-6 object-contain", className)}
      loading="eager"
      onError={() => setFailed(true)}
    />
  );
}
