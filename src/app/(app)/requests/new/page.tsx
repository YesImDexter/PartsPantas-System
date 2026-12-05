import { redirect } from "next/navigation";

// New requests are created in a modal on the dashboard.
export default function NewRequestPage() {
  redirect("/?new=1");
}
