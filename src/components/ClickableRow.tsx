"use client";

import { useRouter } from "next/navigation";

// A table row that opens a page when clicked or when Enter is pressed.
export default function ClickableRow({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <tr
      role="link"
      tabIndex={0}
      aria-label={label}
      onClick={() => router.push(href)}
      onKeyDown={(e) => {
        if (e.key === "Enter") router.push(href);
      }}
      className="cursor-pointer hover:bg-blue-50/60 focus:bg-blue-50/60 focus:outline-none"
    >
      {children}
    </tr>
  );
}
