import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Phone, MapPin, Edit, CreditCard } from 'lucide-react';
import { Customer, Sale, Payment } from '../../models/types';
import { 
  getCustomerById, 
  getCustomerUnpaidSales, 
  getCustomerPurchaseHistory,
  getCustomerPayments,
  addCustomerPayment
} from '../../services/customerService';
import CustomerPaymentModal from './CustomerPaymentModal';
type TabType = 'unpaid' | 'history' | 'payments';

const CustomerDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [unpaidSales, setUnpaidSales] = useState<Sale[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<Sale[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('unpaid');
  const [loading, setLoading] = useState(true);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const fetchCustomerData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      
      const [customerData, unpaidSalesData, purchaseHistoryData, paymentsData] = await Promise.all([
        getCustomerById(id),
        getCustomerUnpaidSales(id),
        getCustomerPurchaseHistory(id),
        getCustomerPayments(id)
      ]);
      
      setCustomer(customerData);
      setUnpaidSales(unpaidSalesData);
      setPurchaseHistory(purchaseHistoryData);
      setPayments(paymentsData);
    } catch (error) {
      console.error('Error fetching customer data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerData();
  }, [id]);

  const handlePayment = () => {
    setIsPaymentModalOpen(true);
  };

  const handleClosePaymentModal = (paymentAdded: boolean = false) => {
    setIsPaymentModalOpen(false);
    if (paymentAdded) {
      fetchCustomerData();
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-500">Loading customer details...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-500">Customer not found.</p>
        <Link
          to="/customers"
          className="mt-4 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-800 hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Customers
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <Link
          to="/customers"
          className="mr-4 text-blue-600 hover:text-blue-800 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Customer Details</h1>
      </div>

      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{customer.name}</h2>
              <div className="mt-2 space-y-1">
                <div className="flex items-center text-gray-700">
                  <Phone className="h-4 w-4 mr-2 text-gray-500" />
                  {customer.mobile}
                </div>
                <div className="flex items-center text-gray-700">
                  <MapPin className="h-4 w-4 mr-2 text-gray-500" />
                  {customer.village}
                </div>
                <div className="flex items-center text-gray-700">
                  <span className="block">Total Purchases: {customer.totalPurchases || 0}</span>
                </div>
                <div className="flex items-center text-gray-700">
                  <span className="block mt-1">Last Purchase: {customer.lastPurchaseDate ? formatDate(customer.lastPurchaseDate) : 'None'}</span>
                </div>
              </div>
            </div>
            
            <div className="mt-4 md:mt-0 md:text-right">
              <div className="mt-3 flex flex-col">
                <span className="text-sm text-gray-500">Total Amount</span>
                <span className={`text-xl font-bold`}>
                  ₹{purchaseHistory.reduce((a,b) => a + b.totalAmount, 0).toFixed(2) || '0.00'}
                </span>
              </div>
              <div className="mt-3 flex flex-col">
                <span className="text-sm text-gray-500">Outstanding Balance</span>
                <span className={`text-xl font-bold ${customer.totalDue > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  ₹{customer.totalDue?.toFixed(2) || '0.00'}
                </span>
              </div>
            </div>
          </div>
          
          {customer.totalDue > 0 && (
            <div className="mt-6 flex justify-end">
              <button
                onClick={handlePayment}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-800 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Record Payment
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              className={`py-4 px-6 text-sm font-medium border-b-2 ${
                activeTab === 'unpaid'
                  ? 'border-blue-800 text-blue-800'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('unpaid')}
            >
              Unpaid Purchases
              {unpaidSales.length > 0 && (
                <span className="ml-2 bg-red-100 text-red-800 text-xs font-semibold px-2 py-0.5 rounded-full">
                  {unpaidSales.length}
                </span>
              )}
            </button>
            <button
              className={`py-4 px-6 text-sm font-medium border-b-2 ${
                activeTab === 'history'
                  ? 'border-blue-800 text-blue-800'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('history')}
            >
              Purchase History
            </button>
            <button
              className={`py-4 px-6 text-sm font-medium border-b-2 ${
                activeTab === 'payments'
                  ? 'border-blue-800 text-blue-800'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('payments')}
            >
              Payment History
            </button>
          </nav>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'unpaid' && (
            <>
              {unpaidSales.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-gray-500">No unpaid purchases found.</p>
                </div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Products
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {unpaidSales.map((sale) => (
                      <tr key={sale.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {formatDate(sale.date)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {sale.products.map(item => (
                              <div key={item.productId} className="mb-1">
                                {item.productName} x {item.quantity} = ₹{item.total.toFixed(2)}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-red-600">
                            ₹{sale.totalAmount.toFixed(2)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <Link
                            to={`/sales/${sale.id}`}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {activeTab === 'history' && (
            <>
              {purchaseHistory.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-gray-500">No purchase history found.</p>
                </div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Products
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {purchaseHistory.map((sale) => (
                      <tr key={sale.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {formatDate(sale.date)}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {sale.products.map(item => (
                              <div key={item.productId} className="mb-1">
                                {item.productName} x {item.quantity} = ₹{item.total.toFixed(2)}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            ₹{sale.totalAmount.toFixed(2)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            sale.isPaid 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {sale.isPaid ? 'Paid' : 'Unpaid'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {activeTab === 'payments' && (
            <>
              {payments.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-gray-500">No payment history found.</p>
                </div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Payment Mode
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Applied To
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {payments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {formatDate(payment.date)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-green-600">
                            ₹{payment.amount.toFixed(2)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {payment.mode}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {payment.saleId ? 'Specific Sale' : 'All Outstanding'}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>

      {isPaymentModalOpen && customer && (
        <CustomerPaymentModal
          isOpen={isPaymentModalOpen}
          onClose={handleClosePaymentModal}
          customer={customer}
          unpaidSales={unpaidSales}
        />
      )}
    </div>
  );
};

export default CustomerDetailsPage;