const MapController = {
  init(model, view) {
    this.model = model;
    this.view = view;
    this.startNode = this.model.getDefaultStartNode();
    this.goalNode = this.model.getDefaultGoalNode();
    this.congestionWeights = {};
    this.route = null;
    this.view.renderRouteControls(
      this.model.nodes,
      this.startNode,
      this.goalNode,
      (startNode, goalNode) => this.updateRouteTarget(startNode, goalNode)
    );
    this.view.renderPenaltyControl(
      this.model.congestionPenalty,
      (value) => this.updateCongestionPenalty(value)
    );
    this.view.renderCongestionControls(
      this.model.nodes,
      (nodeId, value) => this.updateCongestion(nodeId, value),
      () => this.resetCongestion()
    );
    this.render();
  },

  render() {
    this.route = this.model.findAStarRoute(
      this.startNode,
      this.goalNode,
      this.congestionWeights
    );
    this.view.clearMap();
    this.renderEdges();
    this.renderNodes();
    this.renderRouteSummary();
  },

  renderEdges() {
    const routePairs = new Set(
      this.route.path.slice(0, -1).map((node, index) => `${node}-${this.route.path[index + 1]}`)
    );

    this.model.edges.forEach(([from, to, distance]) => {
      this.view.renderEdge({
        from,
        to,
        distance,
        fromNode: this.model.nodes[from],
        toNode: this.model.nodes[to],
        isRoute: routePairs.has(`${from}-${to}`) || routePairs.has(`${to}-${from}`)
      });
    });
  },

  renderNodes() {
    Object.entries(this.model.nodes).forEach(([id, node]) => {
      this.view.renderNode(id, node, {
        startNode: this.startNode,
        goalNode: this.goalNode,
        congestion: this.congestionWeights[id] || 0
      });
    });
  },

  renderRouteSummary() {
    this.route.segments.forEach((segment) => {
      this.view.renderRouteSegment(segment);
    });

    this.view.renderSummary(
      this.route.totalDistance,
      this.route.totalCost,
      this.route.path
    );
  },

  updateCongestion(nodeId, value) {
    this.congestionWeights[nodeId] = value;
    this.render();
  },

  updateRouteTarget(startNode, goalNode) {
    this.startNode = startNode;
    this.goalNode = goalNode;
    this.render();
  },

  updateCongestionPenalty(value) {
    this.model.setCongestionPenalty(value);
    this.render();
  },

  resetCongestion() {
    this.congestionWeights = {};
    this.render();
  }
};

MapController.init(MapModel, MapView);
