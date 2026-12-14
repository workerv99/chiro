<script>
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { i18n } from '$lib/i18n.svelte.js';
  import { api } from '$lib/api.svelte.js';
  import { payInstallment, cascadeInstallment, unpayInstallment, remove, updateLoan, updateInstallment, editPayment } from '$lib/stores.svelte.js';
  import { money, toDisplay, toISO, todayISO, parseDecimal, isoParts } from '$lib/format.js';
  import ConfirmSheet from '$lib/components/ConfirmSheet.svelte';
  import Button from '$lib/components/ui/button.svelte';
  import Card from '$lib/components/ui/card.svelte';
  import Input from '$lib/components/ui/input.svelte';
  import Label from '$lib/components/ui/label.svelte';
  import Dialog from '$lib/components/ui/dialog.svelte';
  import DialogHeader from '$lib/components/ui/dialog-header.svelte';
  import DialogTitle from '$lib/components/ui/dialog-title.svelte';
  import DialogFooter from '$lib/components/ui/dialog-footer.svelte';
  import { Edit, FileText } from 'lucide-svelte';
  import BackLink from '$lib/components/back-link.svelte';

  const loanId = $derived(String(page.params.id));
  let loan = $state(null);
  let schedule = $state([]);
  let payments = $state([]);
  let loading = $state(true);
  let payAmount = $state('');
  let payDate = $state(toDisplay(todayISO()));
  let confirmDel = $state(false);
  let deleteErr = $state('');
  let confirmPay = $state(false);
  let pendingAction = $state(null);
  let cascadeMsg = $state('');
  let payErr = $state('');
  let showEdit = $state(false);
  let editForm = $state({
    description: '', amount: '', date: '', interest_rate: '0',
    interest_type: 'simple', months: '1', frequency: 'monthly',
    first_due_date: '', custom_installment: '0'
  });
  let editErr = $state('');
  let editDay = $state('');
  let editMonth = $state('');
  let editYear = $state('');
  let editDueDay = $state('');
  let editDueMonth = $state('');
  let editDueYear = $state('');

  let showEditInstallment = $state(false);
  let editingInstallment = $state(null);
  let installmentForm = $state({
    due_date: '', amount: '', paid_date: '', paid_amount: ''
  });
  let instDay = $state('');
  let instMonth = $state('');
  let instYear = $state('');
  let instPaidDay = $state('');
  let instPaidMonth = $state('');
  let instPaidYear = $state('');
  let instErr = $state('');

  let showEditPayment = $state(false);
  let editingPayment = $state(null);
  let paymentAmount = $state('');
  let paymentDate = $state('');
  let paymentErr = $state('');

  function openEditPayment(p) {
    editingPayment = p;
    paymentAmount = String(p.amount);
    paymentDate = toDisplay(p.date);
    paymentErr = '';
    showEditPayment = true;
  }

  async function savePayment() {
    paymentErr = '';
    const amt = parseDecimal(paymentAmount);
    if (!amt || amt <= 0) return (paymentErr = 'Monto inválido');
    const iso = toISO(paymentDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return (paymentErr = 'Fecha inválida (usa DD/MM/YYYY)');
    try {
      await editPayment(loanId, editingPayment.payment_id, { amount: amt, date: iso });
      showEditPayment = false;
      await load();
    } catch (e) { paymentErr = e.message; }
  }

  async function load() {
    const [loans, s, p] = await Promise.all([
      api('/api/loans'),
      api(`/api/loans/${loanId}/installments`),
      api(`/api/loans/${loanId}/payments`)
    ]);
    loan = loans.find((l) => l.loan_id === loanId) || null;
    schedule = s;
    payments = p;
    if (nextPending) payAmount = String(nextPending.remaining ?? nextPending.amount);
  }

  function openEdit() {
    if (!loan) return;
    const d = isoParts(loan.date);
    editDay = d.day;
    editMonth = d.month;
    editYear = d.year;
    if (loan.first_due_date) {
      const fd = isoParts(loan.first_due_date);
      editDueDay = fd.day;
      editDueMonth = fd.month;
      editDueYear = fd.year;
    } else { editDueDay = ''; editDueMonth = ''; editDueYear = ''; }
    editForm = {
      description: loan.description || '', amount: String(loan.amount),
      date: loan.date, interest_rate: String(loan.interest_rate || 0),
      interest_type: loan.interest_type || 'simple', months: String(loan.months || 1),
      frequency: loan.frequency || 'monthly', first_due_date: loan.first_due_date || '',
      custom_installment: '0'
    };
    editErr = '';
    showEdit = true;
  }

  async function saveEdit() {
    editErr = '';
    const amt = parseDecimal(editForm.amount);
    if (!amt || amt <= 0) return (editErr = 'Monto invalido');
    if (!editDay || !editMonth || !editYear) return (editErr = 'Fecha requerida');
    const dateStr = `${editYear}-${editMonth}-${editDay}`;
    let firstDueStr = null;
    if (editDueDay && editDueMonth && editDueYear) firstDueStr = `${editDueYear}-${editDueMonth}-${editDueDay}`;
    try {
      await updateLoan(loanId, {
        description: editForm.description.trim(), amount: amt, date: dateStr,
        interest_rate: parseDecimal(editForm.interest_rate) || 0,
        interest_type: editForm.interest_type, months: parseInt(editForm.months, 10) || 1,
        frequency: editForm.frequency, first_due_date: firstDueStr,
        custom_installment: parseDecimal(editForm.custom_installment) || 0
      });
      showEdit = false;
      await load();
    } catch (e) { editErr = e.message; }
  }

  function openEditInstallment(inst) {
    editingInstallment = inst;
    const d = isoParts(inst.due_date);
    instDay = d.day;
    instMonth = d.month;
    instYear = d.year;
    if (inst.paid_date) {
      const pd = isoParts(inst.paid_date);
      instPaidDay = pd.day;
      instPaidMonth = pd.month;
      instPaidYear = pd.year;
    } else {
      instPaidDay = '';
      instPaidMonth = '';
      instPaidYear = '';
    }
    installmentForm = {
      due_date: inst.due_date,
      amount: String(inst.amount),
      paid_date: inst.paid_date || '',
      paid_amount: String(inst.paid_amount || 0)
    };
    instErr = '';
    showEditInstallment = true;
  }

  async function saveInstallment() {
    instErr = '';
    if (!instDay || !instMonth || !instYear) return (instErr = 'Fecha de vencimiento requerida');
    const dueDateStr = `${instYear}-${instMonth}-${instDay}`;
    const amt = parseDecimal(installmentForm.amount);
    if (!amt || amt <= 0) return (instErr = 'Monto inválido');
    let paidDateStr = null;
    if (instPaidDay && instPaidMonth && instPaidYear) paidDateStr = `${instPaidYear}-${instPaidMonth}-${instPaidDay}`;
    const paidAmt = parseDecimal(installmentForm.paid_amount) || 0;
    try {
      await updateInstallment(editingInstallment.installment_id, {
        due_date: dueDateStr,
        amount: amt,
        paid_date: paidDateStr,
        paid_amount: paidAmt
      });
      showEditInstallment = false;
      await load();
    } catch (e) { instErr = e.message; }
  }

  $effect(() => { loading = true; load().finally(() => (loading = false)); });

  const nextPending = $derived(schedule.find((x) => !x.is_paid));
  const paidCount = $derived(schedule.reduce((c, x) => c + (x.is_paid ? 1 : 0), 0));
  const remaining = $derived(loan ? loan.total_amount - loan.total_paid : 0);
  const progressPct = $derived(loan && loan.total_amount > 0 ? Math.round((loan.total_paid / loan.total_amount) * 100) : 0);

  async function pay(next) {
    const target = nextPending;
    if (!target) return;
    const amt = next ? (target.remaining ?? target.amount) : parseDecimal(payAmount);
    if (!amt || amt <= 0) return;
    pendingAction = { type: 'pay', amount: amt, date: toISO(payDate) };
    confirmPay = true;
  }

  async function executeAction() {
    if (!pendingAction) return;
    const target = nextPending;
    if (!target) return;
    confirmPay = false;
    payErr = '';
    try {
      const res = await cascadeInstallment(target.installment_id, { amount: pendingAction.amount, date: pendingAction.date });
      if (res && res.applied_count) {
        let msg = `Pago de $${res.total_applied.toFixed(2)} aplicado a ${res.applied_count} cuota(s)`;
        if (res.excess > 0) {
          msg += `. La cuota tenía $${res.starting_amount.toFixed(2)} pendientes y $${res.excess.toFixed(2)} se aplicó a las siguientes cuotas.`;
        } else if (res.total_applied < res.starting_amount) {
          msg += `. Quedan $${(res.starting_amount - res.total_applied).toFixed(2)} pendientes en esa cuota.`;
        }
        cascadeMsg = msg;
        setTimeout(() => (cascadeMsg = ''), 8000);
      }
      await load();
    } catch (e) {
      payErr = e.message;
    } finally {
      pendingAction = null;
    }
  }

  async function unpay() {
    // The backend reverts the loan's most recent payment; any installment id of the loan identifies it.
    if (!schedule.length) return;
    await unpayInstallment(schedule[0].installment_id);
    await load();
  }

  async function doDelete() {
    confirmDel = false;
    deleteErr = '';
    // Read the lender before removing: the loan may be gone from state afterwards.
    const personId = loan?.person_id;
    try {
      await remove('loans', loanId);
    } catch (e) {
      // The loan still exists: stay here and say so instead of navigating away.
      deleteErr = e.message || 'No se pudo eliminar el préstamo';
      return;
    }
    goto(personId ? `/loans/person/${personId}` : '/loans');
  }

  async function generatePDF() {
    const [{ jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const autoTable = autoTableModule.default || autoTableModule;
    const doc = new jsPDF();
    const pw = doc.internal.pageSize.getWidth();
    const m = 14;
    const cw = pw - m * 2;
    const accent = [91, 124, 246];

    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, pw, 20, 'F');
    doc.setFillColor(91, 124, 246);
    doc.rect(0, 20, pw, 1.5, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.text('CHIRO', m, 8);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('REPORTE DE PRESTAMO', m, 17);

    let y = 30;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(loan.person_name, m, y);
    y += 6;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`${loan.description || 'Sin descripcion'} · ${loan.frequency}`, m, y);
    y += 5;
    doc.text(`Ejecutado: ${toDisplay(loan.date)} · Primera cuota: ${toDisplay(loan.first_due_date)}`, m, y);
    y += 10;

    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.5);
    doc.line(m, y, pw - m, y);
    y += 8;

    const interestAmount = loan.total_interest || (loan.amount * (loan.interest_rate || 0)) / 100;
    const cards = [
      { label: 'CAPITAL', value: `$${loan.amount.toFixed(2)}` },
      { label: 'INTERES', value: `$${interestAmount.toFixed(2)}`, sub: `${loan.interest_rate || 0}%` },
      { label: 'TOTAL', value: `$${(loan.amount + interestAmount).toFixed(2)}` },
      { label: 'SALDO', value: `$${remaining.toFixed(2)}`, color: remaining > 0 ? [239, 68, 68] : [34, 197, 94] }
    ];

    const cardW = (cw - 18) / 4;
    cards.forEach((c, i) => {
      const x = m + i * (cardW + 6);
      doc.setFillColor(250, 250, 250);
      doc.roundedRect(x, y, cardW, 24, 2, 2, 'F');
      doc.setDrawColor(230, 230, 230);
      doc.roundedRect(x, y, cardW, 24, 2, 2, 'S');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(100, 116, 139);
      doc.text(c.label, x + 5, y + 7);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(c.color ? c.color[0] : 0, c.color ? c.color[1] : 0, c.color ? c.color[2] : 0);
      doc.text(c.value, x + 5, y + 17);
    });
    y += 32;

    const progressPct = loan.total_amount > 0 ? Math.round((loan.total_paid / loan.total_amount) * 100) : 0;
    doc.setFillColor(245, 245, 245);
    doc.roundedRect(m, y, cw, 12, 2, 2, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(`${schedule.length} cuotas · Abonado: $${loan.total_paid.toFixed(2)} · Progreso: ${progressPct}%`, m + 5, y + 7.5);
    y += 18;

    doc.setFillColor(230, 230, 230);
    doc.roundedRect(m, y, cw, 6, 3, 3, 'F');
    if (loan.total_amount > 0) {
      const fillW = Math.max(0, Math.min(cw, (loan.total_paid / loan.total_amount) * cw));
      if (fillW > 0) {
        doc.setFillColor(34, 197, 94);
        doc.roundedRect(m, y, fillW, 6, 3, 3, 'F');
      }
    }
    y += 18;

    const tableData = schedule.map((s) => {
      const dueDate = toDisplay(s.due_date);
      const paidDate = s.paid_date ? toDisplay(s.paid_date) : '—';
      const amount = `$${s.amount.toFixed(2)}`;
      const paidAmt = s.paid_amount > 0 ? `$${s.paid_amount.toFixed(2)}` : '$0.00';
      const status = s.is_paid ? 'Saldada' : s.is_partial ? 'Parcial' : 'Impaga';
      let delay = '—';
      if (s.is_paid && s.paid_date && s.due_date) {
        const diff = Math.ceil((new Date(s.paid_date) - new Date(s.due_date)) / 864e5);
        delay = diff > 0 ? `${diff} dia(s)` : 'A tiempo';
      } else if (!s.is_paid) {
        const diff = Math.ceil((new Date() - new Date(s.due_date)) / 864e5);
        delay = diff > 0 ? `${diff} dia(s)` : 'Pendiente';
      }
      let detail = '';
      const originalAmount = s.original_amount || s.amount;
      if (s.paid_amount > originalAmount) {
        detail = `Pago $${s.paid_amount.toFixed(2)} de $${originalAmount.toFixed(2)}.\nExcedente $${(s.paid_amount - originalAmount).toFixed(2)} -> sig. cuotas`;
      } else if (s.is_partial && s.paid_amount > 0) {
        detail = `Pago $${s.paid_amount.toFixed(2)} de $${originalAmount.toFixed(2)}.\nFaltan $${s.remaining.toFixed(2)}`;
      }
      return [s.number, dueDate, amount, paidDate, paidAmt, status, delay, detail];
    });

    autoTable(doc, {
      startY: y,
      head: [['#', 'VENCIMIENTO', 'MONTO', 'PAGO', 'ABONADO', 'ESTADO', 'DIAS', 'DETALLE']],
      body: tableData,
      theme: 'striped',
      tableWidth: 'auto',
      headStyles: { fillColor: accent, textColor: 255, fontStyle: 'bold', fontSize: 7 },
      styles: { fontSize: 8, cellPadding: 3.5, overflow: 'linebreak', textColor: [30, 41, 59], lineColor: [230, 230, 230], lineWidth: 0.3 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: 'center', fontStyle: 'bold' },
        2: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'center', fontStyle: 'bold' },
        6: { halign: 'center' },
        7: { fontSize: 6.5, cellWidth: 48, overflow: 'linebreak' }
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          const row = data.row;
          if (data.column.index === 5) {
            const val = row.raw[5];
            if (val === 'Saldada') data.cell.styles.textColor = [34, 197, 94];
            else if (val === 'Parcial') data.cell.styles.textColor = [217, 119, 6];
            else data.cell.styles.textColor = [100, 116, 139];
          }
          if (data.column.index === 6) {
            const val = row.raw[6];
            if (val.includes('dia(s)')) data.cell.styles.textColor = [239, 68, 68];
            else if (val === 'A tiempo') data.cell.styles.textColor = [34, 197, 94];
          }
          if (data.column.index === 7) {
            const val = row.raw[7];
            if (val) {
              data.cell.styles.textColor = [217, 119, 6];
              data.cell.styles.overflow = 'linebreak';
            }
          }
        }
      }
    });

    if (payments.length > 0) {
      const historyY = (doc.lastAutoTable?.finalY || y) + 10;
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('HISTORIAL DE PAGOS', m, historyY);

      const paymentData = payments.map((p) => [
        toDisplay(p.date),
        `$${p.amount.toFixed(2)}`,
        p.allocations.map((a) => `Cuota ${a.installment_number}: $${a.amount.toFixed(2)}`).join('\n')
      ]);
      autoTable(doc, {
        startY: historyY + 4,
        head: [['FECHA', 'PAGO RECIBIDO', 'DISTRIBUCIÓN']],
        body: paymentData,
        theme: 'striped',
        tableWidth: 'auto',
        headStyles: { fillColor: accent, textColor: 255, fontStyle: 'bold', fontSize: 7 },
        styles: { fontSize: 7.5, cellPadding: 3, overflow: 'linebreak', textColor: [30, 41, 59], lineColor: [230, 230, 230], lineWidth: 0.3 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          0: { cellWidth: 28 },
          1: { halign: 'right', cellWidth: 32 },
          2: { cellWidth: 75 }
        }
      });
    }

    doc.save(`prestamo-${loan.person_name.replace(/\s+/g, '_')}-${loanId}.pdf`);
  }
</script>

<svelte:head><title>{loan ? loan.person_name : 'Préstamo'} · Chiro</title></svelte:head>

{#if loading || !loan}
  <p class="text-sm text-muted-foreground py-8 text-center">{i18n.t('common.loading')}</p>
{:else}
  <BackLink href={`/loans/person/${loan.person_id}`}>{loan.person_name}</BackLink>
  <h1 class="text-xl md:text-2xl font-bold mb-4">{loan.description || 'Préstamo'}</h1>

  <Card class="p-4 mb-4">
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
      <div><span class="text-muted-foreground">Persona</span><p class="font-semibold">{loan.person_name}</p></div>
      <div><span class="text-muted-foreground">Capital</span><p class="font-semibold">{money(loan.amount)}</p></div>
      <div><span class="text-muted-foreground">Ejecutado</span><p class="font-semibold">{toDisplay(loan.date)}</p></div>
      <div><span class="text-muted-foreground">Primera cuota</span><p class="font-semibold">{toDisplay(loan.first_due_date)}</p></div>
      <div><span class="text-muted-foreground">{i18n.t('loans.frequency')}</span><p class="font-semibold">{loan.frequency}</p></div>
      <div><span class="text-muted-foreground">{i18n.t('loans.installments')}</span><p class="font-semibold">{paidCount}/{schedule.length}</p></div>
    </div>
    <div class="flex gap-2 mt-4 pt-4 border-t">
      <Button variant="outline" size="sm" onclick={openEdit}><Edit class="h-4 w-4 mr-1" /> Editar</Button>
      <Button variant="outline" size="sm" onclick={generatePDF}><FileText class="h-4 w-4 mr-1" /> PDF</Button>
    </div>
  </Card>

  <Card class="p-4 mb-4">
    <p class="text-xs font-bold text-muted-foreground uppercase mb-1">{i18n.t('loans.pending')}</p>
    <p class="text-2xl md:text-3xl font-extrabold" class:text-destructive={remaining > 0} class:text-success={remaining <= 0}>{money(remaining)}</p>
    <p class="text-xs text-muted-foreground mt-1">{money(loan.total_paid)} pagado de {money(loan.total_amount)}</p>
    <div class="h-1.5 bg-border rounded-full overflow-hidden mt-3">
      <div class="h-full bg-success rounded-full transition-all" style="width:{progressPct}%"></div>
    </div>
    <div class="flex justify-between text-xs text-muted-foreground mt-1">
      <span>{paidCount}/{schedule.length} cuotas</span>
      <span>{progressPct}%</span>
    </div>
  </Card>

    {#if nextPending}
      {@const overdueClass = nextPending.is_overdue ? 'border-destructive/35' : ''}
      <Card class="p-4 mb-4 {overdueClass}">
      {#if nextPending.is_overdue}
        <div class="flex items-center gap-2 mb-3">
          <span class="inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-bold text-destructive">{i18n.t('ui.overdue')}</span>
          <span class="text-sm text-destructive font-semibold">
            {Math.ceil((new Date() - new Date(nextPending.due_date)) / (1000 * 60 * 60 * 24))} {i18n.t('ui.daysLate')}
          </span>
        </div>
      {/if}
      <div class="flex justify-between items-center mb-2">
        <span class="text-sm text-muted-foreground font-semibold">{i18n.t('ui.installmentNo')}{nextPending.number}</span>
        <span class="text-sm text-muted-foreground">{toDisplay(nextPending.due_date)}</span>
      </div>
      <p class="text-2xl font-extrabold mb-4">{money(nextPending.remaining ?? nextPending.amount)}</p>
      <Button class="w-full h-12" onclick={() => pay(true)}>{i18n.t('ui.payInstallmentNo')}{nextPending.number}</Button>
      <details class="mt-4">
        <summary class="cursor-pointer text-sm font-semibold text-muted-foreground py-2">{i18n.t('ui.otherAmount')}</summary>
        <div class="space-y-3 pt-2">
          <div class="grid grid-cols-2 gap-3">
            <div><Label class="text-xs">{i18n.t('ui.amountLabel')}</Label><Input bind:value={payAmount} inputmode="decimal" placeholder="0.00" /></div>
            <div><Label class="text-xs">{i18n.t('loans.paymentDate')}</Label><Input bind:value={payDate} placeholder="DD/MM/YYYY" /></div>
          </div>
          <Button class="w-full h-11" onclick={() => pay(false)} disabled={!payAmount}>Aplicar pago</Button>
          <p class="text-[10px] text-muted-foreground text-center">El excedente se distribuye en las siguientes cuotas</p>
        </div>
      </details>
      {#if payments.length > 0}
        <Button variant="ghost" class="w-full mt-3 text-sm text-muted-foreground" onclick={unpay}>Deshacer ultimo pago</Button>
      {/if}
    </Card>
  {:else}
    <Card class="p-4 mb-4 text-center">
      <p class="font-bold text-success mb-1">Todas las cuotas pagadas</p>
      <p class="text-sm text-muted-foreground">{money(loan.total_paid)} de {money(loan.total_amount)}</p>
    </Card>
  {/if}

  {#if cascadeMsg}
    <div class="mb-4 rounded-lg bg-success/10 border border-success/25 px-4 py-3">
      <p class="text-sm font-semibold text-success">{cascadeMsg}</p>
    </div>
  {/if}

  {#if payErr}
    <div class="mb-4 rounded-lg bg-destructive/10 border border-destructive/25 px-4 py-3">
      <p class="text-sm font-semibold text-destructive" role="alert">{payErr}</p>
    </div>
  {/if}

  <Card class="overflow-hidden mb-4">
    <h3 class="font-bold p-4 pb-0">{i18n.t('ui.scheduleTitle')}</h3>
    {#each schedule as s (s.number)}
      {@const rowClass = !s.is_paid && s.is_overdue ? 'bg-destructive/5' : ''}
      <div class="flex items-center gap-3 px-4 py-3 border-t first:border-t-0 {rowClass}">
          <div class="h-2.5 w-2.5 rounded-full {s.is_paid ? 'bg-success' : s.is_overdue ? 'bg-destructive' : 'bg-muted-foreground'}" aria-hidden="true"></div>
        <div class="flex-1">
          <p class="text-sm font-semibold">
            Cuota {s.number}
            {#if !s.is_paid && s.is_overdue}
              <span class="inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-bold text-destructive ml-1">{i18n.t('ui.overdue')}</span>
            {/if}
          </p>
          <p class="text-xs text-muted-foreground">
            {i18n.t('ui.due')} {toDisplay(s.due_date)}
            {#if s.is_paid && s.paid_date}<span class="text-success ml-1">{i18n.t('ui.paidOn')} {toDisplay(s.paid_date)}</span>{/if}
          </p>
          {#if s.is_partial && s.paid_amount > 0}
            <p class="text-xs text-warning mt-0.5">
              {i18n.t('ui.paidOf')} {money(s.paid_amount)} {i18n.t('ui.of')} {money(s.amount)}. {i18n.t('ui.missing')} {money(s.remaining)}.
            </p>
          {/if}
        </div>
        <div class="text-right">
          <p class="text-sm font-bold">{money(s.amount)}</p>
          <p class="text-xs">
            {#if s.is_paid}<span class="text-success font-semibold">{i18n.t('ui.settled')}</span>
            {:else if s.is_partial}<span class="text-warning font-semibold">{i18n.t('loans.partial')}</span>
            {:else if s.is_overdue}<span class="text-destructive font-semibold">{i18n.t('loans.pending')}</span>
            {:else}<span class="text-muted-foreground">{i18n.t('loans.pending')}</span>{/if}
          </p>
        </div>
        <button class="inline-flex items-center justify-center min-h-11 min-w-11 hover:bg-muted rounded" onclick={() => openEditInstallment(s)}>
          <Edit class="h-4 w-4 text-muted-foreground" />
        </button>
      </div>
    {/each}
  </Card>

  {#if payments.length > 0}
    <Card class="overflow-hidden mb-4">
      <h3 class="font-bold p-4 pb-0">Pagos realizados</h3>
      {#each payments as p (p.payment_id)}
        <div class="flex items-center gap-3 px-4 py-3 border-t first:border-t-0">
          <div class="flex-1">
            <p class="text-sm font-semibold">{toDisplay(p.date)}</p>
            {#if p.allocations.length > 0}
              <p class="text-xs text-muted-foreground">Cuotas: {p.allocations.map((a) => `#${a.installment_number}`).join(', ')}</p>
            {/if}
          </div>
          <p class="text-sm font-bold">{money(p.amount)}</p>
          <button class="inline-flex items-center justify-center min-h-11 min-w-11 hover:bg-muted rounded" aria-label={i18n.t('ui.editPayment')} onclick={() => openEditPayment(p)}>
            <Edit class="h-4 w-4 text-muted-foreground" />
          </button>
        </div>
      {/each}
    </Card>
  {/if}

  {#if deleteErr}<p class="mb-2 text-sm font-semibold text-destructive" role="alert">{deleteErr}</p>{/if}
  <Button variant="destructive" class="w-full mb-8" onclick={() => (confirmDel = true)}>{i18n.t('ui.deleteLoan')}</Button>
{/if}

<Dialog bind:open={showEdit}>
  <DialogHeader><DialogTitle>{i18n.t('ui.editLoan')}</DialogTitle></DialogHeader>
  <div class="space-y-4">
    <div class="space-y-2"><Label>{i18n.t('loans.description')}</Label><Input bind:value={editForm.description} /></div>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-2"><Label>{i18n.t('ui.amountLabel')}</Label><Input bind:value={editForm.amount} inputmode="decimal" /></div>
      <div class="space-y-2"><Label>{i18n.t('loans.installments')}</Label><Input bind:value={editForm.months} inputmode="numeric" /></div>
    </div>
    <div class="space-y-2"><Label>{i18n.t('ui.customInstallment')}</Label><Input bind:value={editForm.custom_installment} inputmode="decimal" placeholder={i18n.t('ui.zeroEqual')} /></div>
    <div class="space-y-2"><Label>{i18n.t('loans.frequency')}</Label>
      <select bind:value={editForm.frequency} class="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base">
        <option value="monthly">Mensual</option><option value="biweekly">Quincenal</option><option value="weekly">Semanal</option>
      </select>
    </div>
    <div class="space-y-2"><Label>Fecha de ejecución</Label>
      <div class="grid grid-cols-3 gap-2">
        <div><Label class="text-xs">DD</Label><Input bind:value={editDay} placeholder="DD" maxlength="2" /></div>
        <div><Label class="text-xs">MM</Label><Input bind:value={editMonth} placeholder="MM" maxlength="2" /></div>
        <div><Label class="text-xs">AAAA</Label><Input bind:value={editYear} placeholder={i18n.t('ui.yearShort')} maxlength="4" /></div>
      </div>
    </div>
    <div class="space-y-2"><Label>Primera cuota</Label>
      <div class="grid grid-cols-3 gap-2">
        <div><Label class="text-xs">DD</Label><Input bind:value={editDueDay} placeholder="DD" maxlength="2" /></div>
        <div><Label class="text-xs">MM</Label><Input bind:value={editDueMonth} placeholder="MM" maxlength="2" /></div>
        <div><Label class="text-xs">AAAA</Label><Input bind:value={editDueYear} placeholder={i18n.t('ui.yearShort')} maxlength="4" /></div>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-2"><Label>Interés %</Label><Input bind:value={editForm.interest_rate} inputmode="decimal" /></div>
      <div class="space-y-2"><Label>Tipo de interés</Label>
        <select bind:value={editForm.interest_type} class="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base">
          <option value="simple">Simple</option><option value="compound">Compuesto</option>
        </select>
      </div>
    </div>
    {#if editErr}<p class="text-sm text-destructive" role="alert">{editErr}</p>{/if}
  </div>
  <DialogFooter>
    <Button variant="outline" onclick={() => (showEdit = false)}>{i18n.t('common.cancel')}</Button>
    <Button onclick={saveEdit}>{i18n.t('common.save')}</Button>
  </DialogFooter>
</Dialog>

{#if confirmDel}
  <ConfirmSheet bind:open={() => confirmDel, (v) => confirmDel = v} title={i18n.t('ui.deleteLoan')} message={i18n.t('ui.confirmDeleteLoan')} confirmLabel={i18n.t('common.delete')} danger onConfirm={doDelete} onCancel={() => (confirmDel = false)} />
{/if}

{#if confirmPay && pendingAction}
  <ConfirmSheet bind:open={() => confirmPay, (v) => confirmPay = v} title={pendingAction.type === 'cascade' ? i18n.t('ui.restructure') : i18n.t('common.pay')} message={`${i18n.t('ui.confirmPayment')} $${pendingAction.amount.toFixed(2)}?`} confirmLabel={i18n.t('common.pay')} onConfirm={executeAction} onCancel={() => { confirmPay = false; pendingAction = null; }} />
{/if}

<Dialog bind:open={showEditInstallment}>
  <DialogHeader><DialogTitle>Editar cuota #{editingInstallment?.number}</DialogTitle></DialogHeader>
  <div class="space-y-4">
    <div class="space-y-2">
      <Label>Monto de la cuota</Label>
      <Input bind:value={installmentForm.amount} inputmode="decimal" />
    </div>
    <div class="space-y-2">
      <Label>Fecha de vencimiento</Label>
      <div class="grid grid-cols-3 gap-2">
        <div><Label class="text-xs">DD</Label><Input bind:value={instDay} placeholder="DD" maxlength="2" /></div>
        <div><Label class="text-xs">MM</Label><Input bind:value={instMonth} placeholder="MM" maxlength="2" /></div>
        <div><Label class="text-xs">AAAA</Label><Input bind:value={instYear} placeholder={i18n.t('ui.yearShort')} maxlength="4" /></div>
      </div>
    </div>
    <div class="space-y-2">
      <Label>Monto pagado</Label>
      <Input bind:value={installmentForm.paid_amount} inputmode="decimal" />
    </div>
    <div class="space-y-2">
      <Label>Fecha de pago (opcional)</Label>
      <div class="grid grid-cols-3 gap-2">
        <div><Label class="text-xs">DD</Label><Input bind:value={instPaidDay} placeholder="DD" maxlength="2" /></div>
        <div><Label class="text-xs">MM</Label><Input bind:value={instPaidMonth} placeholder="MM" maxlength="2" /></div>
        <div><Label class="text-xs">AAAA</Label><Input bind:value={instPaidYear} placeholder={i18n.t('ui.yearShort')} maxlength="4" /></div>
      </div>
    </div>
    {#if instErr}<p class="text-sm text-destructive" role="alert">{instErr}</p>{/if}
  </div>
  <DialogFooter>
    <Button variant="outline" onclick={() => (showEditInstallment = false)}>{i18n.t('common.cancel')}</Button>
    <Button onclick={saveInstallment}>{i18n.t('common.save')}</Button>
  </DialogFooter>
</Dialog>

<Dialog bind:open={showEditPayment}>
  <DialogHeader><DialogTitle>Editar pago</DialogTitle></DialogHeader>
  <div class="space-y-4">
    <div class="space-y-2"><Label>{i18n.t('ui.amountLabel')}</Label><Input bind:value={paymentAmount} inputmode="decimal" /></div>
    <div class="space-y-2"><Label>{i18n.t('loans.paymentDate')}</Label><Input bind:value={paymentDate} placeholder="DD/MM/YYYY" /></div>
    {#if paymentErr}<p class="text-sm text-destructive" role="alert">{paymentErr}</p>{/if}
  </div>
  <DialogFooter>
    <Button variant="outline" onclick={() => (showEditPayment = false)}>{i18n.t('common.cancel')}</Button>
    <Button onclick={savePayment}>{i18n.t('common.save')}</Button>
  </DialogFooter>
</Dialog>
