import type { Placement } from "./types";

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export function formatStipend(placement: Pick<Placement, "stipendType" | "stipendAmount">): string {
  if (placement.stipendType === "unpaid") return "Unpaid";
  if (placement.stipendType === "negotiable") return "Stipend negotiable";
  if (placement.stipendAmount == null) return "Paid";
  return `${formatNaira(placement.stipendAmount)}/month`;
}

export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function workModeLabel(mode: Placement["workMode"]): string {
  switch (mode) {
    case "onsite":
      return "On-site";
    case "hybrid":
      return "Hybrid";
    case "remote":
      return "Remote";
  }
}
