import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LearnApp } from "@/components/LearnApp";
import { LESSONS } from "@/lib/learn/types";

export const metadata: Metadata = {
  title: "Learn Gary — free interactive lessons for beginners",
  description:
    "Learn to code step by step with Gary: short visual explainers, quick quizzes and real coding exercises that run in your browser. 10 friendly modules, 100 free lessons, no install needed.",
  alternates: {
    canonical: "/learn",
  },
};

export default function LearnPage() {
  return (
    <main className="overflow-x-clip">
      <Navbar />
      <LearnApp doc={LESSONS} />
      <Footer />
    </main>
  );
}
