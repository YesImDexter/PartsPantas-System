import { redirect } from "next/navigation";

// old URL, kept so bookmarks still work
export default function CarsRedirect() {
  redirect("/manufacturers");
}
