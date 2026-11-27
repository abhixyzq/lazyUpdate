'use client';

import React, { useState } from 'react';
import {
  X,
  Send,
  CheckCircle2,
  MessageSquareHeart,
  Sparkles,
  Bug,
  FileText,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: 'suggestion' | 'review';
}

const CATEGORIES = [
  { id: 'Suggestion', label: 'Suggestion', icon: Sparkles },
  { id: 'Syllabus / PYQ Request', label: 'Syllabus / PYQ', icon: FileText },
  { id: 'Bug Report', label: 'Bug Report', icon: Bug },
  { id: 'Other', label: 'Other', icon: HelpCircle },
];

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [category, setCategory] = useState<string>('Suggestion');
  const [contact, setContact] = useState<string>('');
  const [contactError, setContactError] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [nameAndCollege, setNameAndCollege] = useState<string>('');
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const isValidContact = (val: string): boolean => {
    const trimmed = val.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    const digitsOnly = trimmed.replace(/[\s\-+()]/g, '');
    const isPhone = /^\d{10,13}$/.test(digitsOnly);
    return isEmail || isPhone;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isSubmitting) return;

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
          _subject: `Lazy PU Feedback: [${category}]`,
          _template: 'table',
          _captcha: 'false',
          Topic: category,
          Contact: contact.trim(),
          Student: nameAndCollege.trim() || 'Anonymous Student',
          Message: message.trim(),
          Submitted_At: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
        }),
      });

      try {
        const existing = JSON.parse(
          localStorage.getItem('lazy_pu_feedbacks_v1') || '[]'
        );
        existing.push({
          id: Date.now().toString(),
          date: new Date().toISOString(),
          category,
          contact: contact.trim(),
          message: message.trim(),
          nameAndCollege: nameAndCollege.trim(),
        });
        localStorage.setItem('lazy_pu_feedbacks_v1', JSON.stringify(existing));
      } catch {
        // ignore localStorage errors
      }

      setIsSubmitted(true);
    } catch (err) {
      console.warn('Feedback modal submission error:', err);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-3 pb-20 sm:p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl text-slate-900 max-h-[82vh] sm:max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close feedback form"
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {isSubmitted ? (
          <div className="py-5 text-center space-y-3 animate-in zoom-in-95 duration-200">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-base font-black text-slate-900">
              Thank You for Your Feedback!
            </h3>
            <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
              Your suggestion has been sent directly to our support team.
            </p>

            <div className="pt-2">
              <button
                onClick={() => {
                  setIsSubmitted(false);
                  setMessage('');
                  onClose();
                }}
                className="rounded-2xl bg-[#0a2558] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#071b40] transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Header */}
            <div className="flex items-center gap-3 pr-8">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#0a2558] border border-blue-100">
                <MessageSquareHeart className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Feedback &amp; Suggestions
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Share an idea, syllabus request, or report an issue
                </p>
              </div>
            </div>

            {/* Topic Selector */}
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Topic
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`flex items-center gap-2 rounded-xl p-2 text-xs font-semibold transition text-left border cursor-pointer ${
                        isSelected
                          ? 'bg-[#0a2558] text-white border-[#0a2558] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-[#fde047]' : 'text-slate-500'}`} />
                      <span className="truncate">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Name / College */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Name &amp; College <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={nameAndCollege}
                onChange={(e) => setNameAndCollege(e.target.value)}
                placeholder="e.g. Rahul, Patna Science College"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0a2558] focus:outline-hidden transition"
              />
            </div>

            {/* Email or Phone (Required) */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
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
                <p className="mt-1 text-[11px] font-medium text-rose-600">{contactError}</p>
              )}
            </div>

            {/* Message */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Your Message / Suggestion <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your suggestion, missing syllabus, or bug details..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0a2558] focus:outline-hidden transition resize-none"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!message.trim() || !contact.trim() || isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#0a2558] hover:bg-[#071b40] disabled:opacity-50 text-white font-semibold py-2.5 px-4 text-xs transition shadow-xs active:scale-98 cursor-pointer"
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
      </div>
    </div>
  );
};
