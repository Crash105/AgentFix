import { NextRequest, NextResponse } from 'next/server'
import { google } from 'googleapis'

export async function POST(request: NextRequest) {
  try {
    const requestBody = await request.json()
    const { spreadsheetId, sheet, range, writeMethod = 'read', data } = requestBody

    if (!spreadsheetId) {
      return NextResponse.json(
        { error: 'Spreadsheet ID is required' },
        { status: 400 }
      )
    }

    // Check if Google credentials are configured
    if (!process.env.GOOGLESHEETS_CLIENT_EMAIL || !process.env.GOOGLESHEETS_PRIVATE_KEY) {
      return NextResponse.json(
        { error: 'Google Sheets credentials not configured' },
        { status: 500 }
      )
    }

    // Set up Google Sheets API with service account authentication
    const privateKey = process.env.GOOGLESHEETS_PRIVATE_KEY!.replace(/\\n/g, '\n').trim()
    
    // Debug: Check if private key format is correct
    console.log('Private key check:', {
      startsWith: privateKey.startsWith('-----BEGIN'),
      endsWith: privateKey.endsWith('-----'),
      containsNewlines: privateKey.includes('\n'),
      keyLength: privateKey.length
    })
    
    const auth = new google.auth.JWT({
      email: process.env.GOOGLESHEETS_CLIENT_EMAIL,
      key: privateKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    })

    const sheets = google.sheets({ version: 'v4', auth })

    const rangeNotation = (sheet && sheet.trim() !== 'Sheet1')
      ? `${sheet.trim()}!${range}`
      : range

    let result

    switch (writeMethod) {
      case 'read':
        const readResponse = await sheets.spreadsheets.values.get({
          spreadsheetId,
          range: rangeNotation,
        })

        result = {
          values: readResponse.data.values || [],
          message: `Successfully read ${readResponse.data.values?.length || 0} rows`
        }
        break

      case 'update':
      case 'append':
        if (!data) {
          return NextResponse.json(
            { error: 'Data is required for this operation' },
            { status: 400 }
          )
        }

        // Format data as 2D array (array of rows)
        console.log('Received data:', JSON.stringify(data, null, 2), 'Type:', typeof data, 'Is array:', Array.isArray(data))
        
        let values: any[][]
        
        if (Array.isArray(data)) {
          // Check if this is already a 2D array (all elements are arrays)
          if (data.length > 0 && Array.isArray(data[0])) {
            // Already 2D array
            values = data as any[][]
          } else {
            // Single row (1D array), wrap it to make it 2D
            values = [data]
          }
        } else {
          // Single value, wrap it twice
          values = [[data]]
        }
        
        console.log('Formatted values:', JSON.stringify(values, null, 2))

        if (writeMethod === 'update') {
          await sheets.spreadsheets.values.update({
            spreadsheetId,
            range: rangeNotation,
            valueInputOption: 'RAW',
            requestBody: { values },
          })
          result = { message: 'Successfully updated spreadsheet' }
        } else {
          const appendResponse = await sheets.spreadsheets.values.append({
            spreadsheetId,
            range: rangeNotation,
            valueInputOption: 'RAW',
            requestBody: { values },
          })
          result = { message: 'Successfully appended data to spreadsheet' }
          console.log('Append response:', appendResponse.data)
        }
        break

      default:
        return NextResponse.json(
          { error: 'Invalid write method' },
          { status: 400 }
        )
    }

    return NextResponse.json(result)

  } catch (error) {
    console.error('Google Sheets API error:', error)
    
    let errorMessage = 'Internal server error'
    
    if (error && typeof error === 'object' && 'response' in error) {
      const apiError = error as any
      const details = apiError.response?.data?.error
      if (details) {
        console.error('Google API error details:', details)
        errorMessage = details.message || errorMessage
      }
    } else if (error instanceof Error) {
      errorMessage = error.message
      
      // Handle OpenSSL decoder errors (private key format issues)
      if (errorMessage.includes('ERR_OSSL') || errorMessage.includes('DECODER routines')) {
        errorMessage = 'Invalid private key format. Please ensure your private key is correctly formatted in the .env file. The key should include the BEGIN and END markers.'
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
