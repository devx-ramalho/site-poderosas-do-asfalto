(function () {
  const pad2 = (n) => String(n).padStart(2, '0');
  const emv = (id, val) => `${id}${pad2(val.length)}${val}`;

  const sanitizeAscii = (str, maxLen) =>
    String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9 ]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase()
      .slice(0, maxLen);

  const sanitizeTxid = (str) =>
    String(str || '')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 25) || '***';

  const crc16 = (payload) => {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let bit = 0; bit < 8; bit++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  };

  const buildPixPayload = ({ chave, nomeRecebedor, cidade, valor, txid }) => {
    const cleanKey = String(chave || '').trim();
    const numericValue = Number(valor || 0);
    if (!cleanKey || numericValue <= 0) {
      throw new Error('Chave Pix ou valor inválido.');
    }

    const gui = emv('00', 'br.gov.bcb.pix');
    const keyField = emv('01', cleanKey);
    const merchantAccount = emv('26', gui + keyField);

    const amountField = emv('54', numericValue.toFixed(2));
    const merchantName = emv('59', sanitizeAscii(nomeRecebedor, 25) || 'PODEROSAS DO ASFALTO');
    const merchantCity = emv('60', sanitizeAscii(cidade, 15) || 'SAO VICENTE');
    const additionalData = emv('62', emv('05', sanitizeTxid(txid)));

    const withoutCrc =
      emv('00', '01') +
      merchantAccount +
      emv('52', '0000') +
      emv('53', '986') +
      amountField +
      emv('58', 'BR') +
      merchantName +
      merchantCity +
      additionalData +
      '6304';

    return withoutCrc + crc16(withoutCrc);
  };

  window.PoderosasPix = { buildPixPayload, crc16 };
})();