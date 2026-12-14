// i18n es/en con auto-detección del navegador (port del app Android).
export const messages = {
  es: {
    tabs: { expenses: 'Gastos', stats: 'Estadísticas', budgets: 'Presupuestos', loans: 'Préstamos', config: 'Ajustes' },
    ui: {
      overdue: 'Vencida',
      settled: 'Saldada',
      amountLabel: 'Monto',
      users: 'Usuarios',
      scheduleTitle: 'Calendario de cuotas',
      deleteLoan: 'Eliminar préstamo',
      editLoan: 'Editar préstamo',
      customInstallment: 'Cuota personalizada',
      customInstallmentOpt: 'Cuota personalizada (opcional)',
      otherAmount: 'Otro monto',
      newLender: 'Nuevo prestamista',
      saveLender: 'Guardar prestamista',
      deleteAccount: 'Eliminar cuenta',
      deleteMyAccount: 'Eliminar mi cuenta',
      createAccounts: 'Crear cuentas',
      createDefaultAccounts: 'Crear cuentas por defecto',
      setupSteps: 'Configurá tu cuenta en 2 pasos rápidos.',
      editPayment: 'Editar pago',
      upgradePro: 'Actualizar a Pro',
      leaveEmptyEqual: 'Dejar vacío para cuota igual',
      zeroEqual: '0 = cuota igual',
      yearShort: 'AAAA',
      closeDialog: 'Cerrar diálogo',
      dialog: 'Diálogo',
      daysLate: 'dia(s) de retraso',
      installmentNo: 'Cuota #',
      payInstallmentNo: 'Pagar cuota #',
      paidOf: 'Pagado',
      of: 'de',
      missing: 'Faltan',
      due: 'Vence:',
      paidOn: 'Pagado:',
      confirmDeleteLoan: '¿Estás seguro? Se eliminará el préstamo y su calendario.',
      restructure: 'Reestructurar',
      confirmPayment: '¿Confirmar pago de',
      deleteAccountBody: 'Esta acción es permanente. Se eliminarán todos tus datos, gastos, préstamos y configuración. ¿Estás seguro?',
      exportOrDelete: 'Exportá o eliminá tu cuenta y datos personales.'
    },
    common: {
      save: 'Guardar', cancel: 'Cancelar', delete: 'Eliminar', add: 'Añadir', loading: 'Cargando…', loadError: 'No se pudieron cargar los datos',
      logout: 'Cerrar sesión', pay: 'Pagar', skip: 'Saltar', expense: 'Gasto', income: 'Ingreso',
      transfer: 'Transferencia', required: 'Completa todos los campos',
      prevMonth: 'Mes anterior', nextMonth: 'Mes siguiente', goToday: 'Volver al mes actual',
      deleted: 'Eliminado', undo: 'Deshacer', close: 'Cerrar',
      moreOptions: 'Más opciones', mainNav: 'Navegación principal'
    },
    summary: { income: 'Ingresos', expense: 'Gastos', balance: 'Balance', vsLastMonth: 'vs mes anterior' },
    expenses: {
      title: 'Gastos', newExpense: 'Nuevo gasto', editExpense: 'Editar gasto',
      description: 'Descripción', descriptionPlaceholder: 'Ej. Supermercado',
      amount: 'Importe', amountPlaceholder: '0.00', date: 'Fecha', datePlaceholder: 'DD/MM/AAAA',
      category: 'Categoría', noCategory: 'Sin categoría', account: 'Cuenta', noAccount: 'Sin cuenta',
      accountFrom: 'Desde', accountTo: 'Hacia', transferHint: 'Movimiento entre cuentas, no afecta el balance.',
      notes: 'Notas', notesPlaceholder: 'Opcional', tags: 'Etiquetas',
      descriptionRequired: 'Escribe una descripción', amountRequired: 'Importe inválido',
      dateRequired: 'Fecha inválida (DD/MM/AAAA)', accountRequired: 'Elige ambas cuentas',
      createError: 'No se pudo guardar', empty: 'Sin movimientos este mes',
      deleteConfirm: '¿Eliminar este movimiento?', deleteTransferConfirm: '¿Eliminar esta transferencia?'
    },
    stats: { title: 'Estadísticas', byCategory: 'Por categoría', monthly: 'Ingresos vs gastos', summary: 'Resumen', outstanding: 'Pendiente de préstamos', empty: 'Sin datos este mes' },
    budgets: {
      title: 'Presupuestos', newBudget: 'Nuevo presupuesto', editBudget: 'Editar presupuesto',
      amount: 'Importe', category: 'Categoría', allCategories: 'Todas las categorías',
      exceeded: 'Excedido', empty: 'Sin presupuestos', deleteConfirm: '¿Eliminar presupuesto?'
    },
    loans: {
      title: 'Préstamos', loan: 'Préstamo', newLoan: 'Nuevo préstamo',
      sortLabel: 'Ordenar por fecha', sortNewest: 'Más recientes primero', sortOldest: 'Más antiguos primero',
      person: 'Persona', personRequired: 'Elige la persona', principal: 'Capital', rate: 'Tasa %',
      interestSimple: 'Interés simple', interestCompound: 'Interés compuesto',
      installments: 'Cuotas', installmentsRequired: 'Indica el número de cuotas', frequency: 'Frecuencia',
      weekly: 'Semanal', biweekly: 'Quincenal', monthly: 'Mensual', startDate: 'Fecha inicial',
      dueDate: 'Primera cuota', description: 'Descripción', amountRequired: 'Capital inválido', remaining: 'Pendiente',
      paidLabel: 'Pagado', progress: 'Cuotas', paid: 'Pagado', pending: 'Pendiente', interest: 'Interés', partial: 'Parcial',
      schedule: 'Calendario', installmentN: 'Cuota', paymentAmount: 'Importe', paymentDate: 'Fecha',
      payNext: 'Pagar siguiente', payNow: 'Pagar ahora', cascade: 'Reestructurar', unpay: 'Deshacer pago',
      empty: 'Sin préstamos', deleteConfirm: '¿Eliminar préstamo y su calendario?',
      rateHint: 'Porcentaje anual. 0 para préstamos sin interés.', interestHint: 'Simple: interés solo sobre el capital original. Compuesto: interés sobre capital + interés acumulado.',
      totalLent: 'Total prestado', customPayment: 'Pago personalizado', applyCustom: 'Aplicar pago personalizado',
      allPaid: 'Todas las cuotas pagadas', paidOf: 'de', installment: 'Cuota', payInstallment: 'Pagar cuota',
      undoLast: 'Deshacer último pago', editLoan: 'Editar préstamo', invalidAmount: 'Monto inválido',
      dateRequired: 'Fecha requerida', interestRate: 'Tasa de interés (%)', numInstallments: 'Número de cuotas',
      firstDue: 'Primera cuota', installmentSummary: 'cuotas x', day: 'Día', month: 'Mes', year: 'Año',
      interestHintEdit: 'Ej: $1000 x 10% = $100 de interés', noLoansForPerson: 'Sin préstamos para esta persona'
    },
    auth: {
      loginTitle: 'Bienvenido', loginSub: 'Controla tus gastos, hoy.',
      login: 'Entrar', register: 'Crear cuenta', name: 'Nombre', email: 'Email',
      emailPlaceholder: 'tu@email.com', password: 'Contraseña', passwordPlaceholder: 'Mínimo 6 caracteres',
      nameRequired: 'Escribe tu nombre', emailRequired: 'Escribe tu email',
      passwordRequired: 'Mínimo 6 caracteres', loginError: 'Email o contraseña incorrectos',
      registerError: 'No se pudo crear la cuenta'
    },
    config: {
      title: 'Ajustes', accounts: 'Cuentas', categories: 'Categorías', persons: 'Personas',
      tags: 'Etiquetas', piggy: 'Alcancías', bills: 'Facturas', name: 'Nombre', currency: 'Moneda',
      type: 'Tipo', color: 'Color', notes: 'Notas', target: 'Objetivo', current: 'Actual', amount: 'Importe',
      nextDate: 'Próxima fecha', frequency: 'Frecuencia', day: 'Día',
      dueBills: 'Facturas por pagar', noDueBills: 'Nada pendiente', editItem: 'Editar',
      deleteConfirm: '¿Eliminar?', empty: 'Sin elementos', session: 'Sesión', loggedAs: 'Conectado como',
      theme: 'Tema', themeDescription: 'Elige cómo quieres ver la aplicación.', themeLight: 'Claro', themeDark: 'Oscuro', themeSystem: 'Sistema',
      devices: 'Dispositivos', devicesHint: 'Sesiones activas en tu cuenta.', thisDevice: 'Este dispositivo',
      unknownDevice: 'Dispositivo desconocido', lastUsed: 'Último uso', revoke: 'Cerrar sesión',
      revokeTitle: 'Cerrar sesión en este dispositivo', revokeConfirm: 'Se cerrará la sesión en',
      devicesEmpty: 'No hay otras sesiones activas', devicesError: 'No se pudieron cargar los dispositivos', retry: 'Reintentar'
    },
    onboard: {
      title: 'Empieza en 3 pasos',
      sub: 'Crea tu primera cuenta y categoría para empezar a registrar gastos.',
      step1Title: 'Crea una cuenta',
      step1Sub: 'Por ejemplo: "Efectivo", "Banco", "Ahorros".',
      step2Title: 'Crea categorías',
      step2Sub: 'Las categorías se crean al registrar tu primer gasto.',
      step3Title: 'Registra tu primer movimiento',
      step3Sub: 'Toca el botón + para añadir un gasto o ingreso.',
      go: 'Ir'
    }
  },
  en: {
    tabs: { expenses: 'Expenses', stats: 'Stats', budgets: 'Budgets', loans: 'Loans', config: 'Settings' },
    ui: {
      overdue: 'Overdue',
      settled: 'Settled',
      amountLabel: 'Amount',
      users: 'Users',
      scheduleTitle: 'Installment schedule',
      deleteLoan: 'Delete loan',
      editLoan: 'Edit loan',
      customInstallment: 'Custom installment',
      customInstallmentOpt: 'Custom installment (optional)',
      otherAmount: 'Other amount',
      newLender: 'New lender',
      saveLender: 'Save lender',
      deleteAccount: 'Delete account',
      deleteMyAccount: 'Delete my account',
      createAccounts: 'Create accounts',
      createDefaultAccounts: 'Create default accounts',
      setupSteps: 'Set up your account in 2 quick steps.',
      editPayment: 'Edit payment',
      upgradePro: 'Upgrade to Pro',
      leaveEmptyEqual: 'Leave empty for equal installments',
      zeroEqual: '0 = equal installments',
      yearShort: 'YYYY',
      closeDialog: 'Close dialog',
      dialog: 'Dialog',
      daysLate: 'day(s) late',
      installmentNo: 'Installment #',
      payInstallmentNo: 'Pay installment #',
      paidOf: 'Paid',
      of: 'of',
      missing: 'Remaining',
      due: 'Due:',
      paidOn: 'Paid:',
      confirmDeleteLoan: 'Are you sure? The loan and its schedule will be deleted.',
      restructure: 'Restructure',
      confirmPayment: 'Confirm payment of',
      deleteAccountBody: 'This is permanent. All your data, expenses, loans and settings will be deleted. Are you sure?',
      exportOrDelete: 'Export or delete your account and personal data.'
    },
    common: {
      save: 'Save', cancel: 'Cancel', delete: 'Delete', add: 'Add', loading: 'Loading…', loadError: 'Could not load the data',
      logout: 'Log out', pay: 'Pay', skip: 'Skip', expense: 'Expense', income: 'Income',
      transfer: 'Transfer', required: 'Fill in all fields',
      prevMonth: 'Previous month', nextMonth: 'Next month', goToday: 'Back to current month',
      deleted: 'Deleted', undo: 'Undo', close: 'Close',
      moreOptions: 'More options', mainNav: 'Main navigation'
    },
    summary: { income: 'Income', expense: 'Expenses', balance: 'Balance', vsLastMonth: 'vs last month' },
    expenses: {
      title: 'Expenses', newExpense: 'New expense', editExpense: 'Edit expense',
      description: 'Description', descriptionPlaceholder: 'e.g. Groceries',
      amount: 'Amount', amountPlaceholder: '0.00', date: 'Date', datePlaceholder: 'DD/MM/YYYY',
      category: 'Category', noCategory: 'No category', account: 'Account', noAccount: 'No account',
      accountFrom: 'From', accountTo: 'To', transferHint: 'Moves money between accounts, no balance impact.',
      notes: 'Notes', notesPlaceholder: 'Optional', tags: 'Tags',
      descriptionRequired: 'Enter a description', amountRequired: 'Invalid amount',
      dateRequired: 'Invalid date (DD/MM/YYYY)', accountRequired: 'Pick both accounts',
      createError: 'Could not save', empty: 'No transactions this month',
      deleteConfirm: 'Delete this transaction?', deleteTransferConfirm: 'Delete this transfer?'
    },
    stats: { title: 'Stats', byCategory: 'By category', monthly: 'Income vs expenses', summary: 'Summary', outstanding: 'Outstanding loans', empty: 'No data this month' },
    budgets: {
      title: 'Budgets', newBudget: 'New budget', editBudget: 'Edit budget',
      amount: 'Amount', category: 'Category', allCategories: 'All categories',
      exceeded: 'Exceeded', empty: 'No budgets yet', deleteConfirm: 'Delete budget?'
    },
    loans: {
      title: 'Loans', loan: 'Loan', newLoan: 'New loan',
      sortLabel: 'Sort by date', sortNewest: 'Newest first', sortOldest: 'Oldest first',
      person: 'Person', personRequired: 'Pick a person', principal: 'Principal', rate: 'Rate %',
      interestSimple: 'Simple interest', interestCompound: 'Compound interest',
      installments: 'Installments', installmentsRequired: 'Number of installments required', frequency: 'Frequency',
      weekly: 'Weekly', biweekly: 'Biweekly', monthly: 'Monthly', startDate: 'Start date',
      dueDate: 'First due date', description: 'Description', amountRequired: 'Invalid principal', remaining: 'Remaining',
      paidLabel: 'Paid', progress: 'Installments', paid: 'Paid', pending: 'Pending', interest: 'Interest', partial: 'Partial',
      schedule: 'Schedule', installmentN: 'Installment', paymentAmount: 'Amount', paymentDate: 'Date',
      payNext: 'Pay next', payNow: 'Pay now', cascade: 'Restructure', unpay: 'Undo payment',
      empty: 'No loans yet', deleteConfirm: 'Delete loan and its schedule?',
      rateHint: 'Yearly percentage. 0 for interest-free loans.', interestHint: 'Simple: interest on the original principal only. Compound: interest on principal plus accumulated interest.',
      totalLent: 'Total lent', customPayment: 'Custom payment', applyCustom: 'Apply custom payment',
      allPaid: 'All installments paid', paidOf: 'of', installment: 'Installment', payInstallment: 'Pay installment',
      undoLast: 'Undo last payment', editLoan: 'Edit loan', invalidAmount: 'Invalid amount',
      dateRequired: 'Date required', interestRate: 'Interest rate (%)', numInstallments: 'Number of installments',
      firstDue: 'First due date', installmentSummary: 'installments x', day: 'Day', month: 'Month', year: 'Year',
      interestHintEdit: 'e.g. $1000 x 10% = $100 interest', noLoansForPerson: 'No loans for this person'
    },
    auth: {
      loginTitle: 'Welcome back', loginSub: 'Track your money, today.',
      login: 'Log in', register: 'Create account', name: 'Name', email: 'Email',
      emailPlaceholder: 'you@email.com', password: 'Password', passwordPlaceholder: 'Min 6 characters',
      nameRequired: 'Enter your name', emailRequired: 'Enter your email',
      passwordRequired: 'Min 6 characters', loginError: 'Wrong email or password',
      registerError: 'Could not create account'
    },
    config: {
      title: 'Settings', accounts: 'Accounts', categories: 'Categories', persons: 'People',
      tags: 'Tags', piggy: 'Piggy banks', bills: 'Bills', name: 'Name', currency: 'Currency',
      type: 'Type', color: 'Color', notes: 'Notes', target: 'Target', current: 'Current', amount: 'Amount',
      nextDate: 'Next date', frequency: 'Frequency', day: 'Day',
      dueBills: 'Bills due', noDueBills: 'Nothing due', editItem: 'Edit',
      deleteConfirm: 'Delete?', empty: 'Nothing here yet', session: 'Session', loggedAs: 'Signed in as',
      theme: 'Theme', themeDescription: 'Choose how you want to view the app.', themeLight: 'Light', themeDark: 'Dark', themeSystem: 'System',
      devices: 'Devices', devicesHint: 'Active sessions on your account.', thisDevice: 'This device',
      unknownDevice: 'Unknown device', lastUsed: 'Last used', revoke: 'Sign out',
      revokeTitle: 'Sign out of this device', revokeConfirm: 'This will sign out',
      devicesEmpty: 'No other active sessions', devicesError: 'Could not load devices', retry: 'Retry'
    },
    onboard: {
      title: 'Start in 3 steps',
      sub: 'Create your first account and category to begin tracking expenses.',
      step1Title: 'Create an account',
      step1Sub: 'For example: "Cash", "Bank", "Savings".',
      step2Title: 'Create categories',
      step2Sub: 'Categories are created when you log your first expense.',
      step3Title: 'Log your first transaction',
      step3Sub: 'Tap the + button to add an expense or income.',
      go: 'Go'
    }
  }
};

function detect() {
  try {
    const l = (navigator.language || 'en').toLowerCase();
    return l.startsWith('es') ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

let initial = detect();
try {
  const saved = localStorage.getItem('chiro_lang');
  if (saved === 'es' || saved === 'en') initial = saved;
} catch { /* ignore */ }

function resolve(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

if (typeof document !== 'undefined') document.documentElement.lang = initial;

export const i18n = $state({
  lang: initial,
  setLang(l) {
    i18n.lang = l;
    if (typeof document !== 'undefined') document.documentElement.lang = l;
    try {
      localStorage.setItem('chiro_lang', l);
    } catch { /* ignore */ }
  },
  get t() {
    const m = messages[i18n.lang] || messages.en;
    return (key) => resolve(m, key) || key;
  }
});
