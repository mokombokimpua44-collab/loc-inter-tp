import { UpdatePasswordForm } from "@/components/auth/update-password-form";
import { Suspense } from "react";

export default function UpdatePasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Suspense fallback={null}>
        <UpdatePasswordForm />
      </Suspense>
    </div>
  );
}
