"use client";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

// Яндекс.Метрика: страны, города, переходы из поиска и соцсетей, какие страницы смотрят.
// Включается, когда задан NEXT_PUBLIC_YM_ID (номер счётчика из metrika.yandex.ru).
// defer: true — первый и последующие просмотры отправляем сами при каждой смене адреса.
const ID = process.env.NEXT_PUBLIC_YM_ID;
type Ym = (id: number, method: string, ...args: unknown[]) => void;

function Hits() {
  const path = usePathname(), q = useSearchParams()?.toString();
  useEffect(() => {
    const ym = (window as unknown as { ym?: Ym }).ym;
    ym?.(Number(ID), "hit", location.href, { referer: document.referrer });
  }, [path, q]);
  return null;
}

export default function Metrika() {
  if (!ID) return null;
  return (
    <>
      <Script id="ym" strategy="afterInteractive">{`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(ID)},"init",{defer:true,clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true});`}</Script>
      <Suspense fallback={null}><Hits /></Suspense>
    </>
  );
}
