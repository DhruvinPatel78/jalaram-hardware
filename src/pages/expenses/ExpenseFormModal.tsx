import React, { useState } from 'react';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { X, Calendar, Clock } from 'lucide-react';
import { Expense } from '../../models/types';
import { createExpense, updateExpense } from '../../services/expenseService';
import { useAuth } from '../../contexts/AuthContext';
import { format } from 'date-fns';

interface ExpenseFormModalProps {
  isOpen: boolean;
  onClose: (expenseAdded?: boolean) => void;
  expense: Expense | null;
}

interface ExpenseFormValues {
  title: string;
  description: string;
  amount: number;
  date: string;
  hour: string;
  minute: string;
  ampm: string;
}

const validationSchema = Yup.object().shape({
  title: Yup.string()
    .required('Title is required')
    .min(2, 'Title must be at least 2 characters'),
  description: Yup.string(),
  amount: Yup.number()
    .required('Amount is required')
    .min(0.01, 'Amount must be greater than 0')
    .test('is-decimal', 'Amount can\'t have more than 2 decimal places', 
      (value) => !value || Number.isInteger(value * 100)),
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

const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({ isOpen, onClose, expense }) => {
  const [loading, setLoading] = useState(false);
  const { currentUser } = useAuth();

  const convertToTime = (hour: string, minute: string, ampm: string) => {
    let hour24 = parseInt(hour);
    if (ampm === 'PM' && hour24 !== 12) {
      hour24 += 12;
    } else if (ampm === 'AM' && hour24 === 12) {
      hour24 = 0;
    }
    return `${hour24.toString().padStart(2, '0')}:${minute.padStart(2, '0')}`;
  };

  const extractTimeComponents = (dateString: string) => {
    const date = new Date(dateString);
    const hour24 = date.getHours();
    const minute = date.getMinutes();
    
    const hour12 = hour24 % 12 || 12;
    const ampm = hour24 >= 12 ? 'PM' : 'AM';
    
    return {
      hour: hour12.toString(),
      minute: minute.toString().padStart(2, '0'),
      ampm: ampm
    };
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

  const handleSubmit = async (values: ExpenseFormValues) => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      const now = new Date().toISOString();
      
      // Combine date and time
      let expenseDateTime: Date;
      if (isToday(values.date)) {
        // For today's expenses, use current time
        expenseDateTime = new Date();
      } else {
        // For past dates, use selected time
        const time24h = convertToTime(values.hour, values.minute, values.ampm);
        expenseDateTime = new Date(`${values.date}T${time24h}:00`);
      }
      
      if (expense) {
        // Update existing expense
        await updateExpense(expense.id, {
          title: values.title,
          description: values.description,
          amount: values.amount,
          date: expenseDateTime.toISOString(),
          updatedDate: now,
          updatedBy: currentUser.uid,
        });
      } else {
        // Create new expense
        await createExpense({
          title: values.title,
          description: values.description,
          amount: values.amount,
          date: expenseDateTime.toISOString(),
          createdDate: now,
          updatedDate: now,
          createdBy: currentUser.uid,
          updatedBy: currentUser.uid,
        });
      }
      
      onClose(true);
    } catch (error) {
      console.error('Error saving expense:', error);
      alert('Failed to save expense. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentTime = getCurrentTime();
  
  // Extract date and time from expense.date if editing
  let expenseDateString = format(new Date(), 'yyyy-MM-dd');
  let timeComponents = currentTime;
  
  if (expense) {
    const expenseDate = new Date(expense.date);
    expenseDateString = format(expenseDate, 'yyyy-MM-dd');
    timeComponents = extractTimeComponents(expense.date);
  }

  const initialValues: ExpenseFormValues = {
    title: expense?.title || '',
    description: expense?.description || '',
    amount: expense?.amount || 0,
    date: expenseDateString,
    hour: timeComponents.hour,
    minute: timeComponents.minute,
    ampm: timeComponents.ampm,
  };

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
              {expense ? 'Edit Expense' : 'Add New Expense'}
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
            {({ values, errors, touched }) => (
              <Form>
                <div className="px-6 py-4">
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="date" className="block text-sm font-medium text-gray-700">
                        Expense Date *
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

                    {(!isToday(values.date) || expense) && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Expense Time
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

                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                        Title *
                      </label>
                      <Field
                        type="text"
                        id="title"
                        name="title"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                        placeholder="Enter expense title"
                      />
                      {errors.title && touched.title && (
                        <p className="mt-1 text-xs text-red-600">{errors.title}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                        Description
                      </label>
                      <Field
                        as="textarea"
                        id="description"
                        name="description"
                        rows={3}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                        placeholder="Enter expense description (optional)"
                      />
                      {errors.description && touched.description && (
                        <p className="mt-1 text-xs text-red-600">{errors.description}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                        Amount (₹) *
                      </label>
                      <Field
                        type="number"
                        id="amount"
                        name="amount"
                        step="0.01"
                        min="0"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                        placeholder="0.00"
                      />
                      {errors.amount && touched.amount && (
                        <p className="mt-1 text-xs text-red-600">{errors.amount}</p>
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
                    {loading ? 'Saving...' : 'Save Expense'}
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

export default ExpenseFormModal;