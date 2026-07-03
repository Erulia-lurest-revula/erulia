import type { Metadata } from "next";
import TownGame from "@/components/town/TownGame";

export const metadata: Metadata = {
  title: "Erulia — Command Center Town",
  description: "Walkable town view of the agent fleet — status, reports, and gates",
};

export default function TownPage() {
  return <TownGame />;
}
