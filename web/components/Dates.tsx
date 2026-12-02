"use client";
import { useEffect, useState } from "react";
import { dateRu, nextOf, todayUTC } from "@/lib/hijri";
export default function Dates({ keys }: { keys: (number | string)[][] }) {
  const [list, setList] = useState<ReturnType<typeof nextOf>>([]);
  useEffect(() => setList(nextOf(todayUTC(), keys)), [keys]);
  return (
    <ul className="dates">
      {list.map((e) => <li key={e.name}><span>{dateRu(e.t, { day: "numeric", month: "long", year: "numeric" })}</span>{e.name}</li>)}
    </ul>
  );
}
