"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Modal from "@/components/Modal";
import NewRequestForm, { type NewRequestData } from "@/components/NewRequestForm";

export default function NewRequestButton({ data }: { data: NewRequestData }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  // /?new=1 (from the sidebar or the old /requests/new URL) opens it too
  const isOpen = open || searchParams.get("new") === "1";

  function close() {
    setOpen(false);
    if (searchParams.get("new")) router.replace(pathname);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
      >
        + New request
      </button>
      {isOpen && (
        <Modal title="New request" onClose={close} size="lg">
          <NewRequestForm {...data} onCancel={close} />
        </Modal>
      )}
    </>
  );
}
