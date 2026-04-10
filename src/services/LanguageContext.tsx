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
    monthlyBalanceNet: 'Total to Split',
    income: 'Income',
    outcome: 'Outcome',
    waterfallSplit: 'Waterfall Split calculation',
    noDataYet: 'No data yet.',
    recentEntries: 'Recent Entries',
    noLocalEntries: 'No local entries. Add one in the form.',

    // Form
    newExpenseForm: 'New Expense Form',
    type: 'Type',
    amount: 'Amount',
    category: 'Category',
    date: 'Date',
    description: 'Description',
    optional: 'Optional',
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
    totalShared: 'Total Shared Expenses',
    totalIndividual: 'Total Individual Expenses',
    netBalance: 'Total to Split',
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
    dataErased: 'Data successfully erased',
    syncWarning: 'This action will update the spreadsheet with the new data.',
    fillRequiredFields: 'Please fill all required fields.',
    noParticipants: 'No participants available. Add them in People tab.',
    amountInvalid: 'Amount must be a valid number.',
    selectIndividualInfo: 'Please select an individual to assign this expense.',
    selectPayerReceiver: 'Please select both Payer and Receiver.',
    payerReceiverSame: 'Payer and Receiver cannot be the same person.',
    failedSaveLocal: 'Failed to save transaction locally',
  },
  es: {
    dashboardTitle: 'Panel de Control',
    syncToSheets: 'Pasar a Excel',
    syncing: 'Sincronizando...',
    monthlyBalanceNet: 'Total a Repartir',
    income: 'Ingresos',
    outcome: 'Gastos',
    transfer: 'Transferencia',
    waterfallSplit: 'Cálculo de División',
    noDataYet: 'Sin datos aún.',
    recentEntries: 'Movimientos Recientes',
    noLocalEntries: 'Sin movimientos. Añade uno Agregar.',

    // Form
    newExpenseForm: 'Nuevo Movimiento',
    type: 'Tipo',
    amount: 'Monto',
    category: 'Categoría',
    date: 'Fecha',
    description: 'Descripción',
    optional: 'Opcional',
    paidBy: 'Pagado Por',
    splitLogic: 'Quien Paga',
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
    totalShared: 'Gastos Compartidos',
    totalIndividual: 'Gastos Individuales',
    netBalance: 'Total a Repartir',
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
    resetData: 'Nuevo mes',
    areYouSure: '¿Estás segura?',
    resetWarning: 'Esta acción borrará datos locales de la aplicación. Esta acción no se puede deshacer.',
    cancel: 'Cancelar',
    deleteAll: 'Borrar',
    dataErased: 'Datos borrados con éxito',
    syncWarning: 'Esta acción actualizará la hoja de cálculo con los nuevos datos, revisa todos los movimientos antes de continuar.',
    fillRequiredFields: 'Por favor complete todos los campos requeridos.',
    noParticipants: 'No hay participantes disponibles. Agréguelos en la pestaña Personas.',
    amountInvalid: 'El monto debe ser un número válido.',
    selectIndividualInfo: 'Por favor seleccione una persona para asignar este gasto.',
    selectPayerReceiver: 'Por favor, seleccione un Emisor y un Receptor.',
    payerReceiverSame: 'El Emisor y el Receptor no pueden ser la misma persona.',
    failedSaveLocal: 'Fallo al guardar la transacción localmente',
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
