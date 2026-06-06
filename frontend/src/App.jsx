import { Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { NotificationProvider } from "./context/NotificationContext";
import Toast from "./components/common/Toast";
import ErrorBoundary from "./components/common/ErrorBoundary";
import AppLayout from "./components/common/AppLayout";
import AdminLayout from "./components/layout/AdminLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";
import RoleRoute from "./components/common/RoleRoute";
import OAuthCallback from "./pages/auth/OAuthCallback";
import OAuthConfirm from "./pages/auth/OAuthConfirm";

// Shared pages
import Home from "./pages/shared/Home";
import Profile from "./pages/shared/Profile";
import NotFound from "./pages/shared/NotFound";

// Auth pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import VerifyEmail from "./pages/auth/VerifyEmail";

// Patient pages
import PharmacyMapPage from "./pages/patient/PharmacyMapPage";
import PharmacyDetail from "./pages/patient/PharmacyDetail";
import MyOrders from "./pages/patient/MyOrders";
import TrackOrder from "./pages/patient/TrackOrder";
import PlaceOrder from "./pages/patient/PlaceOrder";
import Panier from "./pages/patient/Panier";

// Parashop pages
import ParaShopMapPage from "./pages/parashop/ParaShopMapPage";
import ParaShopDetail from "./pages/parashop/ParaShopDetail";

// Pharmacist pages
import PharmacistDashboard from "./pages/pharmacist/PharmacistDashboard";
import StockManagement from "./pages/pharmacist/StockManagement";
import OrdersManagement from "./pages/pharmacist/OrdersManagement";
import MedicamentManager from "./pages/pharmacist/MedicamentManager";
import Inventaire from "./pages/pharmacist/Inventaire";

// Parashop Manager pages
import ParaShopDashboard from "./pages/parashop/ParaShopDashboard";
import ParaOrdersManager from "./pages/parashop/ParaOrdersManager";
import ParaStockManager from "./pages/parashop/ParaStockManager";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import PharmacyManagement from "./pages/admin/PharmacyManagement";
import ParaShopManagement from "./pages/admin/ParaShopManagement";
import MedicamentManagement from "./pages/admin/MedicamentManagement";
import ParaProductManagement from "./pages/admin/ParaProductManagement";
import AllOrders from "./pages/admin/AllOrders";

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <NotificationProvider>
            <Toast />
            <Routes>

          {/* ── Admin routes — layout séparé, sans Navbar/Sidebar globale ── */}
          <Route element={<RoleRoute roles={["admin"]} />}>
            <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<UserManagement />} />
            <Route path="/admin/pharmacies" element={<PharmacyManagement />} />
            <Route path="/admin/parashops" element={<ParaShopManagement />} />
            <Route path="/admin/medicaments" element={<MedicamentManagement />} />
            <Route path="/admin/paraproducts" element={<ParaProductManagement />} />
            <Route path="/admin/orders" element={<AllOrders />} />
          </Route>
        </Route>

        {/* ── Toutes les autres routes — AppLayout avec Navbar + Sidebar ── */}
        <Route element={<AppLayout />}>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/verify-email/:token" element={<VerifyEmail />} />
          <Route path="/oauth/callback" element={<OAuthCallback />} />
          <Route path="/oauth-confirm" element={<OAuthConfirm />} />

          {/* Authenticated */}
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* Patient */}
          <Route element={<RoleRoute roles={["user", "admin"]} />}>
            <Route path="/pharmacies" element={<PharmacyMapPage />} />
            <Route path="/pharmacies/:id" element={<PharmacyDetail />} />
            <Route path="/parashops" element={<ParaShopMapPage />} />
            <Route path="/parashops/:id" element={<ParaShopDetail />} />
            <Route path="/panier" element={<Panier />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/orders/track/:id" element={<TrackOrder />} />
            <Route path="/orders/place" element={<PlaceOrder />} />
          </Route>

          {/* Pharmacist */}
          <Route element={<RoleRoute roles={["pharmacist", "admin"]} />}>
            <Route path="/pharmacist/dashboard" element={<PharmacistDashboard />} />
            <Route path="/pharmacist/inventaire" element={<Inventaire />} />
            <Route path="/pharmacist/stock" element={<StockManagement />} />
            <Route path="/pharmacist/orders" element={<OrdersManagement />} />
            <Route path="/pharmacist/medicaments" element={<MedicamentManager />} />
          </Route>

          {/* Parashop Manager */}
          <Route element={<RoleRoute roles={["parashop_manager", "admin"]} />}>
            <Route path="/parashop/dashboard" element={<ParaShopDashboard />} />
            <Route path="/parashop/stock" element={<ParaStockManager />} />
            <Route path="/parashop/orders" element={<ParaOrdersManager />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Route>

      </Routes>
            </NotificationProvider>
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;