"use client";

import Link from "next/link";
import { ArrowLeft, BookOpen, MoonStar, Heart } from "lucide-react";

const duas = [
  { title: "دعا برائے بھلائی", arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", meaning: "اے ہمارے رب! ہمیں دنیا اور آخرت میں بھلائی عطا فرما اور آگ کے عذاب سے بچا۔", source: "سورۃ البقرۃ 2:201" },
  { title: "دعا برائے علم", arabic: "رَبِّ زِدْنِي عِلْمًا", meaning: "اے میرے رب! میرے علم میں اضافہ فرما۔", source: "سورۃ طٰہٰ 20:114" },
  { title: "دعا برائے آسانی", arabic: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا", meaning: "اے ہمارے رب! ہدایت دینے کے بعد ہمارے دلوں کو ٹیڑھا نہ کرنا۔", source: "سورۃ آل عمران 3:8" }
];

export default function IslamicPage() {
  return (
    <main className="weather-shell min-h-screen p-4 md:p-8 text-white">
      <div className="max-w-5xl mx-auto">
        <Link href="/" className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-8"><ArrowLeft size={18}/> Back to Dashboard</Link>
        <header className="rounded-3xl border border-amber-300/20 bg-gradient-to-br from-amber-950/70 via-slate-900 to-slate-950 p-7 md:p-10 mb-6">
          <div className="flex items-center gap-3 text-amber-200"><MoonStar size={28}/><span className="text-xs tracking-[.25em] font-bold">WEATHERWISE 360 · DAILY REFLECTION</span></div>
          <h1 className="text-3xl md:text-5xl font-bold mt-5">اسلامی ڈیلی کارنر</h1>
          <p className="text-slate-300 mt-3 leading-8">قرآنی یاد دہانیاں، دعائیں اور روزمرہ کی اچھی باتیں۔ ہر اقتباس کے ساتھ حوالہ دیا گیا ہے۔</p>
        </header>
        <section className="grid md:grid-cols-2 gap-5">
          <article className="rounded-2xl border border-amber-300/20 bg-slate-900/80 p-6">
            <div className="flex items-center gap-2 text-amber-200 font-semibold"><BookOpen size={18}/> آج کی قرآنی یاد دہانی</div>
            <p dir="rtl" className="text-2xl leading-[2.2] text-right mt-6">فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا</p>
            <p dir="rtl" className="text-slate-200 text-right leading-8 mt-4">پس بے شک ہر مشکل کے ساتھ آسانی ہے۔ بے شک ہر مشکل کے ساتھ آسانی ہے۔</p>
            <small className="text-amber-200/80 block mt-4">سورۃ الشرح، آیات 5–6</small>
          </article>
          <article className="rounded-2xl border border-white/10 bg-slate-900/80 p-6">
            <div className="flex items-center gap-2 text-rose-200 font-semibold"><Heart size={18}/> آج کی یاد دہانی</div>
            <p dir="rtl" className="text-xl leading-9 text-right mt-6">اللہ کی رحمت سے مایوس نہ ہوں، دعا اور کوشش جاری رکھیں۔</p>
            <p className="text-sm text-slate-400 mt-4">یہ عمومی نصیحت ہے، قرآن یا حدیث کا لفظی اقتباس نہیں۔</p>
          </article>
        </section>
        <h2 className="text-2xl font-bold mt-9 mb-4">روزمرہ کی دعائیں</h2>
        <section className="grid md:grid-cols-2 gap-4">
          {duas.map(dua => <article key={dua.source} className="rounded-2xl border border-white/10 bg-slate-900/80 p-6">
            <h3 className="font-bold text-amber-200">{dua.title}</h3>
            <p dir="rtl" className="text-xl leading-[2.2] text-right mt-4">{dua.arabic}</p>
            <p dir="rtl" className="text-slate-300 leading-8 text-right mt-3">{dua.meaning}</p>
            <small className="text-slate-500 block mt-3">{dua.source}</small>
          </article>)}
        </section>
        <p className="text-xs text-slate-500 mt-8 leading-6">قرآنی عربی اور حوالہ جات درج کیے گئے ہیں۔ ترجمہ مفہومی ہے؛ کسی فقہی مسئلے یا حدیث کی صحت کے لیے مستند عالم یا اصل ماخذ سے رجوع کریں۔</p>
      </div>
    </main>
  );
}
