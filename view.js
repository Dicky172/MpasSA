const MapView = {
  elements: {
    edgeLayer: document.getElementById("edges"),
    labelLayer: document.getElementById("distanceLabels"),
    nodeLayer: document.getElementById("nodes"),
    edgeList: document.getElementById("edgeList"),
    routeList: document.getElementById("routeList"),
    totalDistance: document.getElementById("totalDistance"),
    totalCost: document.getElementById("totalCost"),
    routeStatus: document.getElementById("routeStatus"),
    startNode: document.getElementById("startNode"),
    goalNode: document.getElementById("goalNode"),
    congestionPenalty: document.getElementById("congestionPenalty"),
    congestionControls: document.getElementById("congestionControls"),
    resetCongestion: document.getElementById("resetCongestion")
  },

  svgEl(tag, attributes) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  },

  clearMap() {
    this.elements.edgeLayer.replaceChildren();
    this.elements.labelLayer.replaceChildren();
    this.elements.nodeLayer.replaceChildren();
    this.elements.edgeList.replaceChildren();
    this.elements.routeList.replaceChildren();
  },

  createListItem(label, value) {
    const item = document.createElement("li");
    const labelEl = document.createElement("span");
    const valueEl = document.createElement("strong");

    labelEl.textContent = label;
    valueEl.textContent = value;

    item.append(labelEl, valueEl);
    return item;
  },

  renderEdge(edge) {
    const { from, to, distance, fromNode, toNode, isRoute } = edge;
    const dx = toNode.x - fromNode.x;
    const dy = toNode.y - fromNode.y;
    const length = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(dy, dx);
    const arrowX = (fromNode.x + toNode.x) / 2;
    const arrowY = (fromNode.y + toNode.y) / 2;
    const arrowSize = isRoute ? 13 : 11;
    const labelOffset = isRoute ? 24 : 20;
    const labelX = arrowX + (-dy / length) * labelOffset;
    const labelY = arrowY + (dx / length) * labelOffset;

    this.elements.edgeLayer.appendChild(this.svgEl("line", {
      x1: fromNode.x,
      y1: fromNode.y,
      x2: toNode.x,
      y2: toNode.y,
      class: isRoute ? "edge route" : "edge"
    }));

    const arrow = this.svgEl("path", {
      d: `M ${-arrowSize} ${-arrowSize / 2} L 0 0 L ${-arrowSize} ${arrowSize / 2}`,
      transform: `translate(${arrowX} ${arrowY}) rotate(${angle * 180 / Math.PI})`,
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": 3,
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    });
    this.elements.edgeLayer.appendChild(arrow);

    const label = this.svgEl("text", {
      x: labelX,
      y: labelY,
      "text-anchor": "middle",
      class: "distance-label"
    });
    label.textContent = `${distance} m`;
    this.elements.labelLayer.appendChild(label);

    this.elements.edgeList.appendChild(this.createListItem(`${from} - ${to}`, `${distance} m`));
  },

  getCongestionClass(value) {
    if (value >= 8) return " congestion-high";
    if (value >= 4) return " congestion-medium";
    if (value > 0) return " congestion-low";
    return "";
  },

  renderNode(id, node, options = {}) {
    const congestion = Number(options.congestion || 0);
    const isGoal = id === options.goalNode;
    const stateClass = [
      id === options.startNode ? " start" : "",
      isGoal ? " goal" : "",
      this.getCongestionClass(congestion)
    ].join("");

    if (isGoal) {
      const label = this.svgEl("text", {
        x: node.x - 190,
        y: node.y + 40,
        class: "destination-label"
      });
      label.textContent = "LOKASI";
      this.elements.nodeLayer.appendChild(label);
    }

    this.elements.nodeLayer.appendChild(this.svgEl("circle", {
      cx: node.x,
      cy: node.y,
      r: isGoal ? 13 : 6,
      class: `${isGoal ? "node-dot destination" : "node-dot"}${stateClass}`
    }));

    if (congestion > 0) {
      const congestionLabel = this.svgEl("text", {
        x: node.x,
        y: node.y + 24,
        "text-anchor": "middle",
        class: "congestion-label"
      });
      congestionLabel.textContent = congestion;
      this.elements.nodeLayer.appendChild(congestionLabel);
    }

    const label = this.svgEl("text", {
      x: node.x + 9,
      y: node.y - 9,
      class: isGoal ? "place-label" : "node-label"
    });
    label.textContent = isGoal ? node.name : id;
    this.elements.nodeLayer.appendChild(label);
  },

  renderRouteSegment(segment) {
    const congestionText = segment.congestion > 0 ? `, macet ${segment.congestion}` : "";
    this.elements.routeList.appendChild(
      this.createListItem(
        `${segment.from} ke ${segment.to}`,
        `${segment.distance} m${congestionText} = ${segment.cost} biaya`
      )
    );
  },

  renderSummary(totalDistance, totalCost, path) {
    this.elements.totalDistance.textContent = `${totalDistance.toLocaleString("id-ID")} m`;
    this.elements.totalCost.textContent = totalCost.toLocaleString("id-ID");
    this.elements.routeStatus.replaceChildren();

    const prefix = document.createElement("span");
    prefix.textContent = "Rute A*: ";
    this.elements.routeStatus.appendChild(prefix);

    path.forEach((nodeId, index) => {
      const node = document.createElement("strong");
      node.className = "route-chip";
      node.textContent = nodeId;
      this.elements.routeStatus.appendChild(node);

      if (index < path.length - 1) {
        const arrow = document.createElement("span");
        arrow.className = "route-arrow";
        arrow.textContent = "->";
        this.elements.routeStatus.appendChild(arrow);
      }
    });
  },

  renderRouteControls(nodes, startNode, goalNode, onChange) {
    const options = Object.entries(nodes).map(([id, node]) => ({ id, label: `${id} - ${node.name}` }));

    [this.elements.startNode, this.elements.goalNode].forEach((select) => {
      select.replaceChildren();
      options.forEach((option) => {
        const element = document.createElement("option");
        element.value = option.id;
        element.textContent = option.label;
        select.appendChild(element);
      });
    });

    this.elements.startNode.value = startNode;
    this.elements.goalNode.value = goalNode;

    this.elements.startNode.addEventListener("change", () => {
      onChange(this.elements.startNode.value, this.elements.goalNode.value);
    });

    this.elements.goalNode.addEventListener("change", () => {
      onChange(this.elements.startNode.value, this.elements.goalNode.value);
    });
  },

  renderPenaltyControl(value, onChange) {
    this.elements.congestionPenalty.value = value;
    this.elements.congestionPenalty.addEventListener("input", () => {
      const penalty = Math.max(0, Number(this.elements.congestionPenalty.value || 0));
      this.elements.congestionPenalty.value = penalty;
      onChange(penalty);
    });
  },

  renderCongestionControls(nodes, onChange, onReset) {
    Object.entries(nodes).forEach(([id, node]) => {
      const field = document.createElement("label");
      const text = document.createElement("span");
      const input = document.createElement("input");

      field.className = "congestion-field";
      text.textContent = `${id} - ${node.name}`;
      input.type = "number";
      input.min = "0";
      input.max = "10";
      input.value = "0";
      input.dataset.node = id;

      input.addEventListener("input", () => {
        const value = Math.max(0, Math.min(10, Number(input.value || 0)));
        input.value = value;
        onChange(id, value);
      });

      field.append(text, input);
      this.elements.congestionControls.appendChild(field);
    });

    this.elements.resetCongestion.addEventListener("click", () => {
      this.elements.congestionControls.querySelectorAll("input").forEach((input) => {
        input.value = "0";
      });
      onReset();
    });
  }
};
