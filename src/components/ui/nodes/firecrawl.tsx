'use client'

import { useState, useCallback, useEffect } from 'react'
import { Handle, Position, NodeProps, Node, useReactFlow } from '@xyflow/react'
import { Card, CardContent, CardHeader, CardTitle } from '../card'
import { Button } from '../button'
import { Input } from '../input'
import { Label } from '../label'
import { Progress } from '../progress'
import { Globe, X } from 'lucide-react'

export interface FirecrawlNodeData {
  url: string
  markdown: string
  isLoading: boolean
  error?: string
  
}

export function FirecrawlNode({ data, id }: NodeProps) {
  const nodeData = data as unknown as FirecrawlNodeData
  const [url, setUrl] = useState(nodeData?.url || '')
  const [markdown, setMarkdown] = useState(nodeData?.markdown || '')
  const [isLoading, setIsLoading] = useState(nodeData?.isLoading || false)
  const [error, setError] = useState(nodeData?.error || '')
  const { updateNodeData, deleteElements } = useReactFlow();

  const handleCrawl = useCallback(async () => {
    if (!url.trim()) {
      setError('Please enter a valid URL')
      return
    }

    setIsLoading(true)
    setError('')
    setMarkdown('')

    try {
      const response = await fetch('/api/firecrawl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: url.trim() }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      
      if (result.error) {
        throw new Error(result.error)
      }

      const markdownResult = result.markdown || ''
      setMarkdown(markdownResult)
      updateNodeData(id, { markdown: markdownResult });
      updateNodeData(id, { url: url.trim() });

      
      // Propagate markdown to connected target nodes
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to crawl URL')
    } finally {
      setIsLoading(false)
    }
  }, [url, updateNodeData, id])

  const handleDelete = useCallback(() => {
    deleteElements({ nodes: [{ id }] })
  }, [id, deleteElements])

  return (
    <Card className="w-80 bg-white shadow-lg border border-black">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Globe className="h-4 w-4 text-blue-600" />
            Firecrawl Node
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
        {/* URL Input */}
        <div className="space-y-2">
          <Label htmlFor="url" className="text-xs font-medium">
            URL
          </Label>
          <div className="flex gap-2">
            <Input
              id="url"
              type="url"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="text-xs"
              disabled={isLoading}
            />
            <Button
              onClick={handleCrawl}
              disabled={isLoading || !url.trim()}
              size="sm"
              className="px-3"
            >
              <Globe className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              Crawling website...
            </div>
           
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200">
            {error}
          </div>
        )}

        {/* Markdown Output */}
        {markdown && (
          <div className="space-y-2">
            <Label className="text-xs font-medium">Markdown Output</Label>
            <div className="max-h-40 overflow-y-auto bg-gray-50 p-2 rounded border text-xs font-mono whitespace-pre-wrap">
              {markdown.length > 500 ? `${markdown.substring(0, 500)}...` : markdown}
            </div>
          </div>
        )}

        {/* Handles */}
        <Handle
          type="target"
          position={Position.Left}
         
          style={{ top: 60 }}
          
        />
        <Handle
          type="source"
          position={Position.Right}
         
          style={{ top: 60 }}
          
        />
      </CardContent>
    </Card>
  )
}
