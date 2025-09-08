'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  TrendingUp, 
  Users, 
  Package, 
  DollarSign,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { adminAPI } from './utils/api-client';

interface DashboardStats {
  totalQuotes: number;
  pendingQuotes: number;
  completedQuotes: number;
  totalRevenue: number;
  totalPackages: number;
  totalProducts: number;
  totalServices: number;
  recentQuotes: any[];
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      // Fetch all necessary data
      const [quotes, packages, products, services] = await Promise.all([
        adminAPI.get('/api/admin/quotes'),
        adminAPI.get('/api/admin/packages'),
        adminAPI.get('/api/admin/products'),
        adminAPI.get('/api/admin/services')
      ]);

      // Calculate stats
      const pendingQuotes = quotes.filter((q: any) => !q.measurements_ready).length;
      const completedQuotes = quotes.filter((q: any) => q.selected_package_id).length;
      
      setStats({
        totalQuotes: quotes.length,
        pendingQuotes,
        completedQuotes,
        totalRevenue: 0, // Calculate based on your business logic
        totalPackages: packages.length,
        totalProducts: products.length,
        totalServices: services.length,
        recentQuotes: quotes.slice(0, 5)
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Quotes',
      value: stats?.totalQuotes || 0,
      icon: FileText,
      color: 'bg-blue-500',
      href: '/admin/quotes'
    },
    {
      title: 'Pending Quotes',
      value: stats?.pendingQuotes || 0,
      icon: Clock,
      color: 'bg-yellow-500',
      href: '/admin/quotes'
    },
    {
      title: 'Completed',
      value: stats?.completedQuotes || 0,
      icon: CheckCircle,
      color: 'bg-green-500',
      href: '/admin/quotes'
    },
    {
      title: 'Total Packages',
      value: stats?.totalPackages || 0,
      icon: Package,
      color: 'bg-purple-500',
      href: '/admin/packages'
    }
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Overview</h1>
        <p className="text-gray-600">Welcome back to Honest Roofers Admin</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              onClick={() => router.push(stat.href)}
              className="bg-white rounded-lg shadow-sm p-6 cursor-pointer hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <TrendingUp className="w-5 h-5 text-green-500" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
              <p className="text-gray-600 text-sm">{stat.title}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Quotes */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Quotes</h2>
            <button
              onClick={() => router.push('/admin/quotes')}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              View all →
            </button>
          </div>
          <div className="space-y-3">
            {stats?.recentQuotes.map((quote: any) => (
              <div
                key={quote.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer"
                onClick={() => router.push(`/admin/customer/${quote.token}`)}
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {quote.first_name} {quote.last_name}
                  </p>
                  <p className="text-sm text-gray-600">{quote.city}, {quote.state}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">
                    {new Date(quote.created_at).toLocaleDateString()}
                  </p>
                  {!quote.measurements_ready && (
                    <span className="text-xs text-yellow-600 font-medium">Pending</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button
              onClick={() => router.push('/admin/quotes')}
              className="w-full text-left p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center">
                <FileText className="w-5 h-5 text-blue-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Review Pending Quotes</p>
                  <p className="text-sm text-gray-600">{stats?.pendingQuotes} quotes need measurements</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => router.push('/admin/packages')}
              className="w-full text-left p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <div className="flex items-center">
                <Package className="w-5 h-5 text-purple-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Manage Packages</p>
                  <p className="text-sm text-gray-600">Update pricing and features</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => router.push('/admin/sms')}
              className="w-full text-left p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <div className="flex items-center">
                <Users className="w-5 h-5 text-green-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Customer Messages</p>
                  <p className="text-sm text-gray-600">View and respond to SMS</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}