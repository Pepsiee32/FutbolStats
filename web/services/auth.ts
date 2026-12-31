import { supabase } from "@/lib/supabase";
import { translateError } from "@/utils/errorTranslations";

export type MeResponse = { id: string; email: string };

export const auth = {
  register: async (email: string, password: string): Promise<void> => {
    const redirectUrl =
      typeof window !== "undefined" ? `${window.location.origin}/login` : undefined;

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: redirectUrl
        ? {
            emailRedirectTo: redirectUrl,
          }
        : undefined,
    });

    if (error) {
      throw new Error(translateError(error.message));
    }
  },

  resetPassword: async (email: string): Promise<void> => {
    const redirectUrl =
      typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined;

    // Llamar directamente sin revelar si el correo existe o no en la base
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectUrl,
    });

    if (error) {
      // Solo informar errores reales de formato o límite de envíos
      const msg = error.message.toLowerCase();
      if (msg.includes("rate limit") || msg.includes("network") || msg.includes("invalid email")) {
        throw new Error(translateError(error.message));
      }
    }
  },

  login: async (email: string, password: string): Promise<void> => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      throw new Error(translateError(error.message));
    }
  },

  me: async (): Promise<MeResponse> => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      throw new Error(translateError(error?.message || "Usuario no autenticado"));
    }

    return {
      id: user.id,
      email: user.email || "",
    };
  },

  updatePassword: async (newPassword: string): Promise<void> => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(translateError(error.message));
    }
  },

  deleteAccount: async (): Promise<void> => {
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      const msg = error.message ?? "";
      if (/could not find the function/i.test(msg) || /schema cache/i.test(msg)) {
        throw new Error(
          "No se pudo completar la baja de cuenta en este momento. Intentá de nuevo más tarde.",
        );
      }
      throw new Error(translateError(msg));
    }
    await supabase.auth.signOut().catch(() => {
      // La sesión ya fue invalidada al eliminar el usuario
    });
  },

  logout: async (): Promise<void> => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error(translateError(error.message));
    }
  },
};
