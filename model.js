const MapModel = {
  nodes: {
    N1: { x: 80, y: 485, name: "Bekasi Square / SPBU" },
    N2: { x: 190, y: 500, name: "Jl. Cut Meutia kiri" },
    N3: { x: 405, y: 500, name: "Cut Meutia - RA Kartini" },
    N4: { x: 95, y: 330, name: "Mall Metropolitan" },
    N5: { x: 230, y: 315, name: "Giant" },
    N6: { x: 355, y: 270, name: "KH Noer Ali - Ahmad Yani" },
    N7: { x: 205, y: 215, name: "Islamic Center" },
    N8: { x: 245, y: 120, name: "Stasiun Bekasi" },
    N9: { x: 430, y: 165, name: "Pasar Proyek" },
    N10: { x: 565, y: 140, name: "Juanda - Agus Salim" },
    N11: { x: 565, y: 240, name: "BNI / Mandiri" },
    N12: { x: 710, y: 135, name: "Ramayana" },
    N13: { x: 805, y: 210, name: "Terminal Bekasi" },
    N14: { x: 700, y: 350, name: "Simpang diagonal" },
    N15: { x: 405, y: 365, name: "RA Kartini - Tol" },
    N16: { x: 585, y: 470, name: "BSI" },
    N17: { x: 760, y: 470, name: "Akses Kirana" },
    N18: { x: 880, y: 505, name: "Kirana Sport Center" }
  },

  edges: [
    ["N1", "N2", 120],
    ["N2", "N3", 180],
    ["N3", "N4", 170],
    ["N4", "N5", 160],
    ["N5", "N6", 220],
    ["N6", "N7", 160],
    ["N7", "N8", 180],
    ["N8", "N9", 230],
    ["N9", "N10", 180],
    ["N10", "N11", 140],
    ["N11", "N12", 170],
    ["N12", "N13", 150],
    ["N13", "N14", 210],
    ["N14", "N17", 260],
    ["N17", "N18", 180],
    ["N3", "N15", 260],
    ["N15", "N16", 330],
    ["N16", "N17", 120],
    ["N10", "N14", 280],
    ["N12", "N14", 240],
    ["N13", "N17", 380]
  ],

  congestionPenalty: 70,

  getNodeIds() {
    return Object.keys(this.nodes);
  },

  getDefaultStartNode() {
    return this.getNodeIds()[0];
  },

  getDefaultGoalNode() {
    const nodeIds = this.getNodeIds();
    return nodeIds[nodeIds.length - 1];
  },

  setCongestionPenalty(value) {
    this.congestionPenalty = Math.max(0, Number(value || 0));
  },

  getEdgeDistance(from, to) {
    const found = this.edges.find(([a, b]) => (a === from && b === to) || (a === to && b === from));
    return found ? found[2] : 0;
  },

  getNeighbors(nodeId) {
    return this.edges
      .filter(([from, to]) => from === nodeId || to === nodeId)
      .map(([from, to, distance]) => ({
        id: from === nodeId ? to : from,
        distance
      }));
  },

  getHeuristic(from, to) {
    const fromNode = this.nodes[from];
    const toNode = this.nodes[to];
    return Math.hypot(toNode.x - fromNode.x, toNode.y - fromNode.y) * 0.25;
  },

  getStepCost(distance, nodeId, congestionWeights) {
    const congestion = Number(congestionWeights[nodeId] || 0);
    return distance + congestion * this.congestionPenalty;
  },

  buildRouteResult(path, congestionWeights) {
    const segments = path.slice(0, -1).map((from, index) => {
      const to = path[index + 1];
      const distance = this.getEdgeDistance(from, to);
      const congestion = Number(congestionWeights[to] || 0);
      const cost = this.getStepCost(distance, to, congestionWeights);

      return { from, to, distance, congestion, cost };
    });

    return {
      path,
      segments,
      totalDistance: segments.reduce((total, segment) => total + segment.distance, 0),
      totalCost: segments.reduce((total, segment) => total + segment.cost, 0)
    };
  },

  findAStarRoute(start, goal, congestionWeights = {}) {
    if (!this.nodes[start] || !this.nodes[goal]) {
      return this.buildRouteResult([], congestionWeights);
    }

    const openSet = new Set([start]);
    const cameFrom = {};
    const gScore = {};
    const fScore = {};

    Object.keys(this.nodes).forEach((nodeId) => {
      gScore[nodeId] = Infinity;
      fScore[nodeId] = Infinity;
    });

    gScore[start] = 0;
    fScore[start] = this.getHeuristic(start, goal);

    while (openSet.size > 0) {
      const current = [...openSet].reduce((best, nodeId) => (
        fScore[nodeId] < fScore[best] ? nodeId : best
      ));

      if (current === goal) {
        const path = [current];
        let step = current;

        while (cameFrom[step]) {
          step = cameFrom[step];
          path.unshift(step);
        }

        return this.buildRouteResult(path, congestionWeights);
      }

      openSet.delete(current);

      this.getNeighbors(current).forEach((neighbor) => {
        const tentativeScore = gScore[current] + this.getStepCost(
          neighbor.distance,
          neighbor.id,
          congestionWeights
        );

        if (tentativeScore < gScore[neighbor.id]) {
          cameFrom[neighbor.id] = current;
          gScore[neighbor.id] = tentativeScore;
          fScore[neighbor.id] = tentativeScore + this.getHeuristic(neighbor.id, goal);
          openSet.add(neighbor.id);
        }
      });
    }

    return this.buildRouteResult([start], congestionWeights);
  },

  getNodeCount() {
    return Object.keys(this.nodes).length;
  }
};
