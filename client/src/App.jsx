import { HashRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RequireRole from './components/RequireRole.jsx';
import AdminConversationPage from './pages/AdminConversationPage.jsx';
import AdminConversationsPage from './pages/AdminConversationsPage.jsx';
import AdminHomePage from './pages/AdminHomePage.jsx';
import CustomerBookingPage from './pages/CustomerBookingPage.jsx';
import CustomerBookingsPage from './pages/CustomerBookingsPage.jsx';
import CustomerChatPage from './pages/CustomerChatPage.jsx';
import CustomerHomePage from './pages/CustomerHomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import PaymentResultPage from './pages/PaymentResultPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import SignInPage from './pages/SignInPage.jsx';
import StaffHomePage from './pages/StaffHomePage.jsx';
import SuperadminHomePage from './pages/SuperadminHomePage.jsx';
import TestPaymentPage from './pages/TestPaymentPage.jsx';
import './styles/foundation.css';

// Route map: FRONTEND.md, section 4. Each role's routes sit under its RequireRole.
function App() {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path='/' element={<ServicesPage />} />
          <Route path='/sign-in' element={<SignInPage />} />
          <Route element={<RequireRole role='customer' />}>
            <Route path='/customer' element={<CustomerHomePage />} />
            <Route path='/customer/chat' element={<CustomerChatPage />} />
            <Route path='/customer/bookings' element={<CustomerBookingsPage />} />
            <Route path='/customer/bookings/:id' element={<CustomerBookingPage />} />
            <Route path='/test-payment/:paymentId' element={<TestPaymentPage />} />
            <Route path='/payments/:paymentId' element={<PaymentResultPage />} />
          </Route>
          <Route element={<RequireRole role='admin' />}>
            <Route path='/admin' element={<AdminHomePage />} />
            <Route path='/admin/conversations' element={<AdminConversationsPage />} />
            <Route path='/admin/conversations/:id' element={<AdminConversationPage />} />
          </Route>
          <Route element={<RequireRole role='staff' />}>
            <Route path='/staff' element={<StaffHomePage />} />
          </Route>
          <Route element={<RequireRole role='superadmin' />}>
            <Route path='/superadmin' element={<SuperadminHomePage />} />
          </Route>
          <Route path='*' element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}

export default App;
