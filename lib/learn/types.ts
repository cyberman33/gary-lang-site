import lessonsJson from "./lessons.json";

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer_index: number;
  explanation?: string;
}

export interface Lesson {
  id: string;
  module: number;
  module_title: string;
  title: string;
  type: "visual" | "quiz" | "code";
  body_md?: string;
  hints?: string[];
  diagram_svg?: string;
  questions?: QuizQuestion[];
  expected_stdout?: string;
  starter_code?: string;
  solution_code?: string;
  playground?: boolean;
  requires?: string[];
  flags?: string[];
}

export interface LearnModule {
  id: number;
  title: string;
}

export interface LessonsDoc {
  modules: LearnModule[];
  lessons: Lesson[];
}

export const LESSONS = lessonsJson as unknown as LessonsDoc;
