import React, { useState, useMemo, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, Maximize2, Search, BookOpen } from 'lucide-react';
import { Modal } from './Modal';
import type { Note } from '../types';
import { 
  buildKnowledgeGraph, 
  findRelatedTopics,
  type TopicNode,
  type KnowledgeGraph as KnowledgeGraphType 
} from '../utils/studyFeatures';
import { ACADEMIC_CATEGORIES, type CategoryName } from '../utils/topicDetection';

interface KnowledgeGraphProps {
  isOpen: boolean;
  onClose: () => void;
  notes: Note[];
  onNoteClick: (note: Note) => void;
}

/**
 * Force-directed graph layout simulation
 * Uses simple spring physics for positioning nodes
 */
function useForceLayout(
  nodes: TopicNode[], 
  edges: { source: string; target: string; weight: number }[],
  width: number,
  height: number
) {
  return useMemo(() => {
    if (nodes.length === 0) return [];

    // Initialize positions randomly in a circle
    const positions = new Map<string, { x: number; y: number; vx: number; vy: number }>();
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.35;

    nodes.forEach((node, i) => {
      const angle = (2 * Math.PI * i) / nodes.length;
      positions.set(node.id, {
        x: centerX + radius * Math.cos(angle) + (Math.random() - 0.5) * 50,
        y: centerY + radius * Math.sin(angle) + (Math.random() - 0.5) * 50,
        vx: 0,
        vy: 0,
      });
    });

    // Run simulation
    const iterations = 100;
    const repulsion = 5000;
    const attraction = 0.05;
    const damping = 0.85;
    const minDistance = 60;

    for (let iter = 0; iter < iterations; iter++) {
      // Apply repulsion between all nodes
      nodes.forEach((n1) => {
        const p1 = positions.get(n1.id)!;
        nodes.forEach((n2) => {
          if (n1.id === n2.id) return;
          const p2 = positions.get(n2.id)!;
          
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
          
          if (dist < minDistance * 3) {
            const force = repulsion / (dist * dist);
            p1.vx += (dx / dist) * force * 0.01;
            p1.vy += (dy / dist) * force * 0.01;
          }
        });
      });

      // Apply attraction along edges
      edges.forEach((edge) => {
        const p1 = positions.get(edge.source);
        const p2 = positions.get(edge.target);
        if (!p1 || !p2) return;

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        const force = (dist - minDistance * 2) * attraction * edge.weight;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        
        p1.vx += fx;
        p1.vy += fy;
        p2.vx -= fx;
        p2.vy -= fy;
      });

      // Apply center gravity
      nodes.forEach((node) => {
        const p = positions.get(node.id)!;
        p.vx += (centerX - p.x) * 0.001;
        p.vy += (centerY - p.y) * 0.001;
      });

      // Update positions with damping
      nodes.forEach((node) => {
        const p = positions.get(node.id)!;
        p.vx *= damping;
        p.vy *= damping;
        p.x += p.vx;
        p.y += p.vy;
        
        // Keep in bounds
        p.x = Math.max(50, Math.min(width - 50, p.x));
        p.y = Math.max(50, Math.min(height - 50, p.y));
      });
    }

    return nodes.map(node => ({
      ...node,
      x: positions.get(node.id)!.x,
      y: positions.get(node.id)!.y,
    }));
  }, [nodes, edges, width, height]);
}

export const KnowledgeGraph: React.FC<KnowledgeGraphProps> = ({
  isOpen,
  onClose,
  notes,
  onNoteClick,
}) => {
  const [zoom, setZoom] = useState(1);
  const [selectedNode, setSelectedNode] = useState<TopicNode | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  // Build the knowledge graph
  const graph = useMemo(() => buildKnowledgeGraph(notes), [notes]);

  // Filter nodes based on search
  const filteredNodes = useMemo(() => {
    if (!searchQuery.trim()) return graph.nodes;
    const q = searchQuery.toLowerCase();
    return graph.nodes.filter(n => 
      n.label.toLowerCase().includes(q) ||
      n.category?.toLowerCase().includes(q)
    );
  }, [graph.nodes, searchQuery]);

  // Get related topics for selected node
  const relatedTopics = useMemo(() => {
    if (!selectedNode) return [];
    return findRelatedTopics(graph, selectedNode.id, 2);
  }, [graph, selectedNode]);

  // Calculate layout
  const width = 800;
  const height = 600;
  const positionedNodes = useForceLayout(filteredNodes, graph.edges, width, height);

  // Get color for node based on category
  const getNodeColor = (node: TopicNode): string => {
    if (node.category && ACADEMIC_CATEGORIES[node.category as CategoryName]) {
      const colors: Record<string, string> = {
        'Mathematics': '#3b82f6',
        'Computer Science': '#a855f7',
        'Natural Sciences': '#f97316',
        'Business & Economics': '#eab308',
        'Engineering': '#6b7280',
        'Medicine & Health': '#ef4444',
        'Arts & Design': '#ec4899',
        'Literature & Languages': '#6366f1',
        'Social Sciences': '#22c55e',
        'General Studies': '#64748b',
      };
      return colors[node.category] || '#6366f1';
    }
    return '#6366f1';
  };

  // Handle node click
  const handleNodeClick = useCallback((node: TopicNode) => {
    setSelectedNode(selectedNode?.id === node.id ? null : node);
  }, [selectedNode]);

  // Get notes for a topic
  const getNotesForTopic = useCallback((nodeId: string): Note[] => {
    const node = graph.nodes.find(n => n.id === nodeId);
    if (!node) return [];
    return notes.filter(n => node.noteIds.includes(n.id));
  }, [graph.nodes, notes]);

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full" title="Knowledge Graph">
      <div className="h-full flex">
        {/* Graph area */}
        <div className="flex-1 relative bg-dark-900/50 overflow-hidden">
          {/* Controls */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics..."
                className="pl-10 pr-4 py-2 bg-dark-700/90 border border-white/10 rounded-xl text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent/50 w-64"
              />
            </div>
          </div>

          {/* Zoom controls */}
          <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
            <button
              onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
              className="p-2 bg-dark-700/90 border border-white/10 rounded-lg hover:bg-dark-600 transition-colors"
            >
              <ZoomOut size={16} className="text-white/60" />
            </button>
            <span className="text-sm text-white/40 w-12 text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom(z => Math.min(2, z + 0.1))}
              className="p-2 bg-dark-700/90 border border-white/10 rounded-lg hover:bg-dark-600 transition-colors"
            >
              <ZoomIn size={16} className="text-white/60" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="p-2 bg-dark-700/90 border border-white/10 rounded-lg hover:bg-dark-600 transition-colors"
            >
              <Maximize2 size={16} className="text-white/60" />
            </button>
          </div>

          {/* SVG Graph */}
          <svg 
            width="100%" 
            height="100%" 
            viewBox={`0 0 ${width} ${height}`}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
          >
            {/* Edges */}
            {graph.edges.map((edge, i) => {
              const source = positionedNodes.find(n => n.id === edge.source);
              const target = positionedNodes.find(n => n.id === edge.target);
              if (!source || !target) return null;
              
              const isHighlighted = 
                hoveredNode === edge.source || 
                hoveredNode === edge.target ||
                (selectedNode && (selectedNode.id === edge.source || selectedNode.id === edge.target));

              return (
                <line
                  key={i}
                  x1={(source as any).x}
                  y1={(source as any).y}
                  x2={(target as any).x}
                  y2={(target as any).y}
                  stroke={isHighlighted ? '#8b5cf6' : '#ffffff15'}
                  strokeWidth={isHighlighted ? 2 : 1}
                  opacity={isHighlighted ? 0.8 : 0.3}
                />
              );
            })}

            {/* Nodes */}
            {positionedNodes.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              const isRelated = relatedTopics.includes(node.id);
              const isHovered = hoveredNode === node.id;
              const size = Math.min(30, 10 + node.weight * 3);
              
              return (
                <g
                  key={node.id}
                  transform={`translate(${(node as any).x}, ${(node as any).y})`}
                  onClick={() => handleNodeClick(node)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Glow effect for selected/related */}
                  {(isSelected || isRelated) && (
                    <circle
                      r={size + 8}
                      fill={getNodeColor(node)}
                      opacity={0.2}
                    />
                  )}
                  
                  {/* Main circle */}
                  <circle
                    r={size}
                    fill={getNodeColor(node)}
                    stroke={isSelected ? '#fff' : isHovered ? '#ffffff60' : 'transparent'}
                    strokeWidth={2}
                    opacity={isSelected || isRelated || isHovered ? 1 : 0.7}
                  />
                  
                  {/* Label */}
                  <text
                    y={size + 14}
                    textAnchor="middle"
                    fill="#fff"
                    fontSize={10}
                    opacity={isSelected || isRelated || isHovered ? 1 : 0.6}
                    fontWeight={isSelected ? 600 : 400}
                  >
                    {node.label.length > 12 ? node.label.substring(0, 12) + '...' : node.label}
                  </text>
                  
                  {/* Count badge */}
                  {node.weight > 1 && (
                    <text
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#fff"
                      fontSize={9}
                      fontWeight={600}
                    >
                      {node.weight}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Empty state */}
          {positionedNodes.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/40">
              <BookOpen size={48} className="mb-4 opacity-50" />
              <p className="text-lg font-medium">No topics found</p>
              <p className="text-sm mt-1">Add more notes with tags and topics to build your knowledge graph</p>
            </div>
          )}
        </div>

        {/* Sidebar - Topic details */}
        <div className="w-80 border-l border-white/[0.06] flex flex-col">
          <div className="p-4 border-b border-white/[0.06]">
            <h3 className="font-semibold text-white">
              {selectedNode ? selectedNode.label : 'Topic Details'}
            </h3>
            <p className="text-sm text-white/40 mt-1">
              {selectedNode 
                ? `${selectedNode.noteIds.length} notes • Click to view` 
                : 'Select a topic to see details'
              }
            </p>
          </div>

          {selectedNode ? (
            <div className="flex-1 overflow-y-auto p-4">
              {/* Related topics */}
              {relatedTopics.length > 0 && (
                <div className="mb-6">
                  <p className="text-xs text-white/40 uppercase tracking-wide mb-2">Related Topics</p>
                  <div className="flex flex-wrap gap-2">
                    {relatedTopics.slice(0, 8).map(topicId => {
                      const topic = graph.nodes.find(n => n.id === topicId);
                      if (!topic) return null;
                      return (
                        <button
                          key={topicId}
                          onClick={() => handleNodeClick(topic)}
                          className="px-2 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs rounded-lg hover:bg-purple-500/20 transition-colors"
                        >
                          {topic.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Notes with this topic */}
              <div>
                <p className="text-xs text-white/40 uppercase tracking-wide mb-2">Notes</p>
                <div className="space-y-2">
                  {getNotesForTopic(selectedNode.id).map(note => (
                    <button
                      key={note.id}
                      onClick={() => { onNoteClick(note); onClose(); }}
                      className="w-full p-3 bg-white/[0.02] border border-white/[0.06] rounded-xl text-left hover:bg-white/[0.04] transition-colors"
                    >
                      <p className="text-sm text-white font-medium truncate">{note.title}</p>
                      <p className="text-xs text-white/40 mt-1">
                        {note.category || 'Uncategorized'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-white/30">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.03] flex items-center justify-center mb-4">
                <BookOpen size={24} />
              </div>
              <p className="text-sm text-center">
                Click on a topic node to see related notes and connections
              </p>
            </div>
          )}

          {/* Stats */}
          <div className="p-4 border-t border-white/[0.06] bg-white/[0.02]">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-white">{graph.nodes.length}</p>
                <p className="text-xs text-white/40">Topics</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{graph.edges.length}</p>
                <p className="text-xs text-white/40">Connections</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
