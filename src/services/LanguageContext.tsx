import React, { createContext, useContext, useState } from 'react';

type Language = 'en' | 'es';

type Translations = {
  [key: string]: string;
};

const dictionaries: Record<Language, Translations> = {
  en: {
    dashboardTitle: 'Dashboard',
    syncToSheets: 'Sync to Sheets',
    syncing: 'Syncing...',
    monthlyBalanceNet: '(=) Total to Split',
    income: 'Income',
    outcome: 'Outcome',
    waterfallSplit: 'Waterfall Split calculation',
    noDataYet: 'No data yet.',
    recentEntries: 'Recent Entries (Local SQLite)',
    noLocalEntries: 'No local entries. Add one in the form.',

    // Form
    newExpenseForm: 'New Expense Form',
    type: 'Type',
    amount: 'Amount',
    category: 'Category',
    date: 'Date',
    description: 'Description',
    paidBy: 'Paid By',
    splitLogic: 'Split Logic',
    saveToSQLite: 'Save to SQLite',

    // Participants
    participantManagement: 'Participant Management',
    addParticipant: 'Add Participant',
    name: 'Name',
    sharePercentage: 'Share (%)',
    isStakeholder: 'Participates in profit-sharing? (Stakeholder)',
    stakeholder: 'Stakeholder',
    loggedPayer: 'Logged Payer Only',
    remove: 'Remove',
    updateShare: 'Update Share',
    add: 'Add',

    // General
    success: 'Success',
    error: 'Error',
    cancel: 'Cancel',
    save: 'Save',
    shared: 'Shared',
    individual: 'Individual',
    selectCategory: 'Select Category',

    // DATA MAPPING PRIMARIES (Spanish as Source of Truth)
    Compartido: 'Shared',
    Individual: 'Individual',
    Ingresos: 'Income',
    Gastos: 'Outcome',
    limpieza: 'Cleaning',
    electricidad: 'Electricity',
    agua: 'Water',
    mantenimiento: 'Maintenance',
    alquiler: 'Rent',

    // Summary
    summary: 'Summary',
    monthlySummary: 'MONTHLY SUMMARY',
    totalRent: 'Total Rent',
    totalShared: '(-) Total Shared Expenses',
    totalIndividual: '(-) Total Individual Expenses',
    netBalance: '(=) Total to Split',
    distribution: 'DISTRIBUTION',
    finalPayment: 'FINAL PAYMENT',
    generateReport: 'Generate Report',
    indiv: 'Personal Deduction',
    transferencia: 'Transfer',
    Transferencia: 'Transfer',
    payer: 'Payer',
    receiver: 'Receiver',
    internalAdj: 'Internal Adj.',

    // Data Management
    delete: 'Delete',
    resetData: 'Reset Data',
    areYouSure: 'Are you sure?',
    resetWarning: 'This action will erase all local data from the app. This action cannot be undone.',
    cancel: 'Cancel',
    deleteAll: 'Delete all',
    dataErased: 'Data successfully erased'
  },
  es: {
    dashboardTitle: 'Panel de Control',
    syncToSheets: 'Pasar a Excel',
    syncing: 'Sincronizando...',
    monthlyBalanceNet: '(=) Total a Repartir',
    income: 'Ingresos',
    outcome: 'Gastos',
    transfer: 'Transferencia',
    waterfallSplit: 'Cálculo de División',
    noDataYet: 'Sin datos aún.',
    recentEntries: 'Entradas Recientes',
    noLocalEntries: 'Sin entradas locales. Añade una en el formulario.',

    // Form
    newExpenseForm: 'Nuevo Formulario de Gasto',
    type: 'Tipo',
    amount: 'Monto',
    category: 'Categoría',
    date: 'Fecha',
    description: 'Descripción',
    paidBy: 'Pagado Por',
    splitLogic: 'Lógica de División',
    saveToSQLite: 'Guardar en SQLite',

    // Participants
    participantManagement: 'Gestión de Participantes',
    addParticipant: 'Añadir Participante',
    name: 'Nombre',
    sharePercentage: 'Porcentaje (%)',
    isStakeholder: '¿Participa en el reparto de beneficios?',
    stakeholder: 'Socio',
    loggedPayer: 'Solo Registro',
    remove: 'Eliminar',
    updateShare: 'Actualizar',
    add: 'Añadir',

    // General
    success: 'Éxito',
    error: 'Error',
    cancel: 'Cancelar',
    save: 'Guardar',
    shared: 'Compartido',
    individual: 'Individual',
    selectCategory: 'Seleccionar Categoría',

    // DATA MAPPING PRIMARIES (Spanish as Source of Truth)
    Compartido: 'Compartido',
    Individual: 'Individual',
    Ingresos: 'Ingresos',
    Gastos: 'Gastos',
    limpieza: 'Limpieza',
    electricidad: 'Electricidad',
    agua: 'Agua',
    mantenimiento: 'Mantenimiento',
    alquiler: 'Alquiler',

    // Summary
    summary: 'Resumen',
    monthlySummary: 'RESUMEN MENSUAL',
    totalRent: 'Total Renta',
    totalShared: '(-) Gastos Compartidos',
    totalIndividual: '(-) Gastos Individuales',
    netBalance: '(=) Total a Repartir',
    distribution: 'DISTRIBUCIÓN',
    finalPayment: 'PAGO FINAL',
    generateReport: 'Generar Reporte',
    indiv: 'Gastos Propios',
    transferencia: 'Transferencia',
    Transferencia: 'Transferencia',
    payer: 'Quien Paga',
    receiver: 'Quien Recibe',
    internalAdj: 'Ajuste Interno',

    // Data Management
    delete: 'Eliminar',
    resetData: 'Reiniciar Datos',
    areYouSure: '¿Estás seguro?',
    resetWarning: 'Esta acción borrará todos los datos locales de la aplicación. Esta acción no se puede deshacer.',
    cancel: 'Cancelar',
    deleteAll: 'Borrar todo',
    dataErased: 'Datos borrados con éxito'
  }
};

interface LanguageContextProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('es');

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'es' : 'en'));
  };

  const t = (key: string) => {
    return dictionaries[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
