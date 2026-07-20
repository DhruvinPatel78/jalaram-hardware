import React, { useState } from 'react';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { X } from 'lucide-react';
import { Customer } from '../../models/types';
import { createCustomer, updateCustomer } from '../../services/customerService';

interface CustomerFormModalProps {
  isOpen: boolean;
  onClose: (customerAdded?: boolean) => void;
  customer: Customer | null;
}

interface CustomerFormValues {
  name: string;
  mobile: string;
  village: string;
}

const validationSchema = Yup.object().shape({
  name: Yup.string().required('Customer name is required'),
  mobile: Yup.string()
    .matches(/^[0-9]{10}$/, 'Enter a valid 10-digit mobile number')
    .required('Mobile number is required'),
  village: Yup.string().required('Village is required'),
});

const CustomerFormModal: React.FC<CustomerFormModalProps> = ({ isOpen, onClose, customer }) => {
  const [loading, setLoading] = useState(false);

  const initialValues: CustomerFormValues = {
    name: customer?.name || '',
    mobile: customer?.mobile || '',
    village: customer?.village || '',
  };

  const handleSubmit = async (values: CustomerFormValues) => {
    try {
      setLoading(true);
      
      if (customer) {
        await updateCustomer(customer.id, values);
      } else {
        await createCustomer({
          ...values,
          totalPurchases: 0,
          totalDue: 0,
          lastPurchaseDate: '',
        });
      }
      
      onClose(true);
    } catch (error) {
      console.error('Error saving customer:', error);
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
              {customer ? 'Edit Customer' : 'Add New Customer'}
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
            initialValues={initialValues}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {({ errors, touched }) => (
              <Form>
                <div className="px-6 py-4">
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                        Customer Name
                      </label>
                      <Field
                        type="text"
                        id="name"
                        name="name"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                      />
                      {errors.name && touched.name && (
                        <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="mobile" className="block text-sm font-medium text-gray-700">
                        Mobile Number
                      </label>
                      <Field
                        type="tel"
                        id="mobile"
                        name="mobile"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                      />
                      {errors.mobile && touched.mobile && (
                        <p className="mt-1 text-xs text-red-600">{errors.mobile}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="village" className="block text-sm font-medium text-gray-700">
                        Village
                      </label>
                      <Field
                        type="text"
                        id="village"
                        name="village"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                      />
                      {errors.village && touched.village && (
                        <p className="mt-1 text-xs text-red-600">{errors.village}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-gray-50 flex justify-end">
                  <button
                    type="button"
                    className="mr-3 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                    onClick={() => onClose()}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-800 hover:bg-blue-700 disabled:opacity-70"
                  >
                    {loading ? 'Saving...' : 'Save Customer'}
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

export default CustomerFormModal;