function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);

    const { entries, participants } = payload;
    if (!entries || !Array.isArray(entries)) {
      return ContentService.createTextOutput(JSON.stringify({ success: false, error: 'No entries provided' })).setMimeType(ContentService.MimeType.JSON);
    }

    // Get the active spreadsheet and append
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Calculate basics for the summary
    let totalIncome = 0;
    let totalOutcome = 0;

    // Append each entry individually
    entries.forEach(entry => {
      // Structure: Date, Type, Category, Description, Amount, PaidBy, Split
      sheet.appendRow([
        entry.date,
        entry.type,
        entry.category,
        entry.description,
        entry.amount,
        entry.paidBy,
        entry.split
      ]);

      if (entry.type === 'Income') totalIncome += Number(entry.amount);
      if (entry.type === 'Outcome') totalOutcome += Number(entry.amount);
    });

    const netAmount = totalIncome - totalOutcome;

    // Append Summary Row
    sheet.appendRow(['---', '---', '---', '---', '---', '---', '---']);
    sheet.appendRow([
      'MONTH SUMMARY',
      'Net Amount',
      netAmount.toFixed(2),
      '---',
      '---',
      '---',
      '---'
    ]);

    // Append Waterfall breakdown
    if (participants && Array.isArray(participants)) {
      participants.forEach(p => {
        const theirShare = netAmount * (p.share / 100);
        sheet.appendRow([
          'PARTICIPANT WATERFALL',
          p.name,
          `${p.share}%`,
          theirShare.toFixed(2),
          '---',
          '---',
          '---'
        ]);
      });
    }
    
    // Add empty space for visual separation
    sheet.appendRow([' ', ' ', ' ', ' ', ' ', ' ', ' ']);

    return ContentService.createTextOutput(JSON.stringify({ success: true, count: entries.length })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.message })).setMimeType(ContentService.MimeType.JSON);
  }
}

// Function to initialize logic if deployed from zero.
function setupSheet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  // Append headers
  if(sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Date',
      'Type',
      'Category',
      'Description',
      'Amount',
      'Paid By',
      'Split / Ref'
    ]);
    sheet.getRange(1, 1, 1, 7).setFontWeight('bold');
  }
}
