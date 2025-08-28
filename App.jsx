import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import Header from './components/layout/Header';
import CitizenDashboard from './components/citizen/CitizenDashboard';
import NewRequestForm from './components/citizen/NewRequestForm';
import StaffDashboard from './components/staff/StaffDashboard';
import MapView from './components/map/MapView';
import AnalyticsDashboard from './components/analytics/AnalyticsDashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import axios from 'axios';
import './App.css';

// إعداد axios للتعامل مع الواجهة الخلفية
axios.defaults.baseURL = 'http://localhost:5000';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* شعار البلدية */}
        <div className="text-center mb-8">
          <div className="bg-primary text-primary-foreground rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl font-bold">ب</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            منصة خدمات المواطنين
          </h1>
          <p className="text-gray-600">
            بلدية الباحة - المملكة العربية السعودية
          </p>
        </div>

        {isLogin ? (
          <LoginForm onSwitchToRegister={() => setIsLogin(false)} />
        ) : (
          <RegisterForm onSwitchToLogin={() => setIsLogin(true)} />
        )}

        {/* معلومات تجريبية */}
        <Card className="mt-6">
          <CardContent className="p-4">
            <h3 className="font-semibold mb-2">حسابات تجريبية:</h3>
            <div className="text-sm space-y-1">
              <p><strong>مواطن:</strong> ahmed_citizen / password123</p>
              <p><strong>موظف:</strong> mohammed_staff / staff123</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const MainApp = () => {
  const { user, loading, isCitizen, isStaff } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedRequestId, setSelectedRequestId] = useState(null);

  const handleNavigate = (page, requestId = null) => {
    setCurrentPage(page);
    setSelectedRequestId(requestId);
  };

  const handleRequestSuccess = (request) => {
    // العودة إلى لوحة التحكم بعد نجاح تقديم الطلب
    setCurrentPage('dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">جاري تحميل التطبيق...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        if (isCitizen) {
          return <CitizenDashboard onNavigate={handleNavigate} />;
        } else if (isStaff) {
          return <StaffDashboard onNavigate={handleNavigate} />;
        } else {
          return (
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold mb-4">مرحباً بك</h2>
              <p className="text-muted-foreground">يرجى تسجيل الدخول للوصول إلى لوحة التحكم</p>
            </div>
          );
        }
      
      case 'requests':
        return (
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">إدارة الطلبات</h2>
            <p className="text-muted-foreground">قريباً...</p>
          </div>
        );
      
      case 'new-request':
        return (
          <NewRequestForm 
            onBack={() => handleNavigate('dashboard')}
            onSuccess={handleRequestSuccess}
          />
        );
      
      case 'map':
        return <MapView />;
      
      case 'analytics':
        return <AnalyticsDashboard />;
      
      case 'profile':
        return (
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">الملف الشخصي</h2>
            <p className="text-muted-foreground">قريباً...</p>
          </div>
        );
      
      case 'settings':
        return (
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">الإعدادات</h2>
            <p className="text-muted-foreground">قريباً...</p>
          </div>
        );
      
      default:
        return <CitizenDashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header currentPage={currentPage} onNavigate={handleNavigate} />
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {renderCurrentPage()}
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}

export default App;
