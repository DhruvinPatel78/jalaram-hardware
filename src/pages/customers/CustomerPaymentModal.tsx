import React, { useState } from 'react';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { X } from 'lucide-react';
import { Customer, Sale } from '../../models/types';
import { addCustomerPayment } from '../../services/customerService';

interface CustomerPaymentModalProps {
  isOpen: boolean;
  onClose: (paymentAdded?: boolean) => void;
  customer: Customer;
  unpaidSales: Sale[];
}

interface PaymentFormValues {
  amount: number;
  saleId: string;
  paymentMode: 'Cash' | 'UPI';
}

const CustomerPaymentModal: React.FC<CustomerPaymentModalProps> = ({ 
  isOpen, 
  onClose, 
  customer, 
  unpaidSales 
}) => {
  const [loading, setLoading] = useState(false);

  const validationSchema = Yup.object().shape({
  amount: Yup.number()
    .required('Payment amount is required')
    .min(0.01, 'Amount must be greater than 0')
    .test('max-amount', 'Amount exceeds outstanding balance', function(value) {
      const { saleId } = this.parent;
      if (!value) return false;
      if (saleId === 'all') {
        return value <= customer.totalDue;
      } else {
        const selectedSale = this.options.context.unpaidSales.find(sale => sale.id === saleId);
        return value <= (selectedSale?.totalAmount || 0);
      }
    }),
  saleId: Yup.string()
    .required('Please select where to apply the payment'),
  paymentMode: Yup.string()
    .oneOf(['Cash', 'UPI'], 'Invalid payment mode')
    .required('Payment mode is required'),
});

  const handleSubmit = async (values: PaymentFormValues) => {
    try {
      setLoading(true);
      
      const paymentData = {
        amount: values.amount,
        date: new Date().toISOString(),
        mode: values.paymentMode,
        customerId: customer.id,
        ...(values.saleId !== 'all' && { saleId: values.saleId }),
      };
      
      await addCustomerPayment(paymentData);
      onClose(true);
    } catch (error) {
      console.error('Error recording payment:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={() => onClose()}
        ></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">
          &#8203;
        </span>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <div className="flex justify-between items-center px-6 py-4 border-b">
            <h3 className="text-lg font-medium text-gray-900">
              Record Payment from {customer.name}
            </h3>
            <button
              type="button"
              className="text-gray-400 hover:text-gray-500"
              onClick={() => onClose()}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <Formik
            initialValues={{
              amount: customer.totalDue,
              saleId: 'all',
              paymentMode: 'Cash' as const,
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
            validateOnChange={true}
            validateOnBlur={true}
            validationContext={{ totalDue: customer.totalDue, unpaidSales }}
          >
            {({ errors, touched, values }) => (
              <Form>
                <div className="px-6 py-4">
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="saleId" className="block text-sm font-medium text-gray-700">
                        Apply Payment To
                      </label>
                      <Field
                        as="select"
                        id="saleId"
                        name="saleId"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                      >
                        <option value="all">All Outstanding Balance (₹{customer.totalDue.toFixed(2)})</option>
                        {unpaidSales.map((sale) => (
                          <option key={sale.id} value={sale.id}>
                            Sale on {new Date(sale.date).toLocaleDateString()} (₹{sale.totalAmount.toFixed(2)})
                          </option>
                        ))}
                      </Field>
                      {errors.saleId && touched.saleId && (
                        <p className="mt-1 text-sm text-red-600">{errors.saleId}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                        Payment Amount (₹)
                      </label>
                      <Field
                        type="number"
                        id="amount"
                        name="amount"
                        step="0.01"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                      />
                      {errors.amount && touched.amount && (
                        <p className="mt-1 text-sm text-red-600">{errors.amount}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Payment Method
                      </label>
                      <div className="flex space-x-4">
                        {['Cash', 'UPI'].map(mode => (
                          <label key={mode} className="inline-flex items-center">
                            <Field
                              type="radio"
                              name="paymentMode"
                              value={mode}
                              className="form-radio h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2 text-sm text-gray-700">{mode}</span>
                          </label>
                        ))}
                      </div>
                      {errors.paymentMode && touched.paymentMode && (
                        <p className="mt-1 text-sm text-red-600">{errors.paymentMode}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-gray-50 flex justify-end">
                  <button
                    type="button"
                    className="mr-3 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={() => onClose()}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-800 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : 'Record Payment'}
                  </button>
                </div>
              </Form>
            )}
          </Formik>
        </div>
      </div>
    </div>
  );
};

export default CustomerPaymentModal;