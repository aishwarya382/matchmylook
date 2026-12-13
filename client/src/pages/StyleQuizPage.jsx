import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

const QUESTIONS = [
  {
    key: 'vibe',
    question: '1. What is your everyday style vibe?',
    options: ['Minimalist', 'Classic', 'Streetwear', 'Ethnic / Fusion'],
  },
  {
    key: 'palette',
    question: '2. Which color family do you reach for most?',
    options: ['Warm Earthy (Maroon, Terracotta, Gold)', 'Cool Neutrals (Navy, Ivory, Grey)', 'Bold & Festive'],
  },
  {
    key: 'occasion',
    question: '3. What do you dress up for most often?',
    options: ['College / Casual', 'Office / Interviews', 'Festivals & Weddings'],
  },
  {
    key: 'budget',
    question: '4. Your typical outfit budget?',
    options: ['Under ₹1,500', '₹1,500 – ₹3,500', '₹3,500+'],
  },
  {
    key: 'undertone',
    question: '5. Which jewelry metal flatters you more?',
    options: ['Gold (Warm)', 'Silver / Platinum (Cool)', 'Both look great (Neutral)'],
  },
];

export default function StyleQuizPage() {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState({});

  const handleSelect = (key, value) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    localStorage.setItem('matchmylook_style_quiz', JSON.stringify(answers));
    toast.success('Style profile saved! Personalizing your matches.');
    navigate('/upload');
  };

  const allAnswered = QUESTIONS.every((q) => Boolean(answers[q.key]));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-stone-900">
          Quick Style Quiz
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          5 quick questions to personalize your first outfit recommendations.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {QUESTIONS.map((q) => (
          <div key={q.key} className="glass-panel rounded-2xl p-5">
            <h3 className="font-medium text-stone-900">{q.question}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {q.options.map((opt) => {
                const active = answers[q.key] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelect(q.key, opt)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#5C1A2A] text-white'
                        : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <button
          type="submit"
          disabled={!allAnswered}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#5C1A2A] py-3.5 px-6 text-base font-semibold text-white shadow-lg transition hover:opacity-95 disabled:opacity-50"
        >
          <Sparkles className="h-5 w-5" />
          Save &amp; Start Styling
        </button>
      </form>
    </div>
  );
}
