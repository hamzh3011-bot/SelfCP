interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClass = {
  sm: "brand-mark--sm",
  md: "",
  lg: "brand-mark--lg",
};

export function BrandMark({ size = "md", className = "" }: BrandMarkProps) {
  const iconSize = size === "sm" ? 18 : size === "lg" ? 30 : 24;
  return (
    <span className={`brand-mark ${sizeClass[size]} ${className}`} aria-hidden="true">
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3.2 21 8l-9 4.8L3 8l9-4.8Z"
          fill="currentColor"
          fillOpacity="0.95"
        />
        <path
          d="M7 11.4v4.2c0 1.9 2.2 3.4 5 3.4s5-1.5 5-3.4v-4.2l-5 2.6-5-2.6Z"
          fill="currentColor"
          fillOpacity="0.6"
        />
      </svg>
    </span>
  );
}
