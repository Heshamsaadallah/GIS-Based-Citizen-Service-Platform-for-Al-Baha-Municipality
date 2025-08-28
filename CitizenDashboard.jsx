import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  FileText, 
  Plus, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Eye,
  Calendar,
  MapPin
} from 'lucide-react';
import axios from 'axios';

const CitizenDashboard = ({ onNavigate }) => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    underReview: 0,
    inProgress: 0,
    completed: 0
  });

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/requests?per_page=5');
      const requestsData = response.data.requests || [];
      setRequests(requestsData);
      
      // حساب الإحصائيات
      const newStats = {
        total: requestsData.length,
        submitted: requestsData.filter(r => r.status === 'Submitted').length,
        underReview: requestsData.filter(r => r.status === 'Under Review').length,
        inProgress: requestsData.filter(r => r.status === 'In Progress').length,
        completed: requestsData.filter(r => r.status === 'Completed').length
      };
      setStats(newStats);
    } catch (error) {
      console.error('خطأ في جلب الطلبات:', error);
      setError('حدث خطأ أثناء جلب الطلبات');
    } finally {
      setLoading(false);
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
          مرحباً، {user?.citizen?.full_name}
        </h1>
        <p className="text-primary-foreground/90">
          يمكنك من هنا متابعة طلباتك وتقديم طلبات جديدة لخدمات البلدية
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* الإحصائيات السريعة */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                <p className="text-sm font-medium text-muted-foreground">قيد المراجعة</p>
                <p className="text-2xl font-bold">{stats.underReview}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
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
              <AlertCircle className="h-8 w-8 text-blue-500" />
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

      {/* الإجراءات السريعة */}
      <Card>
        <CardHeader>
          <CardTitle>الإجراءات السريعة</CardTitle>
          <CardDescription>
            ابدأ بتقديم طلب جديد أو تصفح طلباتك الحالية
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button 
              onClick={() => onNavigate('new-request')}
              className="flex-1"
            >
              <Plus className="ml-2 h-4 w-4" />
              تقديم طلب جديد
            </Button>
            <Button 
              variant="outline" 
              onClick={() => onNavigate('requests')}
              className="flex-1"
            >
              <FileText className="ml-2 h-4 w-4" />
              عرض جميع الطلبات
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* آخر الطلبات */}
      <Card>
        <CardHeader>
          <CardTitle>آخر الطلبات</CardTitle>
          <CardDescription>
            آخر 5 طلبات قمت بتقديمها
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">لم تقم بتقديم أي طلبات بعد</p>
              <Button 
                onClick={() => onNavigate('new-request')}
                className="mt-4"
              >
                <Plus className="ml-2 h-4 w-4" />
                تقديم طلب جديد
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map((request) => (
                <div 
                  key={request.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-medium">{request.request_type}</h3>
                      {getStatusBadge(request.status)}
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {request.description.length > 100 
                        ? `${request.description.substring(0, 100)}...` 
                        : request.description
                      }
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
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
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => onNavigate('request-details', request.id)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              
              {requests.length >= 5 && (
                <div className="text-center pt-4">
                  <Button 
                    variant="outline" 
                    onClick={() => onNavigate('requests')}
                  >
                    عرض جميع الطلبات
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CitizenDashboard;

