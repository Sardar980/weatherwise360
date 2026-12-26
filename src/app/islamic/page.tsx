"use client";

import { BookOpen, Heart, MoonStar } from "lucide-react";
import AppShell from "@/components/AppShell";

const duas = [
  {
    title: "دعا برائے بھلائی",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    meaning: "اے ہمارے رب! ہمیں دنیا اور آخرت میں بھلائی عطا فرما اور آگ کے عذاب سے بچا۔",
    source: "سورۃ البقرۃ 2:201",
  },
  {
    title: "دعا برائے علم",
    arabic: "رَبِّ زِدْنِي عِلْمًا",
    meaning: "اے میرے رب! میرے علم میں اضافہ فرما۔",
    source: "سورۃ طٰہٰ 20:114",
  },
  {
    title: "دعا برائے آسانی",
    arabic: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا",
    meaning: "اے ہمارے رب! ہدایت دینے کے بعد ہمارے دلوں کو ٹیڑھا نہ کرنا۔",
    source: "سورۃ آل عمران 3:8",
  },
];

export default function IslamicPage() {
  return (
    <AppShell
      eyebrow="WEATHERWISE 360 · DAILY REFLECTION"
      title="اسلامی ڈیلی کارنر"
      subtitle="قرآنی یاد دہانیاں، دعائیں اور روزمرہ کی اچھی باتیں۔ ہر اقتباس کے ساتھ حوالہ دیا گیا ہے۔"
    >
      <div className="mb-6 rounded-3xl border border-amber-300/20 bg-gradient-to-br from-amber-950/70 via-slate-900 to-slate-950 p-6 md:p-8">
        <div className="flex items-center gap-3 text-amber-200">
          <MoonStar size={24} />
          <span className="text-xs tracking-[.22em] font-bold">QURANIC REFLECTION &amp; DUAS</span>
        </div>
        <p dir="rtl" lang="ur" className="text-slate-200 mt-3 leading-8 text-right">
          قرآنی یاد دہانیاں، دعائیں اور روزمرہ کی اچھی باتیں۔ ہر اقتباس کے ساتھ حوالہ دیا گیا ہے۔
        </p>
      </div>

      <section className="grid md:grid-cols-2 gap-5">
        <article className="ww-glass-card border-amber-300/20 p-6">
          <div className="flex items-center gap-2 text-amber-200 font-semibold">
            <BookOpen size={18} /> آج کی قرآنی یاد دہانی
          </div>
          <p dir="rtl" className="text-2xl leading-[2.2] text-right mt-6 text-white">
            فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا
          </p>
          <p dir="rtl" lang="ur" className="text-slate-200 text-right leading-8 mt-4">
            پس بے شک ہر مشکل کے ساتھ آسانی ہے۔ بے شک ہر مشکل کے ساتھ آسانی ہے۔
          </p>
          <small className="text-amber-200/80 block mt-4">سورۃ الشرح، آیات 5–6</small>
        </article>
        <article className="ww-glass-card p-6">
          <div className="flex items-center gap-2 text-rose-200 font-semibold">
            <Heart size={18} /> آج کی یاد دہانی
          </div>
          <p dir="rtl" lang="ur" className="text-xl leading-9 text-right mt-6 text-white">
            اللہ کی رحمت سے مایوس نہ ہوں، دعا اور کوشش جاری رکھیں۔
          </p>
          <p className="text-sm text-slate-400 mt-4">
            یہ عمومی نصیحت ہے، قرآن یا حدیث کا لفظی اقتباس نہیں۔
          </p>
        </article>
      </section>

      <h2 className="text-2xl font-bold mt-9 mb-4 text-white" dir="rtl" lang="ur">
        روزمرہ کی دعائیں
      </h2>
      <section className="grid md:grid-cols-2 gap-4">
        {duas.map((dua) => (
          <article key={dua.source} className="ww-glass-card p-6">
            <h3 className="font-bold text-amber-200" dir="rtl" lang="ur">
              {dua.title}
            </h3>
            <p dir="rtl" className="text-xl leading-[2.2] text-right mt-4 text-white">
              {dua.arabic}
            </p>
            <p dir="rtl" lang="ur" className="text-slate-300 leading-8 text-right mt-3">
              {dua.meaning}
            </p>
            <small className="text-slate-500 block mt-3">{dua.source}</small>
          </article>
        ))}
      </section>
      <p className="text-xs text-slate-500 mt-8 leading-6" dir="rtl" lang="ur">
        قرآنی عربی اور حوالہ جات درج کیے گئے ہیں۔ ترجمہ مفہومی ہے؛ کسی فقہی مسئلے یا حدیث کی صحت کے لیے مستند عالم یا اصل ماخذ سے رجوع کریں۔
      </p>
    </AppShell>
  );
}
