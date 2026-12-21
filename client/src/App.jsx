import React, { useState, useCallback, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext.jsx';
import { McpProvider, useMcp } from './context/McpContext.jsx';
import Layout from './components/Layout.jsx';
import AuthModal from './components/AuthModal.jsx';
import McpDrawer from './components/McpDrawer.jsx';
import AiChatDrawer from './components/AiChatDrawer.jsx';
import DiscoverPage from './pages/DiscoverPage.jsx';
import GroupOrderPage from './pages/GroupOrderPage.jsx';
import SubscriptionPage from './pages/SubscriptionPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import ArchitecturePage from './pages/ArchitecturePage.jsx';
import { apiRequest } from './lib/api.js';

function AppShell() {
  const { refreshMcp } = useMcp();
  const [activeTab, setActiveTab] = useState('discover');
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [orderingSku, setOrderingSku] = useState(null);
  const [pendingGroupItem, setPendingGroupItem] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Support deep links like /?group=ARV204 from QR scans
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('group')) {
      setActiveTab('group');
    } else if (params.get('auth') === 'google_success') {
      showToast('Signed in with Google OAuth 2.0!');
    }
  }, [showToast]);

  const handleOrderMeal = async (meal, source = 'budget-finder') => {
    setOrderingSku(meal.sku);
    try {
      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ itemSku: meal.sku, quantity: 1, source }),
      });
      await refreshMcp();
      showToast(`Ordered ${meal.name} for ₹${res.pricing.totalPrice} TruePrice (saved ₹${res.pricing.savings})!`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setOrderingSku(null);
    }
  };

  const handleAddToGroup = (meal) => {
    setPendingGroupItem(meal);
    setActiveTab('group');
    showToast(`Opening SquadCart to pool ${meal.name}`);
  };

  return (
    <Layout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onOpenAiChat={() => setAiChatOpen(true)}
      toast={toast}
    >
      {activeTab === 'discover' && (
        <DiscoverPage
          onNavigate={setActiveTab}
          onOrderMeal={handleOrderMeal}
          onAddToGroup={handleAddToGroup}
          orderingSku={orderingSku}
        />
      )}
      {activeTab === 'group' && (
        <GroupOrderPage
          onToast={showToast}
          pendingGroupItem={pendingGroupItem}
          clearPendingGroupItem={() => setPendingGroupItem(null)}
        />
      )}
      {activeTab === 'pass' && <SubscriptionPage onToast={showToast} />}
      {activeTab === 'orders' && <OrdersPage onToast={showToast} />}
      {activeTab === 'arch' && <ArchitecturePage />}

      <AuthModal onToast={showToast} />
      <McpDrawer />
      <AiChatDrawer
        open={aiChatOpen}
        onClose={() => setAiChatOpen(false)}
        onOrderMeal={(meal, src) => {
          handleOrderMeal(meal, src);
          setAiChatOpen(false);
        }}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <McpProvider>
        <AppShell />
      </McpProvider>
    </AuthProvider>
  );
}
