import type { PaymentMethod } from './types';

export const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; description: string }[] = [
  {
    value:       'PAYPHONE',
    label:       'Payphone',
    description: 'Pago con tarjeta de crédito/débito. Recargo del 6%.',
  },
  {
    value:       'TRANSFERENCIA',
    label:       'Transferencia bancaria',
    description: 'Te enviamos los datos por WhatsApp/email.',
  },
  {
    value:       'EFECTIVO',
    label:       'Efectivo',
    description: 'Solo para retiro en tienda.',
  },
];

// Constantes de negocio
export const PAYPHONE_SURCHARGE_PERCENTAGE = 6;
export const PAYPHONE_SURCHARGE_MESSAGE = 'Recargo del 6% por pago con tarjeta';
export const ESTIMATED_SHIPPING = 3;

/** Cuentas para pagar por transferencia. Se muestran en la confirmación del pedido. */
export interface BankAccount {
  id: 'pichincha' | 'produbanco' | 'guayaquil';
  name: string;
  rows: [label: string, value: string][];
}

export const BANK_ACCOUNTS: BankAccount[] = [
  {
    id: 'pichincha',
    name: 'Banco Pichincha',
    rows: [
      ['Tipo de cuenta', 'Cuenta de ahorros'],
      ['N.º de cuenta', '2213099079'],
      ['Titular', 'Jean Philippe Wong'],
      ['Cédula', '0951454917'],
    ],
  },
  {
    id: 'produbanco',
    name: 'Produbanco',
    rows: [
      ['Tipo de cuenta', 'Cuenta de ahorros'],
      ['N.º de cuenta', '20009323889'],
      ['Titular', 'Wong Diaz Jean Philippe'],
      ['RUC / Identificación', '0951454917'],
    ],
  },
  {
    id: 'guayaquil',
    name: 'Banco Guayaquil',
    rows: [
      ['Tipo de cuenta', 'Cuenta de ahorros'],
      ['N.º de cuenta', '0060453629'],
      ['CI', '0951454917'],
    ],
  },
];

/** Contacto para enviar el comprobante. */
export const TRANSFER_CONTACT = {
  email: 'contacto@livibags.com',
  whatsappUrl: 'https://wa.me/593959010268',
  whatsappLabel: '+593 95 901 0268',
};
