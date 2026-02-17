import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import {
  isPlatformOwner,
  ClientReadOnlyMetadata,
} from "@/lib/auth/roles";

/**
 * Root page: redirects authenticated users to their lab or admin panel.
 * - platform_owner → /admin
 * - lab user → /primary_lab_slug
 * - no access → /forbidden
 */
export default async function RootPage() {
  const result = await getCurrentUser();

  if (!result) {
    redirect("/handler/sign-in");
  }

  const { user, serverMeta } = result;

  // Platform owner goes to admin
  if (isPlatformOwner(serverMeta)) {
    redirect("/admin");
  }

  // Lab user goes to their primary lab
  const clientReadOnly = user.clientReadOnlyMetadata as ClientReadOnlyMetadata | null;
  if (clientReadOnly?.primary_lab_slug) {
    redirect(`/${clientReadOnly.primary_lab_slug}`);
  }

  // User has no lab assigned
  redirect("/forbidden");
}
