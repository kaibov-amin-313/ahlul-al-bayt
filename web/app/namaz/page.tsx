import type { Metadata } from "next";
import Calendar from "@/components/Calendar";
import Day from "@/components/Day";
import Footer from "@/components/Footer";
import Scenes from "@/components/Scenes";
export const metadata: Metadata = { title: "Время намаза и календарь", description: "Время намаза по джафаритскому расчёту для любого города и календарь памятных дат Ахль аль-Байт." };
export default function Page() { return (<><main id="main"><Day page /><Calendar /></main><Footer /><Scenes /></>); }
