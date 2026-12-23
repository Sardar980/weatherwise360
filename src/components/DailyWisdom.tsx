"use client";

import { useEffect, useState } from "react";
import { Sparkles, Brain, RefreshCw, Heart } from "lucide-react";

const sayings = [
  "ہر نئی صبح ایک نیا موقع ہے؛ شکر ادا کرو اور آگے بڑھو۔",
  "اللہ پر بھروسا رکھو، کوشش تمہاری ذمہ داری ہے اور نتیجہ اُس کے ہاتھ میں ہے۔",
  "نرم لہجہ اور اچھا اخلاق انسان کی سب سے خوبصورت پہچان ہیں۔",
  "جو وقت کی قدر کرتا ہے، وقت بھی اسے آگے بڑھنے کا موقع دیتا ہے۔",
  "مشکل موسم ہمیشہ نہیں رہتا، مگر مضبوط لوگ آگے بڑھتے رہتے ہیں۔",
  "الحمدللہ ہر حال میں؛ شکر دل کو سکون اور زندگی کو خوبصورتی دیتا ہے۔",
  "علم بانٹنے سے بڑھتا ہے، محبت بانٹنے سے پھیلتی ہے۔",
  "چھوٹے قدم بھی منزل تک پہنچاتے ہیں، بس سفر جاری رکھو۔",
  "آج کسی کے لیے آسانی پیدا کرو؛ یہی اصل خوبصورتی ہے۔",
  "امید کا دامن نہ چھوڑو، اندھیرے کے بعد روشنی ضرور آتی ہے۔",
  "اپنے آج کو بہتر بناؤ، کل خود بخود بہتر ہونے لگے گا۔",
  "خوبصورت سوچ، اچھا کردار اور سچی نیت انسان کا اصل زیور ہیں۔"
];

const questions = [
  { q: "بارش کے امکان کو عام طور پر کس اکائی میں دکھایا جاتا ہے؟", a: ["فیصد (%)", "ڈگری", "کلومیٹر"], correct: 0, explain: "بارش کا امکان فیصد میں ظاہر کیا جاتا ہے۔" },
  { q: "ہوا کی رفتار عام طور پر کس اکائی میں دیکھی جاتی ہے؟", a: ["لیٹر", "کلومیٹر فی گھنٹہ", "ڈگری سیلسیس"], correct: 1, explain: "WeatherWise 360 ہوا کی رفتار km/h میں دکھاتا ہے۔" },
  { q: "UV Index کس چیز کے بارے میں آگاہ کرتا ہے؟", a: ["سورج کی بالائے بنفشی شعاعیں", "ہوا کا دباؤ", "بارش کی مقدار"], correct: 0, explain: "UV Index سورج کی بالائے بنفشی شعاعوں کی شدت بتاتا ہے۔" },
  { q: "دن اور رات کی تبدیلی کی بنیادی وجہ کیا ہے؟", a: ["چاند کی گردش", "زمین کا اپنے محور پر گھومنا", "بادل"], correct: 1, explain: "زمین اپنے محور پر گھومتی ہے، اسی سے دن اور رات ہوتے ہیں۔" }
];

export default function DailyWisdom() {
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [question, setQuestion] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ww360-wisdom-history") || "[]");
      if (Array.isArray(saved)) setHistory(saved.slice(-30));
      const day = new Date().toISOString().slice(0, 10);
      const savedDay = localStorage.getItem("ww360-wisdom-day");
      const savedIndex = Number(localStorage.getItem("ww360-wisdom-index") || 0);
      if (savedDay === day && Number.isFinite(savedIndex)) setIndex(savedIndex % sayings.length);
      else {
        const next = (savedIndex + 1) % sayings.length;
        setIndex(next);
        localStorage.setItem("ww360-wisdom-day", day);
        localStorage.setItem("ww360-wisdom-index", String(next));
      }
    } catch {}
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex(current => {
        const next = (current + 1) % sayings.length;
        try {
          const updated = [sayings[next], ...history].slice(0, 30);
          localStorage.setItem("ww360-wisdom-history", JSON.stringify(updated));
        } catch {}
        return next;
      });
    }, 12000);
    return () => window.clearInterval(timer);
  }, [history]);

  function nextQuestion() {
    setAnswer(null);
    setQuestion(current => (current + 1) % questions.length);
  }

  const item = questions[question];

  return (
    <section className="ww-extras-grid mb-6">
      <article className="ww-wisdom-card">
        <div className="ww-extra-kicker"><Sparkles size={15}/> آج کی خوبصورت بات</div>
        <div className="ww-wisdom-text" key={index}>{sayings[index]}</div>
        <div className="ww-wisdom-bottom">
          <span><Heart size={13}/> مثبت سوچ · اچھی زندگی</span>
          <button type="button" onClick={() => setIndex(v => (v + 1) % sayings.length)}><RefreshCw size={13}/> اگلی بات</button>
        </div>
        <div className="ww-wisdom-history">محفوظ شدہ اقوال: {history.length} · خودکار تبدیلی ہر 12 سیکنڈ بعد</div>
      </article>

      <article className="ww-quiz-card">
        <div className="ww-extra-kicker"><Brain size={15}/> Weather Brain · روزانہ کوئز</div>
        <div className="ww-quiz-question">{item.q}</div>
        <div className="ww-quiz-options">
          {item.a.map((choice, i) => (
            <button key={choice} type="button" disabled={answer !== null}
              className={answer === i ? (i === item.correct ? "correct" : "wrong") : ""}
              onClick={() => { setAnswer(i); if (i === item.correct) setScore(v => v + 1); }}>
              {choice}
            </button>
          ))}
        </div>
        {answer !== null && <p className="ww-quiz-feedback">{answer === item.correct ? "شاباش! بالکل درست۔" : "کوئی بات نہیں، سیکھنا جاری رکھیں۔"} {item.explain}</p>}
        <div className="ww-quiz-bottom"><span>اس سیشن کے پوائنٹس: {score}</span><button type="button" onClick={nextQuestion}>اگلا سوال ↗</button></div>
      </article>

      <article className="ww-islamic-card" id="islamic-guidance">
        <div className="ww-extra-kicker"><span>🌙</span> اسلامی ڈیلی کارنر</div>
        <div className="ww-islamic-label">آج کی قرآنی یاد دہانی</div>
        <div className="ww-islamic-verse" dir="rtl">
          فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا
        </div>
        <p className="ww-islamic-translation" dir="rtl">
          پس بے شک ہر مشکل کے ساتھ آسانی ہے۔ بے شک ہر مشکل کے ساتھ آسانی ہے۔
        </p>
        <small className="ww-islamic-source">سورۃ الشرح، آیات 5–6</small>
        <div className="ww-islamic-divider" />
        <div className="ww-islamic-label">آج کی دعا</div>
        <p className="ww-islamic-verse" dir="rtl">
          رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ
        </p>
        <p className="ww-islamic-translation" dir="rtl">
          اے ہمارے رب! ہمیں دنیا میں بھلائی عطا فرما اور آخرت میں بھی بھلائی عطا فرما اور ہمیں آگ کے عذاب سے بچا۔
        </p>
        <small className="ww-islamic-source">سورۃ البقرۃ، آیت 201</small>
        <a className="ww-islamic-link" href="/islamic">مزید اسلامی رہنمائی اور اذکار دیکھیں ↗</a>
      </article>
    </section>
  );
}
