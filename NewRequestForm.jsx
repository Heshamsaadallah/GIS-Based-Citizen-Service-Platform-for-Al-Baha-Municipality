import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Send, MapPin, Upload, X, CheckCircle } from 'lucide-react';
import InteractiveMap from '../map/InteractiveMap';
import axios from 'axios';

const NewRequestForm = ({ onBack, onSuccess }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    request_type: '',
    description: '',
    location: null,
    priority: 'Medium'
  });
  const [requestTypes, setRequestTypes] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSelectingLocation, setIsSelectingLocation] = useState(false);

  useEffect(() => {
    fetchRequestTypes();
  }, []);

  const fetchRequestTypes = async () => {
    try {
      const response = await axios.get('/api/request-types');
      setRequestTypes(response.data.request_types || []);
    } catch (error) {
      console.error('خطأ في جلب أنواع الطلبات:', error);
      setError('حدث خطأ أثناء جلب أنواع الطلبات');
    }
  };

  const handleChange = (field, value) => {
    setFormData({
      ...formData,
      [field]: value
    });
    setError('');
  };

  const handleLocationSelect = (location) => {
    setFormData({
      ...formData,
      location: location
    });
    setIsSelectingLocation(false);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(file => {
      const isValidType = file.type.startsWith('image/');
      const isValidSize = file.size <= 5 * 1024 * 1024; // 5MB
      return isValidType && isValidSize;
    });

    if (validFiles.length !== files.length) {
      setError('يرجى اختيار صور فقط بحجم أقل من 5 ميجابايت');
      return;
    }

    setSelectedFiles([...selectedFiles, ...validFiles]);
  };

  const removeFile = (index) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    if (!formData.request_type) {
      return 'يرجى اختيار نوع الطلب';
    }
    if (!formData.description.trim()) {
      return 'يرجى إدخال وصف الطلب';
    }
    if (formData.description.trim().length < 10) {
      return 'يجب أن يكون وصف الطلب 10 أحرف على الأقل';
    }
    if (!formData.location) {
      return 'يرجى تحديد موقع الطلب على الخريطة';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      setLoading(false);
      return;
    }

    try {
      // إعداد FormData لرفع الملفات
      const submitData = new FormData();
      submitData.append('request_type', formData.request_type);
      submitData.append('description', formData.description);
      submitData.append('location', JSON.stringify(formData.location));
      submitData.append('priority', formData.priority);

      // إضافة الملفات
      selectedFiles.forEach((file, index) => {
        submitData.append(`attachments`, file);
      });

      const response = await axios.post('/api/requests', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccess(true);
      setTimeout(() => {
        if (onSuccess) {
          onSuccess(response.data.request);
        }
      }, 2000);

    } catch (error) {
      console.error('خطأ في تقديم الطلب:', error);
      setError(error.response?.data?.error || 'حدث خطأ أثناء تقديم الطلب');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardContent className="p-8 text-center">
          <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-green-600 mb-2">
            تم تقديم الطلب بنجاح!
          </h2>
          <p className="text-muted-foreground mb-6">
            سيتم مراجعة طلبك من قبل الفريق المختص وستصلك إشعارات بالتحديثات
          </p>
          <Button onClick={onBack}>
            العودة إلى لوحة التحكم
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">تقديم طلب خدمة جديد</CardTitle>
          <CardDescription>
            املأ النموذج أدناه لتقديم طلب خدمة إلى بلدية الباحة
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6 form-container">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* نوع الطلب */}
            <div className="space-y-2">
              <Label htmlFor="request_type">نوع الطلب *</Label>
              <Select 
                value={formData.request_type} 
                onValueChange={(value) => handleChange('request_type', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر نوع الطلب" />
                </SelectTrigger>
                <SelectContent>
                  {requestTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* الأولوية */}
            <div className="space-y-2">
              <Label htmlFor="priority">الأولوية</Label>
              <Select 
                value={formData.priority} 
                onValueChange={(value) => handleChange('priority', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Low">منخفضة</SelectItem>
                  <SelectItem value="Medium">متوسطة</SelectItem>
                  <SelectItem value="High">عالية</SelectItem>
                  <SelectItem value="Urgent">عاجلة</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* وصف الطلب */}
            <div className="space-y-2">
              <Label htmlFor="description">وصف الطلب *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="اكتب وصفاً مفصلاً للمشكلة أو الطلب..."
                rows={4}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                {formData.description.length}/500 حرف
              </p>
            </div>

            {/* تحديد الموقع */}
            <div className="space-y-2">
              <Label>موقع الطلب *</Label>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant={isSelectingLocation ? "default" : "outline"}
                    onClick={() => setIsSelectingLocation(!isSelectingLocation)}
                  >
                    <MapPin className="ml-2 h-4 w-4" />
                    {isSelectingLocation ? 'إلغاء التحديد' : 'تحديد الموقع على الخريطة'}
                  </Button>
                  {formData.location && (
                    <span className="text-sm text-green-600">
                      ✓ تم تحديد الموقع
                    </span>
                  )}
                </div>
                
                <InteractiveMap
                  selectedLocation={formData.location}
                  onLocationSelect={handleLocationSelect}
                  isSelecting={isSelectingLocation}
                  height="300px"
                />
                
                {formData.location && (
                  <div className="text-sm text-muted-foreground">
                    الإحداثيات: {formData.location.lat.toFixed(6)}, {formData.location.lng.toFixed(6)}
                  </div>
                )}
              </div>
            </div>

            {/* رفع الملفات */}
            <div className="space-y-2">
              <Label htmlFor="attachments">المرفقات (اختياري)</Label>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Input
                    id="attachments"
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('attachments').click()}
                  >
                    <Upload className="ml-2 h-4 w-4" />
                    اختيار صور
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    (حد أقصى 5 ميجابايت لكل صورة)
                  </span>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="relative">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`مرفق ${index + 1}`}
                          className="w-full h-24 object-cover rounded border"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                          onClick={() => removeFile(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                        <p className="text-xs text-center mt-1 truncate">
                          {file.name}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* أزرار التحكم */}
            <div className="flex gap-4 pt-4">
              <Button 
                type="submit" 
                disabled={loading}
                className="flex-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                    جاري التقديم...
                  </>
                ) : (
                  <>
                    <Send className="ml-2 h-4 w-4" />
                    تقديم الطلب
                  </>
                )}
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                onClick={onBack}
                disabled={loading}
              >
                إلغاء
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default NewRequestForm;

