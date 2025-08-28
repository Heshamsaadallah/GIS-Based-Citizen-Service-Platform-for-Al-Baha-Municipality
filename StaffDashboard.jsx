import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Eye,
  Calendar,
  MapPin,
  User,
  Search,
  Filter,
  RefreshCw,
  UserCheck,
  Edit
} from 'lucide-react';
import axios from 'axios';

const StaffDashboard = ({ onNavigate }) => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    assigned: 'all',
    search: ''
  });
  const [requestTypes, setRequestTypes] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    underReview: 0,
    inProgress: 0,
    completed: 0,
    myAssigned: 0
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
      const response = await axios.get('/api/requests?per_page=50');
      const requestsData = response.data.requests || [];
      setRequests(requestsData);
      calculateStats(requestsData);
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
      completed: requestsData.filter(r => r.status === 'Completed').length,
      myAssigned: requestsData.filter(r => r.assigned_staff_id === user?.staff?.id).length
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

    // فلترة حسب التعيين
    if (filters.assigned === 'mine') {
      filtered = filtered.filter(request => request.assigned_staff_id === user?.staff?.id);
    } else if (filters.assigned === 'unassigned') {
      filtered = filtered.filter(request => !request.assigned_staff_id);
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
      assigned: 'all',
      search: ''
    });
  };

  const assignToMe = async (requestId) => {
    try {
      await axios.put(`/api/requests/${requestId}/assign`, {
        staff_id: user.staff.id
      });
      fetchRequests(); // إعادة تحميل البيانات
    } catch (error) {
      console.error('خطأ في تعيين الطلب:', error);
      setError('حدث خطأ أثناء تعيين الطلب');
    }
  };

  const updateStatus = async (requestId, newStatus) => {
    try {
      await axios.put(`/api/requests/${requestId}/status`, {
        status: newStatus,
        comment: `تم تحديث الحالة إلى ${getStatusLabel(newStatus)}`
      });
      fetchRequests(); // إعادة تحميل البيانات
    } catch (error) {
      console.error('خطأ في تحديث الحالة:', error);
      setError('حدث خطأ أثناء تحديث الحالة');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'Submitted': { label: 'تم التقديم', variant: 'secondary', icon: FileText },
      'Under Review': { label: 'قيد المراجعة', variant: 'default', icon: Clock },
      'In Progress': { label: 'قيد التنفيذ', variant: 'default', icon: AlertCircle },
      'Completed': { label: 'مكتمل', variant: 'default', icon: CheckCircle }
    };

    const config = statusConfig[status] || statusConfig['Submitted'];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getStatusLabel = (status) => {
    const labels = {
      'Submitted': 'تم التقديم',
      'Under Review': 'قيد المراجعة',
      'In Progress': 'قيد التنفيذ',
      'Completed': 'مكتمل'
    };
    return labels[status] || status;
  };

  const getPriorityBadge = (priority) => {
    const priorityConfig = {
      'Low': { label: 'منخفضة', variant: 'outline' },
      'Medium': { label: 'متوسطة', variant: 'secondary' },
      'High': { label: 'عالية', variant: 'default' },
      'Urgent': { label: 'عاجلة', variant: 'destructive' }
    };

    const config = priorityConfig[priority] || priorityConfig['Medium'];
    return (
      <Badge variant={config.variant} className="text-xs">
        {config.label}
      </Badge>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* الترحيب */}
      <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground rounded-lg p-6">
        <h1 className="text-2xl font-bold mb-2">
          مرحباً، {user?.staff?.full_name}
        </h1>
        <p className="text-primary-foreground/90">
          لوحة تحكم الموظفين - إدارة طلبات الخدمة
        </p>
        {user?.staff?.department && (
          <p className="text-primary-foreground/80 text-sm">
            القسم: {user.staff.department}
          </p>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* الإحصائيات السريعة */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">إجمالي الطلبات</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <FileText className="h-8 w-8 text-primary" />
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

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">مُعيَّنة لي</p>
                <p className="text-2xl font-bold">{stats.myAssigned}</p>
              </div>
              <UserCheck className="h-8 w-8 text-purple-500" />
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
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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

            {/* التعيين */}
            <div className="space-y-2">
              <label className="text-sm font-medium">التعيين</label>
              <Select 
                value={filters.assigned} 
                onValueChange={(value) => handleFilterChange('assigned', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الطلبات</SelectItem>
                  <SelectItem value="mine">مُعيَّنة لي</SelectItem>
                  <SelectItem value="unassigned">غير مُعيَّنة</SelectItem>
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

      {/* قائمة الطلبات */}
      <Card>
        <CardHeader>
          <CardTitle>قائمة الطلبات</CardTitle>
          <CardDescription>
            إدارة ومتابعة طلبات الخدمة
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredRequests.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">لا توجد طلبات تطابق المعايير المحددة</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request) => (
                <div 
                  key={request.id}
                  className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-medium">{request.request_type}</h3>
                        {getStatusBadge(request.status)}
                        {getPriorityBadge(request.priority)}
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-3">
                        {request.description.length > 150 
                          ? `${request.description.substring(0, 150)}...` 
                          : request.description
                        }
                      </p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {request.citizen?.full_name || 'غير محدد'}
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(request.submitted_at)}
                        </div>
                        {request.location && (
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            موقع محدد
                          </div>
                        )}
                      </div>
                      
                      {request.assigned_staff && (
                        <div className="mt-2 text-xs text-blue-600">
                          مُعيَّن إلى: {request.assigned_staff.full_name}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex flex-col gap-2 ml-4">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => onNavigate('request-details', request.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      
                      {!request.assigned_staff_id && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => assignToMe(request.id)}
                        >
                          <UserCheck className="h-4 w-4" />
                        </Button>
                      )}
                      
                      {request.assigned_staff_id === user?.staff?.id && request.status !== 'Completed' && (
                        <Select 
                          value={request.status}
                          onValueChange={(value) => updateStatus(request.id, value)}
                        >
                          <SelectTrigger className="w-32">
                            <Edit className="h-3 w-3 ml-1" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Under Review">قيد المراجعة</SelectItem>
                            <SelectItem value="In Progress">قيد التنفيذ</SelectItem>
                            <SelectItem value="Completed">مكتمل</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StaffDashboard;

