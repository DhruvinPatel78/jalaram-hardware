import React, { useState, useEffect } from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend 
} from 'recharts';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';

interface ChartData {
  name: string;
  sales: number;
  date: Date;
}

const SalesChart: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchSalesData = async () => {
      try {
        setLoading(true);
        const endDate = endOfDay(new Date());
        let startDate;
        
        switch (timeframe) {
          case 'daily':
            startDate = startOfDay(subDays(endDate, 7));
            break;
          case 'weekly':
            startDate = startOfDay(subDays(endDate, 30));
            break;
          case 'monthly':
            startDate = startOfDay(subDays(endDate, 90));
            break;
          default:
            startDate = startOfDay(subDays(endDate, 7));
        }

        const salesQuery = query(
          collection(db, 'sales'),
          where('date', '>=', startDate.toISOString()),
          where('date', '<=', endDate.toISOString())
        );

        const querySnapshot = await getDocs(salesQuery);
        const sales = querySnapshot.docs.map(doc => ({
          ...doc.data(),
          date: new Date(doc.data().date)
        }));

        // Group sales by date
        const salesByDate = sales.reduce((acc: Record<string, number>, sale) => {
          const dateKey = format(sale.date, 'yyyy-MM-dd');
          acc[dateKey] = (acc[dateKey] || 0) + sale.totalAmount;
          return acc;
        }, {});

        // Create data points for each day
        const chartData: ChartData[] = [];
        let currentDate = startDate;

        while (currentDate <= endDate) {
          const dateKey = format(currentDate, 'yyyy-MM-dd');
          chartData.push({
            name: format(currentDate, 'MMM d'),
            sales: salesByDate[dateKey] || 0,
            date: new Date(currentDate)
          });
          currentDate = new Date(currentDate.setDate(currentDate.getDate() + 1));
        }

        setData(chartData);
      } catch (error) {
        console.error('Error fetching sales data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSalesData();
  }, [timeframe]);
  
  if (loading) {
    return (
      <div className="h-60 flex items-center justify-center">
        <div className="animate-pulse w-full h-full bg-gray-100 rounded"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-end mb-4 space-x-2">
        <button
          onClick={() => setTimeframe('daily')}
          className={`px-3 py-1 text-xs font-medium rounded-md ${
            timeframe === 'daily'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Daily
        </button>
        <button
          onClick={() => setTimeframe('weekly')}
          className={`px-3 py-1 text-xs font-medium rounded-md ${
            timeframe === 'weekly'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Weekly
        </button>
        <button
          onClick={() => setTimeframe('monthly')}
          className={`px-3 py-1 text-xs font-medium rounded-md ${
            timeframe === 'monthly'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Monthly
        </button>
      </div>
      
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{
              top: 10,
              right: 0,
              left: 0,
              bottom: 0,
            }}
          >
            <defs>
              <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1E40AF" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#1E40AF" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis 
              dataKey="name" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12 }}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => `₹${value.toLocaleString('en-IN')}`}
            />
            <Tooltip 
              formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Sales']}
              contentStyle={{ borderRadius: '6px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
            />
            <Legend />
            <Area 
              type="monotone" 
              dataKey="sales" 
              stroke="#1E40AF" 
              fillOpacity={1} 
              fill="url(#colorSales)" 
              name="Sales"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SalesChart;