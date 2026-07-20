import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, Users, BarChart3, Receipt, IndianRupee } from 'lucide-react';
import { collection, query, getDocs, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { startOfDay, endOfDay, subDays } from 'date-fns';
import DashboardCard from '../components/dashboard/DashboardCard';
import RecentSalesWidget from '../components/dashboard/RecentSalesWidget';
import SalesChart from '../components/dashboard/SalesChart';

const DashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    totalSales: 0,
    productsCount: 0,
    customersCount: 0,
    outstandingAmount: 0,
    totalExpenses: 0,
    salesTrend: 0,
    newProducts: 0,
    newCustomers: 0,
    pendingPayments: 0
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const today = new Date();
        const yesterday = subDays(today, 1);
        const lastWeek = subDays(today, 7);
        const lastMonth = subDays(today, 30);

        // Fetch total sales for today
        const todaySalesQuery = query(
          collection(db, 'sales'),
          where('date', '>=', startOfDay(today).toISOString()),
          where('date', '<=', endOfDay(today).toISOString())
        );
        const todaySalesSnapshot = await getDocs(todaySalesQuery);
        const todayTotalSales = todaySalesSnapshot.docs.reduce(
          (sum, doc) => sum + doc.data().totalAmount,
          0
        );

        // Fetch total sales for yesterday
        const yesterdaySalesQuery = query(
          collection(db, 'sales'),
          where('date', '>=', startOfDay(yesterday).toISOString()),
          where('date', '<=', endOfDay(yesterday).toISOString())
        );
        const yesterdaySalesSnapshot = await getDocs(yesterdaySalesQuery);
        const yesterdayTotalSales = yesterdaySalesSnapshot.docs.reduce(
          (sum, doc) => sum + doc.data().totalAmount,
          0
        );

        // Calculate sales trend
        const salesTrend = yesterdayTotalSales > 0
          ? ((todayTotalSales - yesterdayTotalSales) / yesterdayTotalSales) * 100
          : 0;

        // Fetch products count
        const productsSnapshot = await getDocs(collection(db, 'products'));
        const productsCount = productsSnapshot.size;

        // Fetch new products in last week
        const newProductsQuery = query(
          collection(db, 'products'),
          where('createdDate', '>=', lastWeek.toISOString())
        );
        const newProductsSnapshot = await getDocs(newProductsQuery);
        const newProducts = newProductsSnapshot.size;

        // Fetch customers count
        const customersSnapshot = await getDocs(collection(db, 'customers'));
        const customersCount = customersSnapshot.size;

        // Fetch new customers in last month
        const newCustomersQuery = query(
          collection(db, 'customers'),
          where('createdDate', '>=', lastMonth.toISOString())
        );
        const newCustomersSnapshot = await getDocs(newCustomersQuery);
        const newCustomers = newCustomersSnapshot.size;

        // Fetch outstanding amount from customers collection
        const customersQuery = query(collection(db, 'customers'));
        const customersQuerySnapshot = await getDocs(customersQuery);
        const outstandingAmount = customersQuerySnapshot.docs.reduce(
          (sum, doc) => sum + (doc.data().totalDue || 0),
          0
        );

        // Fetch pending payments count
        const unpaidSalesQuery = query(
          collection(db, 'sales'),
          where('isPaid', '==', false)
        );
        const unpaidSalesSnapshot = await getDocs(unpaidSalesQuery);
        const pendingPayments = unpaidSalesSnapshot.size;

        // Fetch total expenses for today
        const todayExpensesQuery = query(
          collection(db, 'expenses'),
          where('date', '>=', startOfDay(today).toISOString()),
          where('date', '<=', endOfDay(today).toISOString())
        );
        const todayExpensesSnapshot = await getDocs(todayExpensesQuery);
        const totalExpenses = todayExpensesSnapshot.docs.reduce(
          (sum, doc) => sum + doc.data().amount,
          0
        );

        setDashboardData({
          totalSales: todayTotalSales,
          productsCount,
          customersCount,
          outstandingAmount,
          totalExpenses,
          salesTrend,
          newProducts,
          newCustomers,
          pendingPayments
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">
            Overview of your business performance
          </p>
        </div>
        <div className="mt-4 gap-2 flex justify-between md:mt-0 w-full max-w-full md:max-w-[350px]">
          <Link
            to="/sales"
            className="inline-flex flex-1 items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-800 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            New Sale
          </Link>
          <Link
            to="/expenses"
            className="inline-flex flex-1 items-center justify-center px-4 py-2 border rounded-md shadow-sm text-sm font-medium text-blue-800 border-blue-800 bg-transparent hover:border-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <IndianRupee className="h-4 w-4 mr-2" />
            New Expense
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <DashboardCard
          title="Today's Sales"
          value={dashboardData.totalSales}
          description={`${Math.abs(dashboardData.salesTrend).toFixed(1)}% ${dashboardData.salesTrend >= 0 ? 'up' : 'down'} from yesterday`}
          trend={dashboardData.salesTrend >= 0 ? 'up' : 'down'}
          icon={ShoppingCart}
          to="/sales"
          color="blue"
          isLoading={loading}
        />
        <DashboardCard
          title="Products"
          value={dashboardData.productsCount}
          description={`${dashboardData.newProducts} added this week`}
          trend={dashboardData.newProducts > 0 ? 'up' : 'neutral'}
          icon={Package}
          to="/products"
          color="amber"
          isLoading={loading}
          isAmount={false}
        />
        <DashboardCard
          title="Customers"
          value={dashboardData.customersCount}
          description={`${dashboardData.newCustomers} new this month`}
          trend={dashboardData.newCustomers > 0 ? 'up' : 'neutral'}
          icon={Users}
          to="/customers"
          color="emerald"
          isLoading={loading}
          isAmount={false}
        />
        <DashboardCard
          title="Outstanding"
          value={dashboardData.outstandingAmount}
          description={`${dashboardData.pendingPayments} pending payments`}
          trend="down"
          icon={BarChart3}
          to="/reports"
          color="rose"
          isLoading={loading}
        />
        <DashboardCard
          title="Today's Expenses"
          value={dashboardData.totalExpenses}
          description="Total expenses today"
          trend="neutral"
          icon={Receipt}
          to="/expenses"
          color="rose"
          isLoading={loading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-lg shadow">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-semibold text-lg text-gray-900">Sales Overview</h2>
          </div>
          <div className="p-4">
            <SalesChart />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-semibold text-lg text-gray-900">Recent Sales</h2>
          </div>
          <RecentSalesWidget />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;