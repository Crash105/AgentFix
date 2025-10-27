'use client'

import { useState, useCallback, useEffect } from 'react'
import { Handle, Position, NodeProps, useNodeConnections, useNodesData, useReactFlow } from '@xyflow/react'
import { Card, CardContent, CardHeader, CardTitle } from '../card'
import { Button } from '../button'
import { Input } from '../input'
import { Label } from '../label'
import { Progress } from '../progress'
import { Brain, X } from 'lucide-react'

export interface OpenAINodeData {
  prompt: string
  markdown: string
  isLoading: boolean
  error?: string
  connectedInputs: Record<string, string>
  model?: string
  strictJson?: boolean
}

const PROMPT_INPUT_HANDLE_ID = 'prompt-input'

export function OpenAINode({ data, id }: NodeProps) {
  const nodeData = data as unknown as OpenAINodeData
  const [prompt, setPrompt] = useState(nodeData?.prompt || '')
  const [markdown, setMarkdown] = useState(nodeData?.markdown || '')
  const [isLoading, setIsLoading] = useState(nodeData?.isLoading || false)
  const [error, setError] = useState(nodeData?.error || '')
  const [model, setModel] = useState(nodeData?.model || 'gpt-4-turbo')
  const [strictJson, setStrictJson] = useState(nodeData?.strictJson || false)
  const { updateNodeData, deleteElements } = useReactFlow()
  
  // Get connections to this node's target handles
  const connections = useNodeConnections({
    handleType: 'target',
    handleId: PROMPT_INPUT_HANDLE_ID,
  })

  // Get data from the source node (if connected)
  const sourceNodeData = useNodesData(connections?.[0]?.source)

  // Get markdown from source node
  const sourceMarkdown = (sourceNodeData?.data as any)?.markdown as string | undefined

  // Debug logging
  useEffect(() => {
    console.log('OpenAI Node Debug:', {
      nodeId: id,
      handleId: PROMPT_INPUT_HANDLE_ID,
      connections,
      sourceNodeId: connections?.[0]?.source,
      sourceNodeData,
      sourceMarkdown,
      hasMarkdown: !!sourceMarkdown,
      connectionsLength: connections?.length
    })
  }, [id, connections, sourceNodeData, sourceMarkdown])
  

  const handleOpenAI = useCallback(async () => {
    if (!prompt.trim()) {
      setError('Please enter a valid prompt')
      return
    }

    setIsLoading(true)
    setError('')
    setMarkdown('')

    // Combine prompt with reference data if available
    let fullPrompt = prompt.trim()
    if (sourceMarkdown && typeof sourceMarkdown === 'string' && sourceMarkdown.length > 0) {
      fullPrompt = `Reference data:\n${sourceMarkdown}\n\nPrompt: ${prompt.trim()}`
    }

    try {
      const response = await fetch('/api/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: fullPrompt, model, strictJson }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      
      if (result.error) {
        throw new Error(result.error)
      }

      const output = result.markdown || ''
      setMarkdown(output)
      updateNodeData(id, { markdown: output })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process prompt')
    } finally {
      setIsLoading(false)
    }
    }, [prompt, sourceMarkdown, model, strictJson, id, updateNodeData])

  const handleDelete = useCallback(() => {
    deleteElements({ nodes: [{ id }] })
  }, [id, deleteElements])

  return (
    <Card className="w-80 bg-white shadow-lg border- border-black">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Brain className="h-4 w-4 text-blue-600" />
            OpenAI Node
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

        {/* Model Selector */}
        <div className="space-y-2">
          <Label htmlFor="model" className="text-xs font-medium">
            Model
          </Label>
          <select
            id="model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full text-xs border border-gray-300 rounded-md px-2 py-1 bg-white"
            disabled={isLoading}
          >
            <option value="gpt-4-turbo">gpt-4-turbo</option>
            <option value="gpt-4o">gpt-4o</option>
            <option value="gpt-4-0613">gpt-4-0613</option>
            <option value="gpt-3.5-turbo-1106">gpt-3.5-turbo-1106</option>
          </select>
        </div>

        {/* Strict JSON Option */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="strictJson"
            checked={strictJson}
            onChange={(e) => setStrictJson(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            disabled={isLoading}
          />
          <Label htmlFor="strictJson" className="text-xs font-medium cursor-pointer">
            Strict JSON
          </Label>
        </div>

        {/* Prompt Input */}
        <div className="space-y-2">
          <Label htmlFor="prompt" className="text-xs font-medium">
            Enter a prompt
          </Label>
          <div className="flex gap-2">
            <Input
              id="prompt"
              type="text"
              placeholder="Enter a prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="text-xs"
              disabled={isLoading}
            />
            <Button
              onClick={handleOpenAI}
              disabled={isLoading || !prompt.trim()}
              size="sm"
              className="px-3"
            >
              <Brain className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              Prompting...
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
          id={PROMPT_INPUT_HANDLE_ID}
          style={{ top: 60 }}
        />
        <Handle
          type="source"
          position={Position.Right}
          id="markdown-output"
          style={{ top: 60 }}
        />
      </CardContent>
    </Card>
  )
}
