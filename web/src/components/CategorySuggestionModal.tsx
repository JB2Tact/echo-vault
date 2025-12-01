import React, { useState } from 'react';
import { Check, ChevronDown, Sparkles, Tag } from 'lucide-react';
import { Modal } from './Modal';
import { ACADEMIC_CATEGORIES, getCategoryInfo, type CategoryName } from '../utils/topicDetection';

interface CategorySuggestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  suggestedCategory: CategoryName;
  secondaryCategories?: CategoryName[];
  keyTopics?: string[];
  confidence: number;
  onConfirm: (category: CategoryName) => void;
  onSkip: () => void;
  noteTitle: string;
}

export const CategorySuggestionModal: React.FC<CategorySuggestionModalProps> = ({
  isOpen,
  onClose,
  suggestedCategory,
  secondaryCategories = [],
  keyTopics = [],
  confidence,
  onConfirm,
  onSkip,
  noteTitle,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryName>(suggestedCategory);
  const [showAllCategories, setShowAllCategories] = useState(false);

  const suggestedInfo = getCategoryInfo(suggestedCategory);

  const handleConfirm = () => {
    onConfirm(selectedCategory);
  };

  const allCategories = Object.keys(ACADEMIC_CATEGORIES) as CategoryName[];

  // Show suggested + secondary categories at top, rest below
  const primaryOptions = [suggestedCategory, ...secondaryCategories.filter(c => c !== suggestedCategory)];
  const otherCategories = allCategories.filter(c => !primaryOptions.includes(c));

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent/20 to-glow-purple/20 border border-accent/20 flex items-center justify-center">
            <Sparkles size={24} className="text-accent" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Categorize Your Note</h2>
            <p className="text-sm text-white/40">We detected some topics in your recording</p>
          </div>
        </div>

        {/* Note preview */}
        <div className="mb-6 p-4 bg-white/[0.02] border border-white/[0.06] rounded-xl">
          <p className="text-sm text-white/60 mb-1">Note title</p>
          <p className="text-white font-medium truncate">{noteTitle}</p>
        </div>

        {/* Key topics detected */}
        {keyTopics.length > 0 && (
          <div className="mb-6">
            <p className="text-sm text-white/60 mb-2 flex items-center gap-2">
              <Tag size={14} />
              Key topics detected
            </p>
            <div className="flex flex-wrap gap-2">
              {keyTopics.slice(0, 5).map((topic, index) => (
                <span
                  key={index}
                  className="px-3 py-1.5 bg-accent/10 border border-accent/20 text-accent rounded-lg text-sm"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Suggested category */}
        <div className="mb-4">
          <p className="text-sm text-white/60 mb-3 flex items-center gap-2">
            <Sparkles size={14} />
            AI Suggested Category
            {confidence > 0.7 && (
              <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-full">
                High confidence
              </span>
            )}
          </p>
          
          <button
            onClick={() => setSelectedCategory(suggestedCategory)}
            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-200 ${
              selectedCategory === suggestedCategory
                ? 'bg-accent/10 border-accent/50'
                : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.1]'
            }`}
          >
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${suggestedInfo.color} flex items-center justify-center`}>
              <span className="text-xl">{suggestedInfo.icon}</span>
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-white">{suggestedCategory}</p>
              <p className="text-sm text-white/40">Recommended based on your content</p>
            </div>
            {selectedCategory === suggestedCategory && (
              <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center">
                <Check size={14} className="text-white" />
              </div>
            )}
          </button>
        </div>

        {/* Alternative categories */}
        {secondaryCategories.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-white/40 mb-2">Other possibilities</p>
            <div className="flex flex-wrap gap-2">
              {secondaryCategories.map((category) => {
                const info = getCategoryInfo(category);
                return (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all duration-200 ${
                      selectedCategory === category
                        ? 'bg-accent/10 border-accent/50'
                        : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.1]'
                    }`}
                  >
                    <span>{info.icon}</span>
                    <span className="text-sm text-white">{category}</span>
                    {selectedCategory === category && (
                      <Check size={14} className="text-accent" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Show all categories toggle */}
        <button
          onClick={() => setShowAllCategories(!showAllCategories)}
          className="flex items-center gap-2 text-sm text-white/40 hover:text-white/60 transition-colors mb-4"
        >
          <ChevronDown
            size={16}
            className={`transition-transform ${showAllCategories ? 'rotate-180' : ''}`}
          />
          {showAllCategories ? 'Show less' : 'Choose a different category'}
        </button>

        {/* All categories grid */}
        {showAllCategories && (
          <div className="grid grid-cols-2 gap-2 mb-6 max-h-60 overflow-y-auto p-1">
            {otherCategories.map((category) => {
              const info = getCategoryInfo(category);
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all duration-200 ${
                    selectedCategory === category
                      ? 'bg-accent/10 border-accent/50'
                      : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.1]'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${info.color} flex items-center justify-center flex-shrink-0`}>
                    <span className="text-sm">{info.icon}</span>
                  </div>
                  <span className="text-sm text-white text-left truncate">{category}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={onSkip}
            className="flex-1 py-3 px-4 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.1] rounded-xl text-white/60 hover:text-white font-medium transition-all"
          >
            Skip for now
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-accent to-glow-purple hover:shadow-glow rounded-xl font-semibold transition-all duration-300"
          >
            <Check size={18} />
            Save to {selectedCategory}
          </button>
        </div>
      </div>
    </Modal>
  );
};
