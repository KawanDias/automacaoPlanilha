const SPREADSHEET_ID = '1VSaB4jM4MUS7i69u9g8lAcJGMuGVnERkyQEbxBjk1w0';
const SHEET_NAME = 'Confirmacoes';
const HEADERS = [
  'Atualizado em',
  'Família/cor',
  'Nome completo',
  'Faixa etária',
  'Idade',
  'Presença individual',
  'Status do grupo',
  'Observações',
];

// Prazo válido até o fim do dia 10/12/2026, no horário de Brasília.
const RSVP_DEADLINE_ISO = '2026-12-10T23:59:59-03:00';

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('Corpo da solicitação vazio.');
    }

    const payload = JSON.parse(e.postData.contents);
    const response = recordRsvp_(payload);
    return jsonResponse_({ ok: true, message: 'Confirmação registrada.', ...response });
  } catch (error) {
    const message = error && error.message ? error.message : 'Erro inesperado.';
    return jsonResponse_({ ok: false, message: message });
  }
}

function recordRsvp_(payload) {
  validatePayload_(payload);
  if (RSVP_DEADLINE_ISO) {
    const deadline = Date.parse(RSVP_DEADLINE_ISO);
    if (isNaN(deadline)) {
      throw new Error('A data limite do Apps Script está configurada incorretamente.');
    }
    if (Date.now() > deadline) {
      throw new Error('O prazo para confirmação foi encerrado.');
    }
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    throw new Error('O sistema está ocupado. Tente novamente em alguns instantes.');
  }

  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = getOrCreateSheet_(spreadsheet);
    const rows = sheet.getDataRange().getValues();
    const existingRows = new Map();

    for (let index = 1; index < rows.length; index += 1) {
      const family = normalize_(rows[index][1]);
      const name = normalize_(rows[index][2]);
      if (family && name) {
        existingRows.set(family + '|' + name, index + 1);
      }
    }

    const timestamp = new Date(payload.timestamp);
    const updates = [];
    const additions = [];
    payload.participantes.forEach(function (person) {
      const key = normalize_(payload.familiaCor) + '|' + normalize_(person.nome);
      const values = [
        timestamp,
        payload.familiaCor,
        person.nome,
        person.tipo,
        person.tipo === 'Criança' ? person.idade : '',
        person.status,
        payload.status,
        payload.observacoes || '',
      ];
      const rowNumber = existingRows.get(key);
      if (rowNumber) {
        updates.push({ row: rowNumber, values: values });
      } else {
        additions.push(values);
      }
    });

    updates.forEach(function (update) {
      sheet.getRange(update.row, 1, 1, HEADERS.length).setValues([update.values]);
    });
    if (additions.length > 0) {
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, additions.length, HEADERS.length).setValues(additions);
    }
    return { participantesRegistrados: payload.participantes.length };
  } finally {
    lock.releaseLock();
  }
}

function validatePayload_(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Dados da confirmação inválidos.');
  }
  if (typeof payload.familiaCor !== 'string' || !payload.familiaCor.trim()) {
    throw new Error('Selecione uma família ou grupo.');
  }
  if (!payload.timestamp || isNaN(Date.parse(payload.timestamp))) {
    throw new Error('Data e hora da confirmação inválidas.');
  }
  if (!Array.isArray(payload.participantes) || payload.participantes.length === 0) {
    throw new Error('Informe pelo menos um participante.');
  }
  if (typeof payload.observacoes !== 'string' || payload.observacoes.length > 1000) {
    throw new Error('As observações devem ter no máximo 1000 caracteres.');
  }

  const validStatuses = ['Confirmado', 'Não poderei comparecer'];
  const uniqueNames = {};
  payload.participantes.forEach(function (person) {
    if (!person || typeof person.nome !== 'string' || person.nome.trim().split(/\s+/).length < 2) {
      throw new Error('Informe o nome completo de cada participante.');
    }
    if (validStatuses.indexOf(person.status) === -1) {
      throw new Error('Selecione a presença individual de cada participante.');
    }
    if (person.tipo !== 'Adulto' && person.tipo !== 'Criança') {
      throw new Error('Faixa etária inválida.');
    }
    if (person.tipo === 'Criança' && (!Number.isInteger(person.idade) || person.idade < 0 || person.idade > 17)) {
      throw new Error('Informe a idade da criança entre 0 e 17 anos.');
    }
    const nameKey = normalize_(person.nome);
    if (uniqueNames[nameKey]) {
      throw new Error('Há nomes repetidos entre os participantes.');
    }
    uniqueNames[nameKey] = true;
  });
}

function getOrCreateSheet_(spreadsheet) {
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }
  const firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const isBlank = firstRow.every(function (value) {
    return value === '';
  });
  if (isBlank) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  } else if (HEADERS.some(function (header, index) {
    return firstRow[index] !== header;
  })) {
    throw new Error('A aba "' + SHEET_NAME + '" já existe com cabeçalhos diferentes.');
  }
  return sheet;
}

function normalize_(value) {
  return String(value || '').trim().toLocaleLowerCase();
}

function jsonResponse_(body) {
  return ContentService
    .createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
