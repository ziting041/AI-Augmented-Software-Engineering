import { HomeHero } from "@/components/player/home/home-hero";
import { HomeMarquee } from "@/components/player/home/home-marquee";
import { HomeSteps } from "@/components/player/home/home-steps";
import { QuizList } from "@/components/player/quiz-list";

export default function Home() {
  return (
    <>
      <HomeHero />
      <HomeMarquee />
      <QuizList />
      <HomeSteps />
    </>
  );
}
