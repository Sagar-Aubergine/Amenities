# 📚 How to Import Books to Firebase

## Overview
The book library system now loads all books from Firebase. No hardcoded book names are used.

## Steps to Import Your Books

### 1. **Prepare Your Excel/CSV File**
- Your file should have these columns:
  - `name` (Required) - Book name
  - `author` (Optional) - Author name
  - `category` (Optional) - Book category
  - `description` (Optional) - Book description
  - `copies` (Optional) - Total number of copies (default: 1)
  - `available` (Optional) - Available copies (default: same as copies)

### 2. **Open the Import Tool**
- Navigate to: `http://localhost:YOUR_PORT/import-books.html`
- Or open the file directly in your browser

### 3. **Upload Your Excel/CSV File**
1. Click the upload area or drag & drop your file
2. Select your Excel (.xlsx) or CSV (.csv) file with book data
3. Click "Upload Books to Firebase"
4. Wait for the upload to complete

### 4. **Verify Import**
- Open the employee portal
- Go to "Request Book" section
- The book dropdown should now show your imported books

## Example Excel Format

| name | author | category | description | copies | available |
|------|--------|----------|-------------|--------|-----------|
| Clean Code | Robert C. Martin | Technical | A Handbook of Agile Software | 3 | 2 |
| The Alchemist | Paulo Coelho | Fiction | A philosophical journey | 2 | 2 |
| Atomic Habits | James Clear | Self-Help | Tiny Changes, Remarkable Results | 4 | 3 |

## Example CSV Format

```csv
name,author,category,description,copies,available
Clean Code,Robert C. Martin,Technical,A Handbook of Agile Software,3,2
The Alchemist,Paulo Coelho,Fiction,A philosophical journey,2,2
Atomic Habits,James Clear,Self-Help,Tiny Changes Remarkable Results,4,3
```

## Features

✅ **No Hardcoded Names** - All books are imported from your file
✅ **Firebase Storage** - All books are stored in Firebase Firestore
✅ **Auto-Fill** - When an employee selects a book, author and category auto-fill
✅ **Dropdown Selection** - Simple dropdown interface for employees to select one book
✅ **Real-time Sync** - Books are synced across all instances in real-time

## Troubleshooting

### Issue: Upload fails
- ✓ Check that your file has the correct format
- ✓ Ensure column names are spelled correctly
- ✓ Check that the file is not corrupted

### Issue: Books don't appear in dropdown
- ✓ Refresh the employee portal page
- ✓ Check browser console for errors (F12)
- ✓ Verify books were uploaded successfully in the import tool

### Issue: Firebase connection error
- ✓ Check your internet connection
- ✓ Verify Firebase project is configured correctly
- ✓ Check browser console for detailed errors

## Support

For more help, check the browser console (F12) for detailed error messages.

---

**Note:** The import tool will clear all existing books before adding new ones. Make sure you have the complete list of books you want to use before importing.
