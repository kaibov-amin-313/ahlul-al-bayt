import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Library from "@/components/Library";
import Scenes from "@/components/Scenes";
export const metadata: Metadata = { title: "Библиотека", description: "134 книги об исламе и Ахль аль-Байт на русском, азербайджанском, таджикском и узбекском языках." };
export default function Page() { return (<><main id="main"><Library /></main><Footer /><Scenes /></>); }
