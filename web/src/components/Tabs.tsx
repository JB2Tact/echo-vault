import React from 'react';

interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface TabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange }) => {
  const activeIndex = tabs.findIndex((t) => t.id === activeTab);

  return (
    <div className="relative">
      {/* Tab buttons */}
      <div
        className="flex bg-dark-600 rounded-lg p-1"
        role="tablist"
        aria-label="Note content tabs"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`
              flex-1 flex items-center justify-center gap-2
              py-2.5 px-4 rounded-md
              text-sm font-medium
              transition-all duration-200
              ${activeTab === tab.id
                ? 'bg-dark-400 text-white'
                : 'text-gray-400 hover:text-white hover:bg-dark-500'
              }
            `}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`tabpanel-${tab.id}`}
            id={`tab-${tab.id}`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active indicator */}
      <div
        className="absolute bottom-0 h-0.5 bg-netflix-red rounded-full transition-all duration-200"
        style={{
          width: `${100 / tabs.length}%`,
          left: `${(activeIndex * 100) / tabs.length}%`,
        }}
      />
    </div>
  );
};

interface TabPanelProps {
  id: string;
  activeTab: string;
  children: React.ReactNode;
}

export const TabPanel: React.FC<TabPanelProps> = ({ id, activeTab, children }) => {
  if (id !== activeTab) return null;

  return (
    <div
      role="tabpanel"
      id={`tabpanel-${id}`}
      aria-labelledby={`tab-${id}`}
      className="animate-fade-in"
    >
      {children}
    </div>
  );
};
