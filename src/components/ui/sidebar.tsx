'use client'

import { Brain, Globe, FileSpreadsheet } from 'lucide-react'

interface SidebarProps {
  onDragStart: (event: React.DragEvent, nodeType: string) => void
}

export function Sidebar({ onDragStart }: SidebarProps) {
  return (
    <div className="bg-gray-100 border-r border-gray-300 p-4 min-w-[200px]">
      <h2 className="text-lg font-semibold mb-4">Nodes</h2>
      <div className="space-y-2">
        <div
          draggable
          onDragStart={(event) => onDragStart(event, 'firecrawl')}
          className="flex items-center gap-2 p-3 bg-white border border-gray-300 rounded cursor-move hover:bg-gray-50 transition-colors"
        >
          <Globe className="h-5 w-5 text-blue-600" />
          <span className="text-sm font-medium">Firecrawl</span>
        </div>
        <div
          draggable
          onDragStart={(event) => onDragStart(event, 'openai')}
          className="flex items-center gap-2 p-3 bg-white border border-gray-300 rounded cursor-move hover:bg-gray-50 transition-colors"
        >
          <Brain className="h-5 w-5 text-blue-600" />
          <span className="text-sm font-medium">OpenAI</span>
        </div>
        <div
          draggable
          onDragStart={(event) => onDragStart(event, 'googlesheets')}
          className="flex items-center gap-2 p-3 bg-white border border-gray-300 rounded cursor-move hover:bg-gray-50 transition-colors"
        >
          <FileSpreadsheet className="h-5 w-5 text-green-600" />
          <span className="text-sm font-medium">Google Sheets</span>
        </div>
      </div>
    </div>
  )
}
