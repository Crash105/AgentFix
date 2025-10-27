"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  ReactFlow,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type NodeChange,
  type EdgeChange,
  type Connection,
  type Node,
  type Edge,
  Background,
  Controls,
} from "@xyflow/react";
import { FirecrawlNode } from "../components/ui/nodes/firecrawl";
import { OpenAINode } from "../components/ui/nodes/openai";
import { GoogleSheetsNode } from "../components/ui/nodes/googlesheets";
import { Sidebar } from "../components/ui/sidebar";

import "@xyflow/react/dist/style.css";

const nodeTypes = {
  firecrawl: FirecrawlNode,
  openai: OpenAINode,
  googlesheets: GoogleSheetsNode
};

const initialNodes: Node[] = [];
const initialEdges: Edge[] = [];

export default function App() {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) =>
      setNodes(nodesSnapshot => applyNodeChanges(changes, nodesSnapshot)),
    []
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      setEdges(edgesSnapshot => applyEdgeChanges(changes, edgesSnapshot)),
    []
  );
  const onConnect = useCallback(
    (params: Connection) => setEdges(edgesSnapshot => addEdge(params, edgesSnapshot)),
    []
  );

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');

      if (typeof type === 'undefined' || !type) {
        return;
      }

      const position = reactFlowInstance?.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode: Node = {
        id: `${type}-${Date.now()}`,
        type,
        position: position || { x: 0, y: 0 },
        data: 
          type === 'firecrawl' 
            ? { url: '', markdown: '', isLoading: false }
            : type === 'googlesheets'
            ? { spreadsheetId: '', sheet: 'Sheet1', range: 'A1', writeMethod: 'read', isLoading: false }
            : { prompt: '', markdown: '', isLoading: false, model: 'gpt-4-turbo', connectedInputs: {} },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance]
  );

  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      // When nodes are deleted, also delete connected edges
      setEdges((edgesSnapshot) =>
        edgesSnapshot.filter(
          (edge) =>
            !deleted.some((node) => node.id === edge.source || node.id === edge.target)
        )
      );
      setNodes((nodesSnapshot) => nodesSnapshot.filter((node) => !deleted.some((d) => d.id === node.id)));
    },
    []
  );

  // Handle keyboard delete
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't delete nodes if user is typing in an input, textarea, or other editable element
      const target = event.target as HTMLElement;
      const isInputElement = target.tagName === 'INPUT' || 
                            target.tagName === 'TEXTAREA' || 
                            target.isContentEditable;
      
      if ((event.key === 'Delete' || event.key === 'Backspace') && reactFlowInstance && !isInputElement) {
        const selectedNodes = nodes.filter((node) => node.selected);
        if (selectedNodes.length > 0) {
          onNodesDelete(selectedNodes);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [nodes, reactFlowInstance, onNodesDelete]);

  return (
    <div style={{ width: "100vw", height: "100vh", display: "flex" }}>
      {/* Sidebar */}
      <Sidebar onDragStart={onDragStart} />

      {/* ReactFlow */}
      <div ref={reactFlowWrapper} style={{ flex: 1 }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onNodesDelete={onNodesDelete}
          onInit={setReactFlowInstance}
          fitView
          deleteKeyCode="Backspace"
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
