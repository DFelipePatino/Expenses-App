import { Transaction } from '../types';

// Replace with your Google Apps Script Web App URL
// See instructions below for setting this up in your Google Sheet
const SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';

/*
  === GOOGLE SHEETS APPS SCRIPT SETUP ===
  1. Open your Google Sheet.
  2. Go to Extensions > Apps Script.
  3. Paste the following code:

  function doPost(e) {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);
    
    var transactions = Array.isArray(data) ? data : [data];
    
    // Add headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["ID", "Date", "Description", "Amount", "Category", "Paid By", "Split With"]);
    }
    
    transactions.forEach(function(tx) {
      sheet.appendRow([
        tx.id,
        tx.date,
        tx.description,
        tx.amount,
        tx.category,
        tx.paidBy,
        tx.splitWith
      ]);
    });
    
    return ContentService.createTextOutput(JSON.stringify({ status: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  4. Click Deploy > New deployment.
  5. Select type 'Web app'.
  6. Execute as: 'Me'.
  7. Who has access: 'Anyone'.
  8. Deploy and copy the Web App URL and paste it into SCRIPT_URL above.
*/

export const syncTransactionsToSheet = async (transactions: Transaction[]) => {
  if (transactions.length === 0) return true;
  
  try {
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(transactions),
    });
    
    const result = await response.json();
    return result.status === 'success';
  } catch (error) {
    console.error('Failed to sync to sheets:', error);
    // If the SCRIPT_URL is not configured, we'll gracefully throw an error
    return false;
  }
};
