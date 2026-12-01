import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/club")({
  head: () => ({
    meta: [
      { title: "Netfits — A Vida em Movimento Vale Mais" },
      {
        name: "description",
        content:
          "Plataforma gratuita de educação em saúde, longevidade ativa e marketplace esportivo com recompensas em produtos físicos.",
      },
    ],
  }),
  component: ClubRedirectPage,
});

export function ClubRedirectPage() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate({ to: "/feed", replace: true });
  }, [navigate]);

  return null;
}
