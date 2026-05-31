import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <ForgotPasswordForm />
      <p className="text-center text-sm text-muted-foreground mt-6">
        <Button variant="link" asChild className="px-1">
          <Link href="/login">Retour connexion</Link>
        </Button>
      </p>
    </div>
  );
}
