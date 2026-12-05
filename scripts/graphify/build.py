"""Build the hero work graph's structure with Graphify (https://github.com/Graphify-Labs/graphify).

Input:  scripts/graphify/input.json  (nodes and edges of the work graph, written by
        `npm run graph:input` from src/lib/workgraph.ts, so papers and patents stay data-driven)
Output: src/data/work-graph.json     (Leiden community, degree and hub flag for every node)

Every edge is tagged EXTRACTED: each connection is stated in the thesis, the CV or the data files, and nothing
is inferred by a model. Graphify validates the extraction, builds the NetworkX graph, finds communities with
Leiden and ranks the most-connected nodes. Run with:  npm run graph:build  (uses uv to fetch graphifyy).
"""
from __future__ import annotations

import json
from importlib.metadata import version
from pathlib import Path

from graphify.analyze import god_nodes
from graphify.build import build_from_json
from graphify.cluster import cluster
from graphify.validate import validate_extraction

ROOT = Path(__file__).resolve().parents[2]
SOURCE = "scripts/graphify/input.json"


def main() -> None:
    data = json.loads((ROOT / SOURCE).read_text())
    extraction = {
        "nodes": [
            {
                "id": n["id"],
                "label": n["label"],
                "file_type": "concept" if n["kind"] in ("thread", "method") else "document",
                "source_file": SOURCE,
                "kind": n["kind"],
            }
            for n in data["nodes"]
        ],
        "edges": [
            {
                "source": e["source"],
                "target": e["target"],
                "relation": "related_to",
                "confidence": "EXTRACTED",
                "confidence_score": 1.0,
                "source_file": SOURCE,
            }
            for e in data["edges"]
        ],
    }
    errors = validate_extraction(extraction)
    if errors:
        raise SystemExit("invalid extraction:\n" + "\n".join(errors))

    graph = build_from_json(extraction)
    communities = cluster(graph)
    member_of = {nid: cid for cid, members in communities.items() for nid in members}
    hubs = {g["id"] for g in god_nodes(graph, top_n=5) if "id" in g}

    out = {
        "generator": "graphify",
        "graphifyVersion": version("graphifyy"),
        "communityCount": len(communities),
        "nodes": [
            {
                "id": n["id"],
                "community": member_of[n["id"]],
                "degree": graph.degree(n["id"]),
                "hub": n["id"] in hubs,
            }
            for n in data["nodes"]
        ],
    }
    (ROOT / "src/data/work-graph.json").write_text(json.dumps(out, indent=2) + "\n")
    print(f"{len(out['nodes'])} nodes, {len(communities)} communities, hubs: {sorted(hubs)}")


if __name__ == "__main__":
    main()
