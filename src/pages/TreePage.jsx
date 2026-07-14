import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ReactFlow, Background, Controls } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { toFlowGraph } from "../lib/graph.js";
import PersonNode from "../components/PersonNode.jsx";

const nodeTypes = { person: PersonNode };

function TreePage({ people, relationships }) {
  const navigate = useNavigate();

  // useMemo = "only recompute this when its inputs change".
  // Layout math runs when people/relationships change, not on every render.
  const { nodes, edges } = useMemo(
    () => toFlowGraph(people, relationships),
    [people, relationships]
  );

  return (
    <main className="treeCanvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(event, node) => navigate(`/person/${node.id}`)}
        fitView
        nodesDraggable={false}
        nodesConnectable={false}
        proOptions={{ hideAttribution: false }}
      >
        <Background gap={24} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </main>
  );
}

export default TreePage;
