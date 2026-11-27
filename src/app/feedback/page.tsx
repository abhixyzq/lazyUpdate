'use client';

import React, { useState } from 'react';
import { SubpageHeader } from '@/components/SubpageHeader';
import {
  Send,
  CheckCircle2,
  MessageSquareHeart,
  RefreshCw,
} from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';

export default function FeedbackPage() {
  const [category, setCategory] = useState<string>('Suggestion');
  const [contact, setContact] = useState<string>('');
  const [contactError, setContactError] = useState<string>('');
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [courseOrCollege, setCourseOrCollege] = useState<string>('');
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const categories = [
    'Suggestion',
    'Syllabus Request',
    'PYQs Request',
    'Bug Report',
    'Other',
  ];

  const isValidContact = (val: string): boolean => {
    const trimmed = val.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    const digitsOnly = trimmed.replace(/[\s\-+()]/g, '');
    const isPhone = /^\d{10,13}$/.test(digitsOnly);
    return isEmail || isPhone;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim() || isSubmitting) return;

    if (!isValidContact(contact)) {
      setContactError('Please enter a valid Email or 10-digit Phone No.');
      return;
    }
    setContactError('');

    setIsSubmitting(true);

    try {
      await fetch('https://formsubmit.co/ajax/support@nainix.me', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `Lazy PU Student Feedback: [${category}]`,
          _template: 'table',
          _captcha: 'false',
          Topic: category,
          Contact: contact.trim(),
          College_or_Course: courseOrCollege.trim() || 'Not specified',
          Message: feedbackText.trim(),
          Submitted_At: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        }),
      });

      try {
        const existing = JSON.parse(localStorage.getItem('lazy_pu_feedbacks_v1') || '[]');
        existing.push({
          id: Date.now().toString(),
          category,
          contact: contact.trim(),
          courseOrCollege,
          feedbackText,
          date: new Date().toISOString(),
        });
        localStorage.setItem('lazy_pu_feedbacks_v1', JSON.stringify(existing));
      } catch {
        // ignore storage errors
      }

      setIsSubmitted(true);
    } catch (err) {
      console.warn('Feedback direct submission error:', err);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-900 pb-28 sm:pb-24">
      <SubpageHeader
        title="Feedback & Suggestions"
        subtitle="Help us make Lazy PU better for every student"
      />

      <main className="mx-auto max-w-xl px-3 pt-4 space-y-4">
        {isSubmitted ? (
          <div className="rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-xs space-y-3 animate-in zoom-in-95 duration-200">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-base font-black text-slate-900">
              Thank You for Your Feedback!
            </h3>
            <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
              Your response has been sent to our support team. Your suggestions help us keep Lazy PU updated!
            </p>
            <div className="pt-2">
              <button
                onClick={() => {
                  setIsSubmitted(false);
                  setFeedbackText('');
                }}
                className="rounded-2xl bg-[#0a2558] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#071b40] transition cursor-pointer"
              >
                Send Another Response
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4"
          >
            {/* Header banner */}
            <div className="flex items-center gap-3 rounded-2xl bg-yellow-50/70 border border-yellow-200/80 p-3">
              <MessageSquareHeart className="h-6 w-6 text-[#0a2558] shrink-0" />
              <div>
                <h4 className="text-xs font-bold text-[#0a2558]">Feedback &amp; Suggestions</h4>
                <p className="text-[11px] text-slate-600">
                  Tell us what we should add or fix in Lazy PU.
                </p>
              </div>
            </div>

            {/* Category Pills */}
            <div>
              <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                Topic
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      category === cat
                        ? 'bg-[#0a2558] text-white shadow-xs'
                        : 'bg-slate-50 border border-slate-200/80 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Course / College (Optional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Name &amp; College / Course <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={courseOrCollege}
                onChange={(e) => setCourseOrCollege(e.target.value)}
                placeholder="e.g. Rahul, B.Sc Physics, Patna Science College"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0a2558] focus:outline-hidden transition"
              />
            </div>

            {/* Email or Phone (Required) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email or Phone No. <span className="text-rose-500">*</span>
              </label>
              <input
                required
                type="text"
                value={contact}
                onChange={(e) => {
                  setContact(e.target.value);
                  if (contactError) setContactError('');
                }}
                placeholder="e.g. name@gmail.com or 89********"
                className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden transition ${
                  contactError ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200 focus:border-[#0a2558]'
                }`}
              />
              {contactError && (
                <p className="mt-1 text-xs font-medium text-rose-600">{contactError}</p>
              )}
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Your Feedback / Suggestion <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Write your suggestion, bug report, or syllabus request here..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0a2558] focus:outline-hidden transition resize-none"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!feedbackText.trim() || !contact.trim() || isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#0a2558] hover:bg-[#071b40] disabled:opacity-50 text-white font-semibold py-3 px-4 text-xs transition shadow-2xs active:scale-98 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-[#fde047]" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 text-[#fde047]" />
                  <span>Submit Feedback</span>
                </>
              )}
            </button>
          </form>
        )}
      </main>

      {/* Persistent Bottom Nav */}
      <BottomNav />
    </div>
  );
}
