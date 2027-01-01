// web/services/feedback.ts
import { supabase } from "@/lib/supabase";
import { translateError } from "@/utils/errorTranslations";

export type FeedbackKind = "ui" | "stats" | "viz" | "achievement";

export type CreateFeedbackRequest = {
  kind: FeedbackKind;
  message: string;
  page?: string | null;
};

export const MAX_FEEDBACK_LENGTH = 1000;
const ALLOWED_FEEDBACK_KINDS: ReadonlySet<FeedbackKind> = new Set([
  "ui",
  "stats",
  "viz",
  "achievement",
]);

export function buildFeedbackPayload(req: CreateFeedbackRequest): {
  kind: FeedbackKind;
  message: string;
  page: string | null;
} {
  const kind: FeedbackKind = ALLOWED_FEEDBACK_KINDS.has(req.kind) ? req.kind : "ui";
  const message = (req.message ?? "").trim();
  if (!message) {
    throw new Error("Escribí tu recomendación antes de enviarla.");
  }
  if (message.length > MAX_FEEDBACK_LENGTH) {
    throw new Error(`La sugerencia no puede superar los ${MAX_FEEDBACK_LENGTH} caracteres.`);
  }
  const page =
    typeof req.page === "string" && req.page.trim()
      ? req.page.trim().replace(/[^a-zA-Z0-9/_-]/g, "").slice(0, 64)
      : null;

  return { kind, message, page };
}

export const feedbackApi = {
  create: async (req: CreateFeedbackRequest): Promise<void> => {
    const payload = buildFeedbackPayload(req);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw new Error("Debes estar autenticado para enviar recomendaciones");
    }

    // Insert sin select: evita requerir permisos de lectura en feedback
    const { error } = await supabase.from("feedback").insert(payload);
    if (error) {
      throw new Error(translateError(error.message));
    }
  },
};

