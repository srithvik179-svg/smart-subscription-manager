import { useCallback, useEffect, useState } from 'react';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal.jsx';
import { Layout } from './components/Layout.jsx';
import { SubscriptionDetailModal } from './components/SubscriptionDetailModal.jsx';
import { SubscriptionModal } from './components/SubscriptionModal.jsx';
import { Toast } from './components/Toast.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { RemindersPage } from './pages/RemindersPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { SubscriptionsPage } from './pages/SubscriptionsPage.jsx';
import { api } from './services/api.js';

const DEFAULT_FILTERS = {
  search: '',
  category: 'All',
  status: 'all',
  billing_cycle: 'all',
  sort_by: 'renewal_date',
  sort_order: 'asc',
};

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [apiHealthy, setApiHealthy] = useState(true);

  // Core data states
  const [summary, setSummary] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [report, setReport] = useState(null);
  const [remindersData, setRemindersData] = useState(null);

  // Loading states
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [loadingReminders, setLoadingReminders] = useState(false);

  // Filters & query configuration
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [reportMonths, setReportMonths] = useState(6);
  const [reminderConfig, setReminderConfig] = useState({
    days: 14,
    mode: 'window',
    includeOverdue: true,
  });

  // Modal & toast states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState(null);
  const [deletingSubscription, setDeletingSubscription] = useState(null);
  const [detailSubscriptionId, setDetailSubscriptionId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const checkHealth = useCallback(async () => {
    try {
      await api.getHealth();
      setApiHealthy(true);
    } catch {
      setApiHealthy(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    try {
      const res = await api.getDashboardSummary(14);
      setSummary(res.data);
      setApiHealthy(true);
    } catch (err) {
      showToast(err.message || 'Failed to load dashboard', 'error');
    } finally {
      setLoadingDashboard(false);
    }
  }, [showToast]);

  const loadSubscriptions = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await api.getSubscriptions(filters);
      setSubscriptions(res.data || []);
    } catch (err) {
      showToast(err.message || 'Failed to load subscriptions', 'error');
    } finally {
      setLoadingList(false);
    }
  }, [filters, showToast]);

  const loadReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const res = await api.getMonthlyReport(reportMonths);
      setReport(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to load monthly report', 'error');
    } finally {
      setLoadingReport(false);
    }
  }, [reportMonths, showToast]);

  const loadReminders = useCallback(async () => {
    setLoadingReminders(true);
    try {
      const res = await api.getReminders(reminderConfig);
      setRemindersData(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to load reminders', 'error');
    } finally {
      setLoadingReminders(false);
    }
  }, [reminderConfig, showToast]);

  const refreshAllViews = useCallback(async () => {
    await Promise.all([
      checkHealth(),
      loadDashboard(),
      loadSubscriptions(),
      loadReport(),
      loadReminders(),
    ]);
  }, [checkHealth, loadDashboard, loadSubscriptions, loadReport, loadReminders]);

  useEffect(() => {
    checkHealth();
    loadDashboard();
    loadReminders();
    loadReport();
  }, [checkHealth, loadDashboard, loadReminders, loadReport]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSubscriptions();
    }, filters.search ? 200 : 0);
    return () => clearTimeout(timer);
  }, [loadSubscriptions, filters.search]);

  const handleOpenCreate = () => {
    setEditingSubscription(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (sub) => {
    setEditingSubscription(sub);
    setModalOpen(true);
  };

  const handleSaveSubscription = async (payload) => {
    if (editingSubscription?.id) {
      await api.updateSubscription(editingSubscription.id, payload);
      showToast(`Updated "${payload.name}"`);
    } else {
      await api.createSubscription(payload);
      showToast(`Added "${payload.name}"`);
    }
    await refreshAllViews();
  };

  const handleDeleteSubscription = async (id) => {
    try {
      await api.deleteSubscription(id);
      setDeletingSubscription(null);
      showToast('Subscription deleted');
      await refreshAllViews();
    } catch (err) {
      showToast(err.message || 'Failed to delete subscription', 'error');
    }
  };

  const handleRenewSubscription = async (id) => {
    try {
      const res = await api.renewSubscription(id);
      showToast(`Renewed "${res.data.name}" — next due ${res.data.renewal_date}`);
      await refreshAllViews();
    } catch (err) {
      showToast(err.message || 'Failed to renew subscription', 'error');
    }
  };

  const handleToggleStatus = async (id, nextStatus) => {
    try {
      const res = await api.updateSubscriptionStatus(id, nextStatus);
      showToast(`"${res.data.name}" marked as ${nextStatus}`);
      await refreshAllViews();
    } catch (err) {
      showToast(err.message || 'Failed to update status', 'error');
    }
  };

  const handleFilterCategoryFromDashboard = (category) => {
    setFilters((prev) => ({ ...prev, category }));
    setActiveTab('subscriptions');
  };

  const reminderBadgeCount = remindersData?.summary?.totalReminders ?? summary?.upcomingRenewalsCount ?? 0;

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onOpenCreate={handleOpenCreate}
      reminderBadgeCount={reminderBadgeCount}
      apiHealthy={apiHealthy}
    >
      {activeTab === 'dashboard' && (
        <DashboardPage
          summary={summary}
          loading={loadingDashboard}
          onNavigateTab={setActiveTab}
          onFilterCategory={handleFilterCategoryFromDashboard}
          onOpenCreate={handleOpenCreate}
          onRenew={handleRenewSubscription}
          onViewDetail={setDetailSubscriptionId}
        />
      )}

      {activeTab === 'subscriptions' && (
        <SubscriptionsPage
          subscriptions={subscriptions}
          loading={loadingList}
          filters={filters}
          onFilterChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onOpenCreate={handleOpenCreate}
          onEdit={handleOpenEdit}
          onDelete={setDeletingSubscription}
          onRenew={handleRenewSubscription}
          onToggleStatus={handleToggleStatus}
          onViewDetail={setDetailSubscriptionId}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsPage
          report={report}
          loading={loadingReport}
          months={reportMonths}
          onChangeMonths={setReportMonths}
          onViewDetail={setDetailSubscriptionId}
        />
      )}

      {activeTab === 'reminders' && (
        <RemindersPage
          remindersData={remindersData}
          loading={loadingReminders}
          reminderConfig={reminderConfig}
          onConfigChange={(patch) => setReminderConfig((prev) => ({ ...prev, ...patch }))}
          onRenew={handleRenewSubscription}
          onEdit={handleOpenEdit}
          onViewDetail={setDetailSubscriptionId}
        />
      )}

      <SubscriptionModal
        isOpen={modalOpen}
        initialData={editingSubscription}
        onClose={() => {
          setModalOpen(false);
          setEditingSubscription(null);
        }}
        onSave={handleSaveSubscription}
      />

      <ConfirmDeleteModal
        subscription={deletingSubscription}
        onCancel={() => setDeletingSubscription(null)}
        onConfirm={handleDeleteSubscription}
      />

      <SubscriptionDetailModal
        subscriptionId={detailSubscriptionId}
        onClose={() => setDetailSubscriptionId(null)}
        onRenew={handleRenewSubscription}
        onEdit={handleOpenEdit}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </Layout>
  );
}

export default App;
