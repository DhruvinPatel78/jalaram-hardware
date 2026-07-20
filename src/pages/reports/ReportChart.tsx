import React from 'react';
import { format, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Sale, Payment, TimeFrame } from '../../models/types';

interface ReportChartProps {
  sales: Sale[];
  payments: Payment[];
  startDate: Date;
  endDate: Date;
  timeFrame: TimeFrame;
}

const ReportChart: React.FC<ReportChartProps> = ({ sales, payments, startDate, endDate, timeFrame }) => {
  const prepareChartData = () => {
    let intervals: Date[] = [];
    let dateFormat = 'MMM d';

    switch (timeFrame) {
      case 'daily':
        intervals = eachDayOfInterval({ start: startDate, end: endDate });
        dateFormat = 'MMM d';
        break;
      case 'weekly':
        intervals = eachWeekOfInterval({ start: startDate, end: endDate });
        dateFormat = "'Week of' MMM d";
        break;
      case 'monthly':
      case 'quarterly':
      case 'annual':
        intervals = eachMonthOfInterval({ start: startDate, end: endDate });
        dateFormat = 'MMM yyyy';
        break;
    }

    const isInInterval = (itemDate: Date, intervalDate: Date) => {
      if (timeFrame === 'daily') {
        return format(itemDate, 'yyyy-MM-dd') === format(intervalDate, 'yyyy-MM-dd');
      }
      if (timeFrame === 'weekly') {
        const nextWeek = new Date(intervalDate);
        nextWeek.setDate(intervalDate.getDate() + 7);
        return itemDate >= intervalDate && itemDate < nextWeek;
      }
      const nextMonth = new Date(intervalDate);
      nextMonth.setMonth(intervalDate.getMonth() + 1);
      return itemDate >= intervalDate && itemDate < nextMonth;
    };

    return intervals.map(date => {
      const intervalSales = sales.filter(sale => isInInterval(new Date(sale.date), date));
      const intervalPayments = payments.filter(payment => isInInterval(new Date(payment.date), date));

      const cashTotal = intervalSales
        .filter(sale => sale.paymentMode === 'Cash')
        .reduce((sum, sale) => sum + sale.totalAmount, 0);

      const debitTotal = intervalSales
        .filter(sale => sale.paymentMode === 'Debit')
        .reduce((sum, sale) => sum + sale.totalAmount, 0);

      const upiTotal = intervalSales
        .filter(sale => sale.paymentMode === 'UPI')
        .reduce((sum, sale) => sum + sale.totalAmount, 0);

      const recoveryTotal = intervalPayments.reduce((sum, payment) => sum + payment.amount, 0);

      return {
        date: format(date, dateFormat),
        Cash: cashTotal,
        Debit: debitTotal,
        UPI: upiTotal,
        Recovery: recoveryTotal,
        total: cashTotal + debitTotal + upiTotal + recoveryTotal,
      };
    });
  };

  const chartData = prepareChartData();

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm">
      <h3 className="text-md font-medium text-gray-900 mb-4">Sales & Payment Recovery</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" />
            <YAxis tickFormatter={(value) => `₹${value}`} />
            <Tooltip
              formatter={(value, name) => [`₹${Number(value).toFixed(2)}`, name]}
              contentStyle={{ borderRadius: '6px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
            />
            <Legend />
            <Bar dataKey="Cash" name="Cash Sales" fill="#3B82F6" stackId="a" />
            <Bar dataKey="UPI" name="UPI Sales" fill="#10B981" stackId="a" />
            <Bar dataKey="Debit" name="Debit Sales" fill="#F59E0B" stackId="a" />
            <Bar dataKey="Recovery" name="Payment Recovery" fill="#8B5CF6" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ReportChart;
