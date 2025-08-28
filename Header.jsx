import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  LogOut, 
  User, 
  Settings, 
  MapPin, 
  FileText, 
  BarChart3,
  Home
} from 'lucide-react';

const Header = ({ currentPage, onNavigate }) => {
  const { user, logout, isCitizen, isStaff } = useAuth();

  const getInitials = (name) => {
    if (!name) return 'م';
    const words = name.split(' ');
    return words.length > 1 
      ? words[0][0] + words[1][0] 
      : words[0][0];
  };

  const navigationItems = isCitizen ? [
    { id: 'dashboard', label: 'الرئيسية', icon: Home },
    { id: 'requests', label: 'طلباتي', icon: FileText },
    { id: 'new-request', label: 'طلب جديد', icon: MapPin }
  ] : [
    { id: 'dashboard', label: 'لوحة التحكم', icon: Home },
    { id: 'requests', label: 'إدارة الطلبات', icon: FileText },
    { id: 'map', label: 'الخريطة', icon: MapPin },
    { id: 'analytics', label: 'التقارير', icon: BarChart3 }
  ];

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* الشعار والعنوان */}
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-bold text-primary">
                منصة خدمات المواطنين
              </h1>
              <p className="text-sm text-muted-foreground">
                بلدية الباحة
              </p>
            </div>
          </div>

          {/* التنقل */}
          <nav className="hidden md:flex space-x-8 space-x-reverse">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    currentPage === item.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-gray-600 hover:text-primary hover:bg-gray-100'
                  }`}
                >
                  <Icon className="ml-2 h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* قائمة المستخدم */}
          <div className="flex items-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getInitials(user?.citizen?.full_name || user?.staff?.full_name)}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user?.citizen?.full_name || user?.staff?.full_name}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {isCitizen ? 'مواطن' : 'موظف'}
                      {user?.staff?.department && ` - ${user.staff.department}`}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onNavigate('profile')}>
                  <User className="ml-2 h-4 w-4" />
                  <span>الملف الشخصي</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onNavigate('settings')}>
                  <Settings className="ml-2 h-4 w-4" />
                  <span>الإعدادات</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-red-600">
                  <LogOut className="ml-2 h-4 w-4" />
                  <span>تسجيل الخروج</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* التنقل للشاشات الصغيرة */}
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center w-full px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    currentPage === item.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-gray-600 hover:text-primary hover:bg-gray-100'
                  }`}
                >
                  <Icon className="ml-3 h-5 w-5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

