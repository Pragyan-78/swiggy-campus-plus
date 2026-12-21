import React, { useState, useCallback, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext.jsx';
import { McpProvider, useMcp } from './context/McpContext.jsx';
import { CartProvider, useCart } from './context/CartContext.jsx';
import Layout from './components/Layout.jsx';
import AuthModal from './components/AuthModal.jsx';
import McpDrawer from './components/McpDrawer.jsx';
import AiChatDrawer from './components/AiChatDrawer.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import OrderTrackerModal from './components/OrderTrackerModal.jsx';
import DiscoverPage from './pages/DiscoverPage.jsx';
import GroupOrderPage from './pages/GroupOrderPage.jsx';
import SubscriptionPage from './pages/SubscriptionPage.jsx';
import DineoutPage from './pages/DineoutPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import ArchitecturePage from './pages/ArchitecturePage.jsx';

function AppShell() {
  const { refreshMcp } = useMcp();
  const { addItem, setCartOpen } = useCart();
  const [activeTab, setActiveTab] = useState('discover');
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [pendingGroupItem, setPendingGroupItem] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('group')) {
      setActiveTab('group');
    } else if (params.get('auth') === 'google_success') {
      showToast('Signed in with Google OAuth 2.0!');
    }
  }, [showToast]);

  const handleAddToGroup = (meal) => {
    setPendingGroupItem(meal);
    setActiveTab('group');
    showToast(`Opening SquadCart to pool ${meal.name}`);
  };

  const handleAiOrder = (meal) => {
    addItem(meal);
    refreshMcp();
    setAiChatOpen(false);
    setCartOpen(true);
    showToast(`Added ${meal.name} to cart!`);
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
          onAddToGroup={handleAddToGroup}
          onToast={showToast}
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
      {activeTab === 'dineout' && <DineoutPage onToast={showToast} />}
      {activeTab === 'orders' && <OrdersPage onToast={showToast} />}
      {activeTab === 'arch' && <ArchitecturePage />}

      <AuthModal onToast={showToast} />
      <McpDrawer />
      <CartDrawer onToast={showToast} onConvertToGroup={handleAddToGroup} />
      <OrderTrackerModal />
      <AiChatDrawer
        open={aiChatOpen}
        onClose={() => setAiChatOpen(false)}
        onOrderMeal={handleAiOrder}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <McpProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </McpProvider>
    </AuthProvider>
  );
}
