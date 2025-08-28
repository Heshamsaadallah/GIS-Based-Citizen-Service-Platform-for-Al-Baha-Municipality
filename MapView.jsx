import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  MapPin, 
  Filter, 
  Search, 
  RefreshCw, 
  Calendar,
  User,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import InteractiveMap from './InteractiveMap';
import axios from 'axios';

const MapView = () => {
  const { user, isStaff } = useAuth();
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    search: ''
  });
  const [requestTypes, setRequestTypes] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    underReview: 0,
    inProgress: 0,
    completed: 0
  });

  useEffect(() => {
    fetchRequests();
    fetchRequestTypes();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [requests, filters]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/requests?per_page=100');
      const requestsData = response.data.requests || [];
      
      // فلترة الطلبات التي لها مواقع فقط
      const requestsWithLocation = requestsData.filter(request => request.location);
      
      setRequests(requestsWithLocation);
      calculateStats(requestsWithLocation);
    } catch (error) {
      console.error('خطأ في جلب الطلبات:', error);
      setError('حدث خطأ أثناء جلب الطلبات');
    } finally {
      setLoading(false);
    }
  };

  const fetchRequestTypes = async () => {
    try {
      const response = await axios.get('/api/request-types');
      setRequestTypes(response.data.request_types || []);
    } catch (error) {
      console.error('خطأ في جلب أنواع الطلبات:', error);
    }
  };

  const calculateStats = (requestsData) => {
    const newStats = {
      total: requestsData.length,
      submitted: requestsData.filter(r => r.status === 'Submitted').length,
      underReview: requestsData.filter(r => r.status === 'Under Review').length,
      inProgress: requestsData.filter(r => r.status === 'In Progress').length,
      completed: requestsData.filter(r => r.status === 'Completed').length
    };
    setStats(newStats);
  };

  const applyFilters = () => {
    let filtered = [...requests];

    // فلترة حسب الحالة
    if (filters.status !== 'all') {
      filtered = filtered.filter(request => request.status === filters.status);
    }

    // فلترة حسب النوع
    if (filters.type !== 'all') {
      filtered = filtered.filter(request => request.request_type === filters.type);
    }

    // فلترة حسب البحث
    if (filters.search.trim()) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(request => 
        request.description.toLowerCase().includes(searchTerm) ||
        request.request_type.toLowerCase().includes(searchTerm) ||
        (request.citizen?.full_name && request.citizen.full_name.toLowerCase().includes(searchTerm))
      );
    }

    setFilteredRequests(filtered);
  };

  const handleFilterChange = (field, value) => {
    setFilters({
      ...filters,
      [field]: value
    });
  };

  const clearFilters = () => {
    setFilters({
      status: 'all',
      type: 'all',
      search: ''
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Submitted':
        return <Clock className="h-4 w-4" />;
      case 'Under Review':
        return <AlertCircle className="h-4 w-4" />;
      case 'In Progress':
        return <RefreshCw className="h-4 w-4" />;
      case 'Completed':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">جاري تحميل الخريطة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* العنوان */}
      <div>
        <h1 className="text-3xl font-bold">الخريطة التفاعلية</h1>
        <p className="text-muted-foreground">
          عرض جميع طلبات الخدمة على الخريطة
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* الإحصائيات السريعة */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">الإجمالي</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <MapPin className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">مقدمة</p>
                <p className="text-2xl font-bold">{stats.submitted}</p>
              </div>
              <Clock className="h-8 w-8 text-gray-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">قيد المراجعة</p>
                <p className="text-2xl font-bold">{stats.underReview}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">قيد التنفيذ</p>
                <p className="text-2xl font-bold">{stats.inProgress}</p>
              </div>
              <RefreshCw className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">مكتملة</p>
                <p className="text-2xl font-bold">{stats.completed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* أدوات التصفية */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            تصفية الطلبات
          </CardTitle>
          <CardDescription>
            استخدم الفلاتر أدناه لتصفية الطلبات المعروضة على الخريطة
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* البحث */}
            <div className="space-y-2">
              <label className="text-sm font-medium">البحث</label>
              <div className="relative">
                <Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="ابحث في الطلبات..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="pr-10"
                />
              </div>
            </div>

            {/* الحالة */}
            <div className="space-y-2">
              <label className="text-sm font-medium">الحالة</label>
              <Select 
                value={filters.status} 
                onValueChange={(value) => handleFilterChange('status', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="Submitted">تم التقديم</SelectItem>
                  <SelectItem value="Under Review">قيد المراجعة</SelectItem>
                  <SelectItem value="In Progress">قيد التنفيذ</SelectItem>
                  <SelectItem value="Completed">مكتمل</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* النوع */}
            <div className="space-y-2">
              <label className="text-sm font-medium">نوع الطلب</label>
              <Select 
                value={filters.type} 
                onValueChange={(value) => handleFilterChange('type', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأنواع</SelectItem>
                  {requestTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* أزرار التحكم */}
            <div className="space-y-2">
              <label className="text-sm font-medium">الإجراءات</label>
              <div className="flex gap-2">
                <Button variant="outline" onClick={clearFilters} className="flex-1">
                  مسح الفلاتر
                </Button>
                <Button variant="outline" onClick={fetchRequests}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* عداد النتائج */}
          <div className="mt-4 text-sm text-muted-foreground">
            عرض {filteredRequests.length} من أصل {requests.length} طلب
          </div>
        </CardContent>
      </Card>

      {/* الخريطة */}
      <Card>
        <CardHeader>
          <CardTitle>خريطة الطلبات</CardTitle>
          <CardDescription>
            انقر على أي علامة على الخريطة لعرض تفاصيل الطلب
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InteractiveMap
            requests={filteredRequests}
            height="600px"
            showControls={true}
          />
        </CardContent>
      </Card>

      {/* دليل الألوان */}
      <Card>
        <CardHeader>
          <CardTitle>دليل الألوان</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-gray-500"></div>
              <span className="text-sm">تم التقديم</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
              <span className="text-sm">قيد المراجعة</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-blue-500"></div>
              <span className="text-sm">قيد التنفيذ</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-green-500"></div>
              <span className="text-sm">مكتمل</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MapView;

