import { db } from '../firebase/config';
import { collection, doc, addDoc, updateDoc, deleteDoc, getDoc, getDocs, query, orderBy, where } from 'firebase/firestore';
import { Expense } from '../models/types';

// Create a new expense
export const createExpense = async (expenseData: Omit<Expense, 'id'>) => {
  try {
    const expenseRef = await addDoc(collection(db, 'expenses'), expenseData);
    return { id: expenseRef.id, ...expenseData };
  } catch (error) {
    console.error('Error creating expense:', error);
    throw error;
  }
};

// Get all expenses
export const getExpenses = async (): Promise<Expense[]> => {
  try {
    const expensesQuery = query(collection(db, 'expenses'), orderBy('date', 'desc'));
    const querySnapshot = await getDocs(expensesQuery);
    
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Expense));
  } catch (error) {
    console.error('Error getting expenses:', error);
    throw error;
  }
};

// Get an expense by ID
export const getExpenseById = async (id: string): Promise<Expense | null> => {
  try {
    const expenseDoc = await getDoc(doc(db, 'expenses', id));
    
    if (expenseDoc.exists()) {
      return { id: expenseDoc.id, ...expenseDoc.data() } as Expense;
    } else {
      return null;
    }
  } catch (error) {
    console.error('Error getting expense:', error);
    throw error;
  }
};

// Update an expense
export const updateExpense = async (id: string, expenseData: Partial<Expense>) => {
  try {
    const expenseRef = doc(db, 'expenses', id);
    await updateDoc(expenseRef, {
      ...expenseData,
      updatedDate: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error updating expense:', error);
    throw error;
  }
};

// Delete an expense
export const deleteExpense = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'expenses', id));
    return true;
  } catch (error) {
    console.error('Error deleting expense:', error);
    throw error;
  }
};

// Get expenses by date range
export const getExpensesByDateRange = async (startDate: string, endDate: string): Promise<Expense[]> => {
  try {
    const expensesQuery = query(
      collection(db, 'expenses'),
      where('date', '>=', startDate),
      where('date', '<=', endDate),
      orderBy('date', 'desc')
    );

    const querySnapshot = await getDocs(expensesQuery);

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Expense));
  } catch (error) {
    console.error('Error getting expenses by date range:', error);
    throw error;
  }
};