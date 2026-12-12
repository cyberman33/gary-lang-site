import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LearnApp } from "@/components/LearnApp";
import { LESSONS } from "@/lib/learn/types";

export const metadata: Metadata = {
  title: "Learn Gary — the interactive curriculum",
  description:
    "Learn the Gary programming language step by step: visual explainers, quizzes, and coding exercises graded by the real compiler. 10 modules, 100 lessons, from your first print to advanced control flow.",
  alternates: {
    canonical: "/learn",
  },
};

export default function LearnPage() {
  return (
    <main>
      <Navbar />
      <LearnApp doc={LESSONS} />
      <Footer />
    </main>
  );
}
