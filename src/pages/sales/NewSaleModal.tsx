import React, { useState, useEffect } from 'react';
import { Formik, Form, Field, FieldArray } from 'formik';
import * as Yup from 'yup';
import { X, Plus, Trash2, UserPlus, Calendar, Clock } from 'lucide-react';
import { Product, Customer } from '../../models/types';
import { getProducts } from '../../services/productService';
import { getCustomers, createCustomer } from '../../services/customerService';
import { createSale } from '../../services/saleService';
import { useAuth } from '../../contexts/AuthContext';
import { format } from 'date-fns';
import CustomerSearchSelect from '../../components/common/CustomerSearchSelect';

interface NewSaleModalProps {
  isOpen: boolean;
  onClose: (saleAdded?: boolean) => void;
}

interface SaleFormValues {
  items: {
    productId: string;
    quantity: number;
    price: number;
  }[];
  paymentMode: 'Cash' | 'Debit' | 'UPI';
  customerId?: string;
  date: string;
  hour: string;
  minute: string;
  ampm: string;
}

interface CustomerFormValues {
  name: string;
  mobile: string;
  village: string;
}

const saleValidationSchema = Yup.object().shape({
  items: Yup.array().of(
    Yup.object().shape({
      productId: Yup.string().required('Product is required'),
      quantity: Yup.number()
        .required('Quantity is required')
        .min(0.01, 'Minimum quantity is 0.01')
        .test('is-decimal', 'Quantity can\'t have more than 2 decimal places', 
          (value) => !value || Number.isInteger(value * 100)),
      price: Yup.number()
        .required('Price is required')
        .min(0, 'Price must be positive')
        .test('is-decimal', 'Amount can\'t have more than 2 decimal places',
          (value) => !value || Number.isInteger(value * 100)),
    })
  ),
  paymentMode: Yup.string().oneOf(['Cash', 'Debit', 'UPI']).required('Payment mode is required'),
  customerId: Yup.string().when('paymentMode', {
    is: 'Debit',
    then: (schema) => schema.required('Customer is required for Debit payment'),
  }),
  date: Yup.string().required('Date is required'),
  hour: Yup.string().when('date', {
    is: (date: string) => date && date !== format(new Date(), 'yyyy-MM-dd'),
    then: (schema) => schema.required('Hour is required for past dates'),
  }),
  minute: Yup.string().when('date', {
    is: (date: string) => date && date !== format(new Date(), 'yyyy-MM-dd'),
    then: (schema) => schema.required('Minute is required for past dates'),
  }),
  ampm: Yup.string().when('date', {
    is: (date: string) => date && date !== format(new Date(), 'yyyy-MM-dd'),
    then: (schema) => schema.required('AM/PM is required for past dates'),
  }),
});

const customerValidationSchema = Yup.object().shape({
  name: Yup.string().required('Customer name is required'),
  mobile: Yup.string()
    .matches(/^[0-9]{10}$/, 'Enter a valid 10-digit mobile number')
    .required('Mobile number is required'),
  village: Yup.string().required('Village is required'),
});

const AutoSelectCustomer: React.FC<{
  customerId: string | null;
  onSelect: (id: string) => void;
  onClear: () => void;
}> = ({ customerId, onSelect, onClear }) => {
  useEffect(() => {
    if (customerId) {
      onSelect(customerId);
      onClear();
    }
  }, [customerId, onSelect, onClear]);

  return null;
};

const NewSaleModal: React.FC<NewSaleModalProps> = ({ isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Record<string, Product>>({});
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [newCustomerId, setNewCustomerId] = useState<string | null>(null);
  const { currentUser } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsData, customersData] = await Promise.all([
          getProducts(),
          getCustomers(),
        ]);
        
        setProducts(productsData);
        setCustomers(customersData);
        
        const productMap: Record<string, Product> = {};
        productsData.forEach(product => {
          productMap[product.id] = product;
        });
        
        setSelectedProducts(productMap);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    
    fetchData();
  }, []);

  const calculateTotal = (items: SaleFormValues['items']) => {
    return items.reduce((total, item) => {
      if (item.productId && item.quantity && item.price >= 0) {
        return total + (item.price * item.quantity);
      }
      return total;
    }, 0);
  };

  const convertToTime = (hour: string, minute: string, ampm: string) => {
    let hour24 = parseInt(hour);
    if (ampm === 'PM' && hour24 !== 12) {
      hour24 += 12;
    } else if (ampm === 'AM' && hour24 === 12) {
      hour24 = 0;
    }
    return `${hour24.toString().padStart(2, '0')}:${minute.padStart(2, '0')}`;
  };

  const getCurrentTime = () => {
    const now = new Date();
    const hour12 = now.getHours() % 12 || 12;
    const minute = now.getMinutes();
    const ampm = now.getHours() >= 12 ? 'PM' : 'AM';
    
    return {
      hour: hour12.toString(),
      minute: minute.toString().padStart(2, '0'),
      ampm: ampm
    };
  };

  const isToday = (dateString: string) => {
    return dateString === format(new Date(), 'yyyy-MM-dd');
  };

  const handleSubmit = async (values: SaleFormValues) => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      
      const saleItems = values.items
        .filter(item => item.productId && item.quantity > 0)
        .map(item => {
          const product = selectedProducts[item.productId];
          const price = item.price;
          return {
            productId: item.productId,
            productName: product.title,
            quantity: item.quantity,
            price,
            total: price * item.quantity,
          };
        });
      
      if (saleItems.length === 0) {
        alert('Please add at least one product to the sale.');
        setLoading(false);
        return;
      }
      
      const totalAmount = calculateTotal(values.items);
      
      // Combine date and time
      let saleDateTime: Date;
      if (isToday(values.date)) {
        // For today's sales, use current time
        saleDateTime = new Date();
      } else {
        // For past dates, use selected time
        const time24h = convertToTime(values.hour, values.minute, values.ampm);
        saleDateTime = new Date(`${values.date}T${time24h}:00`);
      }
      
      const saleData = {
        products: saleItems,
        totalAmount,
        paymentMode: values.paymentMode,
        customerId: values.paymentMode === 'Debit' ? values.customerId : null,
        date: saleDateTime.toISOString(),
        isPaid: values.paymentMode !== 'Debit',
      };
      
      await createSale(saleData);
      onClose(true);
    } catch (error) {
      console.error('Error creating sale:', error);
      alert('Failed to create sale. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCustomer = async (values: CustomerFormValues, { resetForm }: any) => {
    try {
      setLoading(true);
      const newCustomer = await createCustomer({
        ...values,
        totalPurchases: 0,
        totalDue: 0,
        lastPurchaseDate: '',
      });
      setCustomers(prev => [...prev, newCustomer]);
      setNewCustomerId(newCustomer.id);
      setShowCustomerForm(false);
      resetForm();
    } catch (error) {
      console.error('Error creating customer:', error);
      alert('Failed to create customer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentTime = getCurrentTime();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
        ></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">
          &#8203;
        </span>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-xl sm:w-full">
          <div className="flex justify-between items-center px-6 py-4 border-b">
            <h3 className="text-lg font-medium text-gray-900">New Sale</h3>
            <button
              type="button"
              className="text-gray-400 hover:text-gray-500"
              onClick={() => onClose()}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {showCustomerForm ? (
            <Formik
              initialValues={{
                name: '',
                mobile: '',
                village: '',
              }}
              validationSchema={customerValidationSchema}
              onSubmit={handleSubmitCustomer}
            >
              {({ errors, touched }) => (
                <Form className="px-6 py-4">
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

                  <div className="mt-6 flex justify-end space-x-3">
                    <button
                      type="button"
                      className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                      onClick={() => setShowCustomerForm(false)}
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
          ) : (
            <Formik
              initialValues={{
                items: [{ productId: '', quantity: 0, price: 0 }],
                paymentMode: 'Cash' as const,
                customerId: '',
                date: format(new Date(), 'yyyy-MM-dd'),
                hour: currentTime.hour,
                minute: currentTime.minute,
                ampm: currentTime.ampm,
              }}
              validationSchema={saleValidationSchema}
              onSubmit={handleSubmit}
            >
              {({ values, errors, touched, setFieldValue, setFieldTouched }) => (
                <Form>
                  <AutoSelectCustomer
                    customerId={newCustomerId}
                    onSelect={(customerId) => setFieldValue('customerId', customerId)}
                    onClear={() => setNewCustomerId(null)}
                  />
                  <div className="px-6 py-4 max-h-96 overflow-y-auto">
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="date" className="block text-sm font-medium text-gray-700">
                          Sale Date
                        </label>
                        <div className="relative mt-1">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Calendar className="h-4 w-4 text-gray-400" />
                          </div>
                          <Field
                            type="date"
                            id="date"
                            name="date"
                            max={format(new Date(), 'yyyy-MM-dd')}
                            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          />
                        </div>
                        {errors.date && touched.date && (
                          <p className="mt-1 text-xs text-red-600">{errors.date}</p>
                        )}
                      </div>

                      {!isToday(values.date) && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Sale Time
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label htmlFor="hour" className="block text-xs text-gray-500 mb-1">
                                Hour
                              </label>
                              <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                  <Clock className="h-4 w-4 text-gray-400" />
                                </div>
                                <Field
                                  as="select"
                                  id="hour"
                                  name="hour"
                                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                >
                                  {Array.from({ length: 12 }, (_, i) => {
                                    const hour = i + 1;
                                    return (
                                      <option key={hour} value={hour.toString()}>
                                        {hour.toString().padStart(2, '0')}
                                      </option>
                                    );
                                  })}
                                </Field>
                              </div>
                              {errors.hour && touched.hour && (
                                <p className="mt-1 text-xs text-red-600">{errors.hour}</p>
                              )}
                            </div>

                            <div>
                              <label htmlFor="minute" className="block text-xs text-gray-500 mb-1">
                                Minute
                              </label>
                              <Field
                                as="select"
                                id="minute"
                                name="minute"
                                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                              >
                                {Array.from({ length: 60 }, (_, i) => {
                                  const minute = i.toString().padStart(2, '0');
                                  return (
                                    <option key={minute} value={minute}>
                                      {minute}
                                    </option>
                                  );
                                })}
                              </Field>
                              {errors.minute && touched.minute && (
                                <p className="mt-1 text-xs text-red-600">{errors.minute}</p>
                              )}
                            </div>

                            <div>
                              <label htmlFor="ampm" className="block text-xs text-gray-500 mb-1">
                                AM/PM
                              </label>
                              <Field
                                as="select"
                                id="ampm"
                                name="ampm"
                                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                              >
                                <option value="AM">AM</option>
                                <option value="PM">PM</option>
                              </Field>
                              {errors.ampm && touched.ampm && (
                                <p className="mt-1 text-xs text-red-600">{errors.ampm}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="border rounded-md p-4">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">Products</h4>
                        
                        <FieldArray name="items">
                          {({ push, remove }) => (
                            <div>
                              {values.items.map((_, index) => (
                                <div key={index} className="flex items-start gap-2 mb-3">
                                  <div className="flex-1 min-w-0">
                                    {index === 0 && (
                                      <label className="block text-xs text-gray-500 mb-1">
                                        Product
                                      </label>
                                    )}
                                    <Field
                                      as="select"
                                      name={`items.${index}.productId`}
                                      className="block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                                        const productId = e.target.value;
                                        setFieldValue(`items.${index}.productId`, productId);
                                        const product = selectedProducts[productId];
                                        setFieldValue(`items.${index}.price`, product?.price ?? 0);
                                      }}
                                    >
                                      <option value="">Select a product</option>
                                      {products.map(product => (
                                        <option key={product.id} value={product.id}>
                                          {product.title}
                                        </option>
                                      ))}
                                    </Field>
                                    {errors.items?.[index]?.productId && touched.items?.[index]?.productId && (
                                      <p className="mt-1 text-xs text-red-600">{errors.items[index]?.productId}</p>
                                    )}
                                  </div>

                                  <div className="w-20 shrink-0">
                                    {index === 0 && (
                                      <label className="block text-xs text-gray-500 mb-1">
                                        Qty
                                      </label>
                                    )}
                                    <Field
                                      type="number"
                                      name={`items.${index}.quantity`}
                                      min="0.01"
                                      step="0.01"
                                      placeholder="Qty"
                                      className="block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                                    />
                                    {errors.items?.[index]?.quantity && touched.items?.[index]?.quantity && (
                                      <p className="mt-1 text-xs text-red-600">{errors.items[index]?.quantity}</p>
                                    )}
                                  </div>

                                  <div className="w-24 shrink-0">
                                    {index === 0 && (
                                      <label className="block text-xs text-gray-500 mb-1">
                                        Price
                                      </label>
                                    )}
                                    <Field
                                      type="number"
                                      name={`items.${index}.price`}
                                      min="0"
                                      step="0.01"
                                      placeholder="Price"
                                      className="block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                                    />
                                    {errors.items?.[index]?.price && touched.items?.[index]?.price && (
                                      <p className="mt-1 text-xs text-red-600">{errors.items[index]?.price}</p>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => remove(index)}
                                    className={`shrink-0 h-[38px] flex items-center text-red-500 hover:text-red-700 disabled:opacity-50 ${index === 0 ? 'mt-5' : ''}`}
                                    disabled={values.items.length === 1}
                                  >
                                    <Trash2 className="h-5 w-5" />
                                  </button>
                                </div>
                              ))}
                              
                              <button
                                type="button"
                                onClick={() => push({ productId: '', quantity: 0, price: 0 })}
                                className="inline-flex items-center px-3 py-1 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Add Product
                              </button>
                            </div>
                          )}
                        </FieldArray>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Payment Method
                        </label>
                        <div className="flex space-x-4">
                          {['Cash', 'Debit', 'UPI'].map(mode => (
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
                      </div>

                      {values.paymentMode === 'Debit' && (
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <label htmlFor="customerId" className="block text-sm font-medium text-gray-700">
                              Customer
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowCustomerForm(true)}
                              className="inline-flex items-center px-2 py-1 text-sm font-medium text-blue-700 hover:text-blue-500"
                            >
                              <UserPlus className="h-4 w-4 mr-1" />
                              Add New
                            </button>
                          </div>
                          <CustomerSearchSelect
                            customers={customers}
                            value={values.customerId || ''}
                            onChange={(customerId) => setFieldValue('customerId', customerId)}
                            onBlur={() => setFieldTouched('customerId', true)}
                            error={
                              errors.customerId && touched.customerId
                                ? errors.customerId
                                : undefined
                            }
                          />
                        </div>
                      )}

                      <div className="border-t pt-4 mt-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-700">Total Amount:</span>
                          <span className="text-lg font-bold text-blue-800">
                            ₹{calculateTotal(values.items).toFixed(2)}
                          </span>
                        </div>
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
                      {loading ? 'Processing...' : 'Complete Sale'}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewSaleModal;