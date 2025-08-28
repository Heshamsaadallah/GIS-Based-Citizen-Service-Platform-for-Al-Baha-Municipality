import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { 
  TrendingUp, 
  BarChart3, 
  PieChart as PieChartIcon,
  Calendar,
  Download,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle,
  FileText,
  Users
} from 'lucide-react';
import axios from 'axios';

const AnalyticsDashboard = () => {
  const { user, isStaff } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState('30'); // آخر 30 يوم

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/analytics?days=${timeRange}`);
      setAnalytics(response.data);
    } catch (error) {
      console.error('خطأ في جلب التحليلات:', error);
      setError('حدث خطأ أثناء جلب بيانات التحليلات');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async () => {
    try {
      const response = await axios.get(`/api/analytics/export?days=${timeRange}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `تقرير_التحليلات_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('خطأ في تصدير التقرير:', error);
      setError('حدث خطأ أثناء تصدير التقرير');
    }
  };

  // ألوان للرسوم البيانية
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  // تنسيق البيانات للرسوم البيانية
  const formatChartData = (data) => {
    if (!data) return [];
    return Object.entries(data).map(([key, value]) => ({
      name: key,
      value: value,
      count: value
    }));
  };

  const formatTimeSeriesData = (data) => {
    if (!data) return [];
    return data.map(item => ({
      ...item,
      date: new Date(item.date).toLocaleDateString('ar-SA', {
        month: 'short',
        day: 'numeric'
      })
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">جاري تحميل التحليلات...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">لا توجد بيانات تحليلية متاحة</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* العنوان وأدوات التحكم */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">التقارير والتحليلات</h1>
          <p className="text-muted-foreground">
            تحليل شامل لأداء منصة خدمات المواطنين
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40">
              <Calendar className="h-4 w-4 ml-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">آخر 7 أيام</SelectItem>
              <SelectItem value="30">آخر 30 يوم</SelectItem>
              <SelectItem value="90">آخر 3 أشهر</SelectItem>
              <SelectItem value="365">آخر سنة</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={fetchAnalytics}>
            <RefreshCw className="h-4 w-4 ml-2" />
            تحديث
          </Button>
          
          {isStaff && (
            <Button onClick={exportReport}>
              <Download className="h-4 w-4 ml-2" />
              تصدير التقرير
            </Button>
          )}
        </div>
      </div>

      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">إجمالي الطلبات</p>
                <p className="text-3xl font-bold">{analytics.summary?.total_requests || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  في آخر {timeRange} يوم
                </p>
              </div>
              <FileText className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">متوسط وقت الاستجابة</p>
                <p className="text-3xl font-bold">
                  {analytics.summary?.avg_response_time || 0}
                  <span className="text-lg font-normal"> يوم</span>
                </p>
                <p className="text-xs text-green-600 mt-1">
                  {analytics.summary?.response_time_trend > 0 ? '↗' : '↘'} 
                  {Math.abs(analytics.summary?.response_time_trend || 0)}%
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">معدل الإنجاز</p>
                <p className="text-3xl font-bold">
                  {analytics.summary?.completion_rate || 0}%
                </p>
                <p className="text-xs text-green-600 mt-1">
                  {analytics.summary?.completion_trend > 0 ? '↗' : '↘'} 
                  {Math.abs(analytics.summary?.completion_trend || 0)}%
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">المستخدمون النشطون</p>
                <p className="text-3xl font-bold">{analytics.summary?.active_users || 0}</p>
                <p className="text-xs text-blue-600 mt-1">
                  {analytics.summary?.user_growth > 0 ? '↗' : '↘'} 
                  {Math.abs(analytics.summary?.user_growth || 0)}%
                </p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* الرسوم البيانية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* توزيع الطلبات حسب النوع */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="h-5 w-5" />
              توزيع الطلبات حسب النوع
            </CardTitle>
            <CardDescription>
              نسبة كل نوع من أنواع الطلبات
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={formatChartData(analytics.requests_by_type)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {formatChartData(analytics.requests_by_type).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* توزيع الطلبات حسب الحالة */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              توزيع الطلبات حسب الحالة
            </CardTitle>
            <CardDescription>
              عدد الطلبات في كل حالة
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={formatChartData(analytics.requests_by_status)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* اتجاه الطلبات عبر الزمن */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              اتجاه الطلبات عبر الزمن
            </CardTitle>
            <CardDescription>
              عدد الطلبات المقدمة يومياً
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={formatTimeSeriesData(analytics.requests_over_time)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#8884d8" 
                  fill="#8884d8" 
                  fillOpacity={0.6}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* أداء الموظفين */}
        {isStaff && analytics.staff_performance && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                أداء الموظفين
              </CardTitle>
              <CardDescription>
                عدد الطلبات المعالجة لكل موظف
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.staff_performance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="staff_name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="completed_requests" fill="#10b981" name="طلبات مكتملة" />
                  <Bar dataKey="pending_requests" fill="#f59e0b" name="طلبات معلقة" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* تقارير مفصلة */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* أكثر أنواع الطلبات */}
        <Card>
          <CardHeader>
            <CardTitle>أكثر أنواع الطلبات</CardTitle>
            <CardDescription>
              الأنواع الأكثر طلباً من المواطنين
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(analytics.requests_by_type || {})
                .sort(([,a], [,b]) => b - a)
                .slice(0, 5)
                .map(([type, count], index) => (
                  <div key={type} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }}></div>
                      <span className="font-medium">{type}</span>
                    </div>
                    <span className="text-muted-foreground">{count} طلب</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* إحصائيات الاستجابة */}
        <Card>
          <CardHeader>
            <CardTitle>إحصائيات الاستجابة</CardTitle>
            <CardDescription>
              أوقات الاستجابة والمعالجة
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">أسرع استجابة</span>
                <span className="text-sm text-green-600">
                  {analytics.response_stats?.fastest || 0} يوم
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">أبطأ استجابة</span>
                <span className="text-sm text-red-600">
                  {analytics.response_stats?.slowest || 0} يوم
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">المتوسط</span>
                <span className="text-sm text-blue-600">
                  {analytics.response_stats?.average || 0} يوم
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">الطلبات المتأخرة</span>
                <span className="text-sm text-orange-600">
                  {analytics.response_stats?.overdue || 0} طلب
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;

