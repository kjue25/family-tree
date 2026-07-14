import { Handle, Position } from "@xyflow/react";

// Custom React Flow node: how each person appears in the tree.
// Handles are the connection points edges attach to (top = from parents,
// bottom = to children). Spouse edges just use the nearest side.

function yearOf(dateString) {
  return dateString ? dateString.slice(0, 4) : "?";
}

function PersonNode({ data }) {
  const p = data.person;
  return (
    <div className="personNode">
      <Handle type="target" position={Position.Top} />
      <div className="personNodeName">{p.name}</div>
      <div className="personNodeYears">
        {yearOf(p.born)}
        {p.died ? `–${yearOf(p.died)}` : ""}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

export default PersonNode;
