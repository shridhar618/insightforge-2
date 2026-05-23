import React, { useEffect, useRef, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import * as d3 from 'd3'
import { Brain, ZoomIn, ZoomOut, RotateCcw, X, Network, RefreshCw } from 'lucide-react'
import { useApp } from '../hooks/useAppContext.jsx'

const CLUSTER_COLORS = ['#00e5ff', '#7c3aed', '#00ffa3', '#ffb300', '#ff6b6b', '#a78bfa']
const CLUSTER_NAMES = ['Core ML', 'Computer Vision', 'Regularization', 'Transformers', 'Optimization', 'Misc']

/**
 * KnowledgeGraph — D3 force-directed graph.
 * onSelectConcept is stored in a ref so D3 event handlers never have stale closures.
 */
function KnowledgeGraph({ onSelectConcept, selectedId }) {
  const svgRef = useRef(null)
  const containerRef = useRef(null)
  const simulationRef = useRef(null)
  const zoomRef = useRef(null)
  // Store the callback in a ref so D3 handlers always call the latest version
  const onSelectRef = useRef(onSelectConcept)
  useEffect(() => { onSelectRef.current = onSelectConcept }, [onSelectConcept])

  const { concepts, relations } = useApp()

  useEffect(() => {
    if (!concepts.length || !svgRef.current || !containerRef.current) return

    const { width, height } = containerRef.current.getBoundingClientRect()
    const W = Math.max(width || 800, 400)
    const H = Math.max(height || 600, 400)

    d3.select(svgRef.current).selectAll('*').remove()
    if (simulationRef.current) simulationRef.current.stop()

    const svg = d3.select(svgRef.current).attr('width', W).attr('height', H)
    const zoomGroup = svg.append('g')

    const zoom = d3.zoom()
      .scaleExtent([0.2, 4])
      .on('zoom', (e) => zoomGroup.attr('transform', e.transform))
    svg.call(zoom)
    zoomRef.current = zoom

    // Expose for external controls
    svgRef.current.__zoom = zoom
    svgRef.current.__svg = svg

    const nodeMap = new Map(concepts.map((c) => [c.id, { ...c }]))
    const links = relations
      .filter((r) => nodeMap.has(r.source) && nodeMap.has(r.target))
      .map((r) => ({ ...r }))

    const simulation = d3.forceSimulation(concepts.map((c) => ({ ...c })))
      .force('link', d3.forceLink(links).id((d) => d.id).distance((d) => 100 - (d.weight || 0.5) * 55))
      .force('charge', d3.forceManyBody().strength(-220))
      .force('center', d3.forceCenter(W / 2, H / 2))
      .force('collision', d3.forceCollide().radius(32))
    simulationRef.current = simulation

    // Defs
    const defs = svg.append('defs')
    defs.append('filter').attr('id', 'glow-node').html(
      '<feGaussianBlur stdDeviation="4" result="blur"/>' +
      '<feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>'
    )

    // Links
    const link = zoomGroup.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) => {
        const srcId = typeof d.source === 'object' ? d.source.id : d.source
        const src = nodeMap.get(srcId)
        return src ? CLUSTER_COLORS[src.cluster % CLUSTER_COLORS.length] : '#1a2535'
      })
      .attr('stroke-opacity', (d) => (d.weight || 0.5) * 0.35)
      .attr('stroke-width', (d) => ((d.weight || 0.5) * 2.5))

    // Nodes
    const nodeG = zoomGroup.append('g')
      .selectAll('g')
      .data(simulation.nodes())
      .join('g')
      .style('cursor', 'pointer')
      .call(
        d3.drag()
          .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y })
          .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y })
          .on('end', (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx = null; d.fy = null })
      )

    // Glow halo
    nodeG.append('circle')
      .attr('r', (d) => 12 + d.importance * 14)
      .attr('fill', (d) => CLUSTER_COLORS[d.cluster % CLUSTER_COLORS.length])
      .attr('opacity', 0.07)

    // Main circle
    const circles = nodeG.append('circle')
      .attr('r', (d) => 6 + d.importance * 10)
      .attr('fill', (d) => CLUSTER_COLORS[d.cluster % CLUSTER_COLORS.length])
      .attr('fill-opacity', 0.88)
      .attr('stroke', '#060b10')
      .attr('stroke-width', 2)
      .attr('filter', 'url(#glow-node)')

    // Centre dot for high-importance nodes
    nodeG.filter((d) => d.importance > 0.85)
      .append('circle')
      .attr('r', 3)
      .attr('fill', 'rgba(255,255,255,0.7)')

    // Label
    nodeG.append('text')
      .attr('dy', (d) => (6 + d.importance * 10) + 17)
      .attr('text-anchor', 'middle')
      .attr('font-size', '11px')
      .attr('font-family', 'DM Sans, sans-serif')
      .attr('fill', '#7a8fa5')
      .text((d) => d.name.length > 18 ? d.name.slice(0, 16) + '…' : d.name)

    // Hover & click
    nodeG
      .on('mouseenter', function (_, d) {
        d3.select(this).select('circle:nth-child(2)')
          .transition().duration(180)
          .attr('r', (6 + d.importance * 10) * 1.25)
          .attr('fill-opacity', 1)

        link.transition().duration(150)
          .attr('stroke-opacity', (l) => {
            const s = typeof l.source === 'object' ? l.source.id : l.source
            const t = typeof l.target === 'object' ? l.target.id : l.target
            return (s === d.id || t === d.id) ? 0.9 : 0.04
          })
          .attr('stroke-width', (l) => {
            const s = typeof l.source === 'object' ? l.source.id : l.source
            const t = typeof l.target === 'object' ? l.target.id : l.target
            return (s === d.id || t === d.id) ? 3 : 1
          })
      })
      .on('mouseleave', function (_, d) {
        d3.select(this).select('circle:nth-child(2)')
          .transition().duration(180)
          .attr('r', 6 + d.importance * 10)
          .attr('fill-opacity', 0.88)

        link.transition().duration(150)
          .attr('stroke-opacity', (l) => (l.weight || 0.5) * 0.35)
          .attr('stroke-width', (l) => (l.weight || 0.5) * 2.5)
      })
      .on('click', (e, d) => {
        e.stopPropagation()
        onSelectRef.current(d)  // always calls latest callback via ref
      })

    // Tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y)
      nodeG.attr('transform', (d) => `translate(${d.x},${d.y})`)
    })

    // Animate in
    circles.attr('r', 0)
      .transition().duration(500).ease(d3.easeBackOut.overshoot(1.2))
      .attr('r', (d) => 6 + d.importance * 10)
      .delay((_, i) => i * 25)

    return () => simulation.stop()
  }, [concepts, relations])

  // Highlight selected
  useEffect(() => {
    if (!svgRef.current || selectedId == null) return
    d3.select(svgRef.current).selectAll('g g')
      .select('circle:nth-child(2)')
      .attr('stroke', (d) => d?.id === selectedId ? 'white' : '#060b10')
      .attr('stroke-width', (d) => d?.id === selectedId ? 3.5 : 2)
  }, [selectedId])

  const handleZoom = (dir) => {
    if (!svgRef.current?.__svg || !zoomRef.current) return
    svgRef.current.__svg
      .transition().duration(300)
      .call(zoomRef.current.scaleBy, dir > 0 ? 1.35 : 0.74)
  }

  const handleReset = () => {
    if (!svgRef.current?.__svg || !zoomRef.current) return
    svgRef.current.__svg
      .transition().duration(400)
      .call(zoomRef.current.transform, d3.zoomIdentity)
  }

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <svg ref={svgRef} className="w-full h-full" />
      {/* Zoom controls — bottom right of graph */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
        {[
          { icon: ZoomIn, action: () => handleZoom(1), tip: 'Zoom in' },
          { icon: ZoomOut, action: () => handleZoom(-1), tip: 'Zoom out' },
          { icon: RotateCcw, action: handleReset, tip: 'Reset view' },
        ].map(({ icon: Icon, action, tip }) => (
          <button
            key={tip}
            onClick={action}
            title={tip}
            className="w-8 h-8 rounded-lg glass border border-border text-text-secondary hover:text-accent-cyan hover:border-accent-cyan/30 flex items-center justify-center transition-all"
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>
    </div>
  )
}

function ClusterLegend({ concepts }) {
  const clusters = [...new Set(concepts.map((c) => c.cluster))].sort()
  return (
    <div className="absolute bottom-4 left-4 glass rounded-xl p-3 space-y-1.5 max-w-[160px]">
      <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2">Clusters</p>
      {clusters.map((c) => (
        <div key={c} className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: CLUSTER_COLORS[c % CLUSTER_COLORS.length] }} />
          <span className="text-text-secondary text-xs truncate">{CLUSTER_NAMES[c] || `Cluster ${c + 1}`}</span>
        </div>
      ))}
    </div>
  )
}

export default function ConceptsPage() {
  const { concepts, relations, conceptExplanation, isLoadingExplanation, explainConcept, selectedConcept, setSelectedConcept } = useApp()
  const [panelOpen, setPanelOpen] = useState(false)

  // handleSelect uses a stable callback ref so it never stales in D3
  const handleSelect = useCallback((concept) => {
    explainConcept(concept)   // uses conceptsRef internally — always fresh
    setPanelOpen(true)
  }, [explainConcept])

  const relatedClick = useCallback((name) => {
    const c = concepts.find((x) => x.name === name)
    if (c) handleSelect(c)
  }, [concepts, handleSelect])

  return (
    <div className="min-h-screen bg-void flex flex-col">
      {/* Header */}
      <div className="px-6 py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <Network className="w-4 h-4 text-accent-cyan" />
              <span className="text-accent-cyan text-sm font-mono">Knowledge Map</span>
            </div>
            <h1 className="font-display font-extrabold text-2xl text-text-primary">Concept Visualization</h1>
            <p className="text-text-secondary text-sm mt-0.5">
              {concepts.length} concepts · {[...new Set(concepts.map((c) => c.cluster))].length} clusters
              · <span className="text-text-muted">drag nodes · scroll to zoom · click to explain</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="glass rounded-xl px-3 py-2 text-center">
              <div className="font-mono font-bold text-accent-cyan text-base leading-none">{concepts.length}</div>
              <div className="text-text-muted text-xs mt-0.5">Nodes</div>
            </div>
            <div className="glass rounded-xl px-3 py-2 text-center">
              <div className="font-mono font-bold text-violet-400 text-base leading-none">{relations.length}</div>
              <div className="text-text-muted text-xs mt-0.5">Links</div>
            </div>
          </div>
        </div>
      </div>

      {/* Graph */}
      <div className="flex-1 relative mx-6 mb-6 rounded-2xl overflow-hidden" style={{ minHeight: 480, border: '1px solid #1a2535', background: '#08090e' }}>
        <div className="absolute inset-0 bg-grid-pattern opacity-20 pointer-events-none" />
        <KnowledgeGraph onSelectConcept={handleSelect} selectedId={selectedConcept?.id} />
        <ClusterLegend concepts={concepts} />
        <p className="absolute top-4 right-4 text-text-muted text-xs font-mono hidden md:block">
          click node for AI explanation
        </p>
      </div>

      {/* Slide-up explanation panel */}
      <AnimatePresence>
        {panelOpen && selectedConcept && (
          <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed bottom-0 left-0 right-0 z-50 glass border-t border-border"
            style={{ maxHeight: '48vh' }}
          >
            <div className="max-w-5xl mx-auto p-5 overflow-y-auto" style={{ maxHeight: '48vh' }}>
              {/* Header row */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                    style={{ background: CLUSTER_COLORS[selectedConcept.cluster % CLUSTER_COLORS.length] }}
                  />
                  <h3 className="font-display font-bold text-text-primary text-xl">{selectedConcept.name}</h3>
                  <span className="badge badge-cyan text-xs">
                    {Math.round(selectedConcept.importance * 100)}% importance
                  </span>
                  <span className="badge badge-violet text-xs hidden sm:inline-flex">
                    {selectedConcept.frequency}× in doc
                  </span>
                </div>
                <button
                  onClick={() => { setPanelOpen(false); setSelectedConcept(null) }}
                  className="p-1.5 rounded-lg text-text-muted hover:text-text-secondary hover:bg-border/50 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content */}
              {isLoadingExplanation ? (
                <div className="space-y-2.5">
                  {[100, 82, 93, 70].map((w, i) => (
                    <div key={i} className="h-3 rounded-full shimmer" style={{ width: `${w}%` }} />
                  ))}
                </div>
              ) : conceptExplanation ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="md:col-span-2 space-y-3">
                    <p className="text-text-secondary text-sm leading-relaxed">{conceptExplanation.summary}</p>
                    {conceptExplanation.details && (
                      <p className="text-text-secondary text-sm leading-relaxed">{conceptExplanation.details}</p>
                    )}
                    {conceptExplanation.examples?.map((ex, i) => (
                      <div key={i} className="flex gap-2">
                        <span className="text-accent-cyan font-mono mt-0.5 flex-shrink-0 text-sm">→</span>
                        <p className="text-text-secondary text-sm leading-relaxed">{ex}</p>
                      </div>
                    ))}
                  </div>
                  {conceptExplanation.related?.length > 0 && (
                    <div>
                      <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-3">Related Concepts</p>
                      <div className="flex flex-wrap gap-2">
                        {conceptExplanation.related.map((r) => (
                          <button
                            key={r}
                            onClick={() => relatedClick(r)}
                            className="badge badge-violet text-xs hover:border-violet-400/50 transition-colors cursor-pointer"
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
