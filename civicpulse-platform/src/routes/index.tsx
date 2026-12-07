import { createFileRoute } from "@tanstack/react-router";
import App from "../components/CivicPulseApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CivicPulse AI — Report and track civic issues" },
      { name: "description", content: "Report civic problems, track complaints and help build a cleaner, safer, smarter city." },
    ],
  }),
  component: App,
});
