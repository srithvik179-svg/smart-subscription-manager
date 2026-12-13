import {
  BarChart3,
  BellRing,
  CreditCard,
  LayoutDashboard,
  Plus,
  Repeat,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
  { id: 'reports', label: 'Monthly Reports', icon: BarChart3 },
  { id: 'reminders', label: 'Reminders', icon: BellRing },
];

export function Layout({
  activeTab,
  onTabChange,
  onOpenCreate,
  reminderBadgeCount = 0,
  apiHealthy = true,
  children,
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Repeat className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">SmartSub</p>
              <p className="text-xs text-slate-500">Recurring Payment Manager</p>
            </div>
          </div>

          <nav className="flex-1 space-y-1 p-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.id === 'reminders' && reminderBadgeCount > 0 && (
                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white">
                      {reminderBadgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-200 p-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiHealthy ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                {apiHealthy ? 'PostgreSQL API Connected' : 'API Connection Issue'}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white lg:hidden">
                  <Repeat className="h-4 w-4" />
                </div>
                <div>
                  <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                    Smart Subscription &amp; Recurring Payment Manager
                  </h1>
                  <p className="hidden text-xs text-slate-500 sm:block">
                    Monitor renewals, categorize recurring expenses, and prevent surprise charges.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenCreate}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add Subscription</span>
              </button>
            </div>

            {/* Mobile Nav Tabs */}
            <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                    {item.id === 'reminders' && reminderBadgeCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                          isActive ? 'bg-white text-indigo-700' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {reminderBadgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
