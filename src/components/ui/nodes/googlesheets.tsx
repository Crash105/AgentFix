'use client'

import { useState, useCallback, useEffect } from 'react'
import { Handle, Position, NodeProps, useReactFlow, useNodeConnections, useNodesData } from '@xyflow/react'
import { Card, CardContent, CardHeader, CardTitle } from '../card'
import { Button } from '../button'
import { Input } from '../input'
import { Label } from '../label'
import { FileSpreadsheet, X } from 'lucide-react'

export interface GoogleSheetsNodeData {
  spreadsheetId: string
  sheet: string
  range: string
  writeMethod: 'append' | 'update' | 'read'
  isLoading: boolean
  error?: string
  success?: string
  readData?: any[][]
}

const INPUT_HANDLE_ID = 'prompt-input'

export function GoogleSheetsNode({ data, id }: NodeProps) {
  const nodeData = data as unknown as GoogleSheetsNodeData
  const [spreadsheetId, setSpreadsheetId] = useState(nodeData?.spreadsheetId || '')
  const [sheet, setSheet] = useState(nodeData?.sheet || 'Sheet1')
  const [range, setRange] = useState(nodeData?.range || 'A1')
  const [writeMethod, setWriteMethod] = useState<'append' | 'update' | 'read'>(nodeData?.writeMethod || 'read')
  const [isLoading, setIsLoading] = useState(nodeData?.isLoading || false)
  const [error, setError] = useState(nodeData?.error || '')
  const [success, setSuccess] = useState(nodeData?.success || '')
  const [readData, setReadData] = useState<any[][]>(nodeData?.readData || [])
  const { updateNodeData, deleteElements } = useReactFlow()

  // Get connections to this node's target handles
  const connections = useNodeConnections({
    handleType: 'target',
    handleId: INPUT_HANDLE_ID,
  })

  // Get data from the source node (if connected)
  const sourceNodeData = useNodesData(connections?.[0]?.source)

  // Get markdown from source node
  const sourceMarkdown = (sourceNodeData?.data as any)?.markdown as string | undefined

  // Debug logging
  useEffect(() => {
    console.log('Google Sheets Node Debug:', {
      nodeId: id,
      handleId: INPUT_HANDLE_ID,
      connections,
      sourceNodeId: connections?.[0]?.source,
      sourceNodeData,
      sourceMarkdown,
      hasMarkdown: !!sourceMarkdown,
      connectionsLength: connections?.length
    })
  }, [id, connections, sourceNodeData, sourceMarkdown])

  const handleExecute = useCallback(async () => {
    if (!spreadsheetId.trim()) {
      setError('Please enter a spreadsheet ID')
      return
    }

    // For update and append methods, data is required
    if ((writeMethod === 'update' || writeMethod === 'append') && !sourceMarkdown) {
      setError('Please connect a data source for update/append operations')
      return
    }

    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      // Parse JSON if sourceMarkdown contains JSON
      let formattedData = undefined
      
      if (sourceMarkdown && (writeMethod === 'update' || writeMethod === 'append')) {
        try {
          // Try to parse as JSON
          const jsonData = JSON.parse(sourceMarkdown)
          
          // If it's an object, convert to array of values
          if (typeof jsonData === 'object' && !Array.isArray(jsonData)) {
            // Convert object values to strings, handling arrays
            const values = Object.values(jsonData).map(val => {
              // If value is an array, join it with a comma or convert to string
              if (Array.isArray(val)) {
                return val.join(', ')
              }
              return val
            })
            formattedData = [values]
          } else if (Array.isArray(jsonData)) {
            // If already array, check if 2D
            formattedData = Array.isArray(jsonData[0]) ? jsonData : [jsonData]
          } else {
            formattedData = [[sourceMarkdown]]
          }
        } catch {
          // If not JSON, send as-is
          formattedData = [[sourceMarkdown]]
        }
      }
      
      const response = await fetch('/api/googlesheets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          spreadsheetId: spreadsheetId.trim(),
          sheet: sheet.trim() || 'Sheet1',
          range: range.trim(),
          writeMethod,
          data: formattedData,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      
      if (result.error) {
        throw new Error(result.error)
      }

      setSuccess(result.message || 'Operation completed successfully')
      
      // For read operations, store the data and make it available to other nodes
      if (writeMethod === 'read' && result.values) {
        const jsonData = JSON.stringify(result.values, null, 2)
        setReadData(result.values)
        updateNodeData(id, { success: result.message, readData: result.values, markdown: jsonData })
      } else {
        updateNodeData(id, { success: result.message })
      }
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to execute operation')
    } finally {
      setIsLoading(false)
    }
  }, [spreadsheetId, sheet, range, writeMethod, sourceMarkdown, updateNodeData, id])

  const handleDelete = useCallback(() => {
    deleteElements({ nodes: [{ id }] })
  }, [id, deleteElements])

  return (
    <Card className="w-80 bg-white shadow-lg border border-black">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <FileSpreadsheet className="h-4 w-4 text-green-600" />
            Google Sheets Node
          </CardTitle>
          <Button
            onClick={handleDelete}
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Show source data reference */}
        {sourceMarkdown && sourceMarkdown.length > 0 && (
          <div className="space-y-2">
            <Label className="text-xs font-medium text-blue-600">
              Reference from source:
            </Label>
            <div className="max-h-32 overflow-y-auto bg-blue-50 p-2 rounded border border-blue-200 text-xs font-mono whitespace-pre-wrap">
              {sourceMarkdown.length > 300 
                ? `${sourceMarkdown.substring(0, 300)}...` 
                : sourceMarkdown
              }
            </div>
          </div>
        )}

        {/* Spreadsheet ID */}
        <div className="space-y-2">
          <Label htmlFor="spreadsheetId" className="text-xs font-medium">
            Spreadsheet ID
          </Label>
          <Input
            id="spreadsheetId"
            type="text"
            placeholder="Enter spreadsheet ID"
            value={spreadsheetId}
            onChange={(e) => setSpreadsheetId(e.target.value)}
            className="text-xs"
            disabled={isLoading}
          />
        </div>

        {/* Sheet Name */}
        <div className="space-y-2">
          <Label htmlFor="sheet" className="text-xs font-medium">
            Sheet Name
          </Label>
          <Input
            id="sheet"
            type="text"
            placeholder="Sheet1"
            value={sheet}
            onChange={(e) => setSheet(e.target.value)}
            className="text-xs"
            disabled={isLoading}
          />
        </div>

        {/* Range */}
        <div className="space-y-2">
          <Label htmlFor="range" className="text-xs font-medium">
            Range
          </Label>
          <Input
            id="range"
            type="text"
            placeholder="A1:A10 or A:Z"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="text-xs"
            disabled={isLoading}
          />
          <p className="text-xs text-gray-500">
            Examples: A1:A10 (rows), A:Z (columns), A1:B5 (rectangle), 1:10 (all columns, rows 1-10)
          </p>
        </div>

        {/* Write Method */}
        <div className="space-y-2">
          <Label htmlFor="writeMethod" className="text-xs font-medium">
            Method
          </Label>
          <select
            id="writeMethod"
            value={writeMethod}
            onChange={(e) => setWriteMethod(e.target.value as 'append' | 'update' | 'read')}
            className="w-full text-xs border border-gray-300 rounded-md px-2 py-1 bg-white"
            disabled={isLoading}
          >
            <option value="read">Read</option>
            <option value="update">Update</option>
            <option value="append">Append</option>
          </select>
        </div>

        {/* Execute Button */}
        <Button
          onClick={handleExecute}
          disabled={isLoading || !spreadsheetId.trim()}
          className="w-full"
          size="sm"
        >
          {isLoading ? 'Processing...' : writeMethod === 'read' ? 'Read' : writeMethod === 'update' ? 'Update' : 'Append'}
        </Button>

        {/* Success Message */}
        {success && (
          <div className="text-xs text-green-600 bg-green-50 p-2 rounded border border-green-200">
            {success}
          </div>
        )}

        {/* Read Data Display */}
        {readData && readData.length > 0 && (
          <div className="space-y-2">
            <Label className="text-xs font-medium text-green-600">
              Read Data:
            </Label>
            <div className="max-h-40 overflow-y-auto bg-green-50 p-2 rounded border border-green-200 text-xs font-mono whitespace-pre-wrap">
              {JSON.stringify(readData, null, 2).length > 500 
                ? `${JSON.stringify(readData, null, 2).substring(0, 500)}...` 
                : JSON.stringify(readData, null, 2)
              }
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200">
            {error}
          </div>
        )}

        {/* Handles */}
        <Handle
          type="target"
          position={Position.Left}
          id={INPUT_HANDLE_ID}
          style={{ top: 60 }}
        />
        <Handle
          type="source"
          position={Position.Right}
          id="output"
          style={{ top: 60 }}
        />
      </CardContent>
    </Card>
  )
}
