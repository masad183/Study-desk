import {
  BookOpen,
  Calculator,
  CheckSquare,
  GraduationCap,
  Languages,
  LayoutDashboard,
  Menu,
  MessageSquare,
  X,
} from "lucide-react";
import type { StudySection } from "../types/study";

interface NavItem {
  id: StudySection;
  label: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "chat", label: "AI Chat Assistant", icon: MessageSquare },
  { id: "math", label: "Math Solver", icon: Calculator },
  { id: "notes", label: "Study Notes", icon: BookOpen },
  { id: "quiz", label: "Quiz Generator", icon: CheckSquare },
  { id: "english", label: "English Learning", icon: Languages },
];

interface NavigationProps {
  activeSection: StudySection;
  onSelectSection: (section: StudySection) => void;
  savedCount: number;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: (open: boolean) => void;
}

export function Navigation({
  activeSection,
  onSelectSection,
  savedCount,
  mobileMenuOpen,
  onToggleMobileMenu,
}: NavigationProps) {
  const handleSelect = (section: StudySection) => {
    onSelectSection(section);
    onToggleMobileMenu(false);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
            <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Smart Study Helper
          </span>
        </div>

        <nav aria-label="Primary Study Tools" className="flex-1 space-y-1 p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? "text-blue-700" : "text-slate-400"}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
            <p className="text-xs font-semibold text-slate-800">Saved Study Items</p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {savedCount} {savedCount === 1 ? "item" : "items"} in your local library
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header (single row <= 56px, well under 15% mobile sticky cap) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 lg:hidden">
        <button
          type="button"
          onClick={() => handleSelect("dashboard")}
          className="flex items-center gap-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-700 text-white shrink-0">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Smart Study Helper
          </span>
        </button>

        <button
          type="button"
          onClick={() => onToggleMobileMenu(!mobileMenuOpen)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => onToggleMobileMenu(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Mobile Navigation"
            className="fixed inset-y-0 left-0 flex w-72 max-w-[82vw] flex-col bg-white border-r border-slate-200 shadow-lg"
          >
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="font-display text-sm font-bold text-slate-900">
                Smart Study Helper
              </span>
              <button
                type="button"
                onClick={() => onToggleMobileMenu(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-1 p-3 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "text-slate-700 hover:bg-slate-50 border border-transparent"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? "text-blue-700" : "text-slate-400"}`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="border-t border-slate-200 p-4">
              <p className="text-xs font-medium text-slate-600 tabular-nums">
                {savedCount} saved {savedCount === 1 ? "item" : "items"}
              </p>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
