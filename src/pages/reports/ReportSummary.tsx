import React from 'react';
import { Sale, Payment } from '../../models/types';

interface ReportSummaryProps {
  sales: Sale[];
  payments: Payment[];
}

const ReportSummary: React.FC<ReportSummaryProps> = ({ sales, payments }) => {
  const totalSales = sales.length;
  const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  const averageSaleValue = totalSales > 0 ? totalRevenue / totalSales : 0;

  const paymentMethods = {
    Cash: { count: 0, total: 0 },
    Debit: { count: 0, total: 0 },
    UPI: { count: 0, total: 0 },
  };

  sales.forEach(sale => {
    const method = sale.paymentMode as keyof typeof paymentMethods;
    paymentMethods[method].count += 1;
    paymentMethods[method].total += sale.totalAmount;
  });

  const unpaidSales = sales.filter(sale => !sale.isPaid);
  const totalUnpaid = unpaidSales.reduce((sum, sale) => sum + sale.totalAmount, 0);

  const totalRecovery = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const recoveryByMode = {
    Cash: { count: 0, total: 0 },
    Debit: { count: 0, total: 0 },
    UPI: { count: 0, total: 0 },
  };

  payments.forEach(payment => {
    const method = payment.mode as keyof typeof recoveryByMode;
    if (recoveryByMode[method]) {
      recoveryByMode[method].count += 1;
      recoveryByMode[method].total += payment.amount;
    }
  });

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm">
      <h3 className="text-md font-medium text-gray-900 mb-4">Summary</h3>

      <div className="space-y-4">
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Sales</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 p-3 rounded-md">
              <div className="text-xs text-gray-500">Total Sales</div>
              <div className="text-xl font-bold text-blue-800">{totalSales}</div>
            </div>
            <div className="bg-gray-50 p-3 rounded-md">
              <div className="text-xs text-gray-500">Total Revenue</div>
              <div className="text-xl font-bold text-blue-800">₹{totalRevenue.toFixed(2)}</div>
            </div>
            <div className="bg-gray-50 p-3 rounded-md">
              <div className="text-xs text-gray-500">Average Sale</div>
              <div className="text-xl font-bold text-blue-800">₹{averageSaleValue.toFixed(2)}</div>
            </div>
            <div className="bg-gray-50 p-3 rounded-md">
              <div className="text-xs text-gray-500">Unpaid Amount</div>
              <div className="text-xl font-bold text-red-600">₹{totalUnpaid.toFixed(2)}</div>
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Payment Recovery</h4>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div className="bg-green-50 p-3 rounded-md">
              <div className="text-xs text-gray-500">Payments Received</div>
              <div className="text-xl font-bold text-green-700">{payments.length}</div>
            </div>
            <div className="bg-green-50 p-3 rounded-md">
              <div className="text-xs text-gray-500">Total Recovered</div>
              <div className="text-xl font-bold text-green-700">₹{totalRecovery.toFixed(2)}</div>
            </div>
          </div>
          <div className="space-y-2">
            {Object.entries(recoveryByMode).map(([method, data]) => (
              data.count > 0 && (
                <div key={method} className="flex justify-between items-center bg-gray-50 p-3 rounded-md">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{method}</div>
                    <div className="text-xs text-gray-500">{data.count} payments</div>
                  </div>
                  <div className="text-sm font-medium text-green-700">₹{data.total.toFixed(2)}</div>
                </div>
              )
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">Sales by Payment Method</h4>
          <div className="space-y-2">
            {Object.entries(paymentMethods).map(([method, data]) => (
              <div key={method} className="flex justify-between items-center bg-gray-50 p-3 rounded-md">
                <div>
                  <div className="text-sm font-medium text-gray-900">{method}</div>
                  <div className="text-xs text-gray-500">{data.count} sales</div>
                </div>
                <div className="text-sm font-medium text-gray-900">₹{data.total.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportSummary;
