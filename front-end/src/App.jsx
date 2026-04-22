import { Route, Switch } from "wouter";
import { AuthProvider } from "./lib/auth-context";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ProfilePage from "./pages/ProfilePage";
import BotPage from "./pages/BotPage";
import AdminPage from "./pages/AdminPage";
import MyListingsPage from "./pages/MyListingsPage"
import AddListingPage from "./pages/AddListingPage"
import EditListingPage from "./pages/EditListingPage"
import PaymentResultPage from "./pages/PaymentResultPage";
import ListingDetailPage from "./pages/ListingDetailPage";
import FloatingAIChat from "./components/FloatingAIChat";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import VerifyPhonePage from "./pages/VerifyPhonePage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import MessagesPage from "./pages/MessagesPage";
import ComplaintPage from "./pages/ComplaintPage";
import NotificationsPage from "./pages/NotificationsPage";

export default function App() {
  return (
    <AuthProvider>
      <Navbar />
      <main style={{ padding: 16 }}>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/login" component={LoginPage} />
          <Route path="/register" component={RegisterPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route path="/notifications" component={NotificationsPage} />
          <Route path="/bot" component={BotPage} />
          <Route path="/admin" component={AdminPage} />
          <Route path="/my-listings" component={MyListingsPage} />
          <Route path="/listings/new" component={AddListingPage} />
          <Route path="/listings/:id/edit" component={EditListingPage} />
          <Route path="/payment/result" component={PaymentResultPage} />
          <Route path="/listings/:id" component={ListingDetailPage} />
          <Route path="/verify-email" component={VerifyEmailPage} />
          <Route path="/verify-phone" component={VerifyPhonePage} />
          <Route path="/reset-password" component={ResetPasswordPage} />
          <Route path="/report-issue" component={ComplaintPage} />
          <Route path="/messages/:conversationId?" component={MessagesPage} />
          <Route>Not found</Route>
        </Switch>
      </main>
      <FloatingAIChat />
    </AuthProvider>
  );
}