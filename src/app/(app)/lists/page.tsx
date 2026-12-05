import { redirect } from "next/navigation";

// Old combined page; each list now has its own page.
export default function ListsPage() {
  redirect("/manufacturers");
}
