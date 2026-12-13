export function pesos(value: string | number) {
  const amount = typeof value === 'number' ? value : Number(value);
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount);
}

export function percent(value: string | number) {
  return `${Number(value).toLocaleString('en-PH', { maximumFractionDigits: 2 })}%`;
}

export function methodLabel(method: string) {
  if (method === 'reducing_balance') return 'Reducing balance';
  if (method === 'flat') return 'Flat';
  return method;
}

export function frequencyLabel(frequency: string) {
  if (frequency === 'monthly') return 'Monthly';
  if (frequency === 'semimonthly') return 'Semi-monthly';
  if (frequency === 'weekly') return 'Weekly';
  return frequency;
}

export function kindLabel(kind: string) {
  const labels: Record<string, string> = {
    installment: 'Installment',
    late: 'Late payment',
    additional_principal: 'Additional principal',
    advance: 'Advance payment',
    settlement: 'Payoff',
    reversal: 'Reversal',
  };
  return labels[kind] || kind;
}

export function todayIso() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addMonthsIso(iso: string, count: number) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1 + count, 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, last));
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
