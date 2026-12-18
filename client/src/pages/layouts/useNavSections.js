import { useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { buildNav } from "./navConfig";

// The menu for whoever is signed in: their role's entries, minus modules the school has not enabled.
export function useNavSections() {
  const { user, school_info } = useAuth();
  const role = user?.role;
  const permissions = school_info?.permissions;
  return useMemo(() => buildNav({ role, permissions }), [role, permissions]);
}
