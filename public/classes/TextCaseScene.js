// -----------------------------------------------------------------------------
// TEXT CASE SCENE
// This scene turns the text case into a semantic cloud made of prompt nodes,
// wrong-output nodes, connective edges, and smaller atmospheric particles.
// -----------------------------------------------------------------------------
class TextCaseScene {
  constructor(config, boxSize, appState) {
    this.config = config;
    this.boxSize = boxSize;
    this.appState = appState;
    this.nodes = [];
    this.edges = [];
    this.cloudParticles = [];
    this.entities = [];
    this.promptNodes = [];
    // Each cluster gets a preferred orbital axis so the three prompt families drift differently in space.
    this.clusterAxes = [
      createVector(0.24, 0.94, -0.18).normalize(),
      createVector(-0.16, 0.98, 0.12).normalize(),
      createVector(0.08, 0.9, 0.42).normalize(),
    ];
  }

  // Build the network once from the case JSON, then derive the hoverable entities.
  init() {
    this.initNetwork();
    this.refreshEntities();
  }

  // On every frame, update node motion first and then refresh the collision data used by hover detection.
  update() {
    this.updateForces();
    this.refreshEntities();
  }

  refreshEntities() {
    // The sketch-level hover system only knows about generic "entities", so we translate nodes into that format.
    this.entities = this.nodes.map((node) => ({
      id: node.id,
      label: node.label,
      detail: node.detail,
      radius: node.kind === "prompt" ? 22 : 11,
      hitRadius: node.kind === "prompt" ? 34 : 20,
      hitPadding: node.kind === "prompt" ? 14 : 12,
      localPos: node.pos.copy(),
      node,
    }));
  }

  getEntities() {
    return this.entities;
  }

  getHoverLookup() {
    return this.nodes.map((node) => ({
      id: node.id,
      label: node.label,
      detail: node.detail,
    }));
  }

  initNetwork() {
    this.nodes = [];
    this.edges = [];
    this.cloudParticles = [];

    // Prompt nodes are the anchors for the three semantic families inside the cube.
    const promptNodes = this.config.promptNodes.map((item) => {
      const promptNode = new SemanticNode(
        {
          ...item,
          anchorVector: createVector(...item.anchor),
        },
        this.boxSize
      );
      this.nodes.push(promptNode);
      this.assignPromptOrbit(promptNode);
      return promptNode;
    });
    this.promptNodes = promptNodes;

    const outputIndexByCluster = [0, 0, 0];
    const clusterOutputs = [[], [], []];

    // Wrong outputs are grouped by prompt cluster so each family forms its own local cloud.
    for (const item of this.config.wrongOutputs) {
      const promptNode = this.findNode(item.prompt);
      const clusterIndex = outputIndexByCluster[item.cluster];
      const outputAnchor = this.buildOutputAnchor(
        promptNode.anchor,
        item.cluster,
        clusterIndex
      );
      outputIndexByCluster[item.cluster] += 1;

      const outputNode = new SemanticNode(
        {
          ...item,
          anchorVector: outputAnchor,
        },
        this.boxSize
      );
      this.assignOutputOrbit(outputNode, promptNode, clusterIndex);
      this.nodes.push(outputNode);
      clusterOutputs[item.cluster].push(outputNode);
    }

    // Build the visible graph structure: prompt-to-output lines plus local meshes inside each output cluster.
    for (const prompt of this.config.promptNodes) {
      const promptNode = this.findNode(prompt.id);
      const outputs = clusterOutputs[prompt.cluster];

      for (const outputNode of outputs) {
        this.edges.push(new SemanticEdge(promptNode, outputNode, "prompt-output"));
      }

      for (let index = 0; index < outputs.length; index += 1) {
        const currentNode = outputs[index];
        const nextNode = outputs[(index + 1) % outputs.length];
        const leapNode = outputs[(index + 3) % outputs.length];

        this.edges.push(new SemanticEdge(currentNode, nextNode, "output-mesh"));
        if (index % 2 === 0) {
          this.edges.push(new SemanticEdge(currentNode, leapNode, "output-mesh"));
        }
      }
    }

    // A light triangle between the three prompts keeps the cloud readable as one semantic system.
    this.edges.push(new SemanticEdge(promptNodes[0], promptNodes[1], "prompt-bridge"));
    this.edges.push(new SemanticEdge(promptNodes[1], promptNodes[2], "prompt-bridge"));
    this.edges.push(new SemanticEdge(promptNodes[2], promptNodes[0], "prompt-bridge"));

    this.buildCloudParticles();
  }

  buildOutputAnchor(promptAnchor, cluster, clusterIndex) {
    // Each fabricated output starts from an authored offset around its prompt before forces begin to move it.
    const angle = clusterIndex * 0.62 + cluster * 1.9;
    const radius = 46 + (clusterIndex % 4) * 16 + cluster * 3;
    const verticalBias = cluster === 1 ? -18 : cluster === 2 ? 10 : 0;
    const depth = -42 + clusterIndex * 9;

    return p5.Vector.add(
      promptAnchor,
      createVector(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.88 + verticalBias,
        depth + Math.cos(angle * 1.3) * 24
      )
    );
  }

  buildCloudParticles() {
    // Particles do not carry meaning directly; they make each semantic family feel like a living atmosphere.
    for (const node of this.nodes) {
      const particleCount = node.kind === "prompt" ? 18 : 12;
      const spread = node.kind === "prompt" ? 36 : 24;

      for (let index = 0; index < particleCount; index += 1) {
        this.cloudParticles.push({
          cluster: node.cluster,
          anchorNode: node,
          pos: p5.Vector.add(node.pos, p5.Vector.random3D().mult(random(8, spread))),
          vel: p5.Vector.random3D().mult(random(0.12, 0.62)),
          size: random(node.kind === "prompt" ? 1.6 : 1.2, node.kind === "prompt" ? 3.4 : 2.4),
          phase: random(Math.PI * 2),
          orbitStrength: random(
            node.kind === "prompt" ? 0.016 : 0.01,
            node.kind === "prompt" ? 0.028 : 0.02
          ),
        });
      }
    }
  }

  findNode(id) {
    return this.nodes.find((node) => node.id === id);
  }

  assignPromptOrbit(node) {
    // Prompt nodes move in wider, slower loops so they feel like stable semantic anchors.
    node.orbitMode = "prompt";
    node.orbitPhase = node.cluster * 1.78 + 0.35;
    node.orbitSpeed = 0.002 + node.cluster * 0.00028;
    node.orbitRadius = createVector(
      9 + node.cluster * 2,
      7 + node.cluster * 1.8,
      12 + node.cluster * 2.4
    );
  }

  assignOutputOrbit(node, promptNode, clusterIndex) {
    // Output nodes inherit their prompt as a center, then add their own phase, tilt, and breathing motion.
    node.orbitMode = "output";
    node.promptNode = promptNode;
    node.localAnchorOffset = p5.Vector.sub(node.baseAnchor, promptNode.baseAnchor);
    node.orbitPhase = clusterIndex * 0.48 + node.cluster * 1.22;
    node.orbitSpeed = 0.0012 + node.cluster * 0.00018 + (clusterIndex % 4) * 0.00008;
    node.orbitTilt = 0.05 + (clusterIndex % 5) * 0.018;
    node.breatheAmount = 0.025 + (clusterIndex % 3) * 0.01;
  }

  updateOrbitAnchors() {
    // First animate the prompts.
    for (const promptNode of this.promptNodes) {
      const phase = frameCount * promptNode.orbitSpeed + promptNode.orbitPhase;
      promptNode.anchor.set(
        promptNode.baseAnchor.x + Math.cos(phase) * promptNode.orbitRadius.x,
        promptNode.baseAnchor.y + Math.sin(phase * 0.86) * promptNode.orbitRadius.y,
        promptNode.baseAnchor.z + Math.sin(phase * 1.08) * promptNode.orbitRadius.z
      );
    }

    // Then animate every output relative to its prompt so the clusters stay semantically attached.
    for (const node of this.nodes) {
      if (node.orbitMode !== "output") {
        continue;
      }

      const phase = frameCount * node.orbitSpeed + node.orbitPhase;
      const scale = 1 + Math.sin(phase * 1.24) * node.breatheAmount;
      let offset = node.localAnchorOffset.copy().mult(scale);

      offset = this.rotateVectorY(offset, phase * 0.52);
      offset = this.rotateVectorX(offset, Math.sin(phase * 0.82) * node.orbitTilt);
      offset = this.rotateVectorZ(offset, Math.cos(phase * 0.68) * node.orbitTilt * 0.6);

      node.anchor = p5.Vector.add(node.promptNode.anchor, offset);
    }
  }

  updateForces() {
    this.updateOrbitAnchors();

    // Pairwise repulsion keeps the words from collapsing into a single point.
    for (let index = 0; index < this.nodes.length; index += 1) {
      for (let otherIndex = index + 1; otherIndex < this.nodes.length; otherIndex += 1) {
        const a = this.nodes[index];
        const b = this.nodes[otherIndex];
        const dir = p5.Vector.sub(a.pos, b.pos);
        const distance = constrain(dir.mag(), 18, 220);
        const force =
          (
            a.kind === "prompt" && b.kind === "prompt"
              ? 22
              : a.kind === "output" && b.kind === "output"
                ? 14
                : 26
          ) /
          (distance * distance);

        dir.normalize().mult(force);
        a.vel.add(dir);
        b.vel.sub(dir);
      }
    }

    // Edge attraction keeps the sentence-like structure readable.
    for (const edge of this.edges) {
      const dir = p5.Vector.sub(edge.b.pos, edge.a.pos);
      const distance = dir.mag();
      const targetLength =
        edge.type === "prompt-bridge" ? 152 : edge.type === "prompt-output" ? 58 : 38;
      const springStrength =
        edge.type === "prompt-bridge" ? 0.0009 : edge.type === "prompt-output" ? 0.0022 : 0.0028;
      const force = (distance - targetLength) * springStrength;

      dir.normalize().mult(force);
      edge.a.vel.add(dir);
      edge.b.vel.sub(dir);
    }

    // A small tangential push helps the nodes orbit smoothly instead of only snapping back to their anchors.
    for (const node of this.nodes) {
      const radial = p5.Vector.sub(node.pos, node.anchor);
      if (radial.magSq() < 4) {
        continue;
      }

      const tangent = this.clusterAxes[node.cluster].copy().cross(radial).normalize().mult(
        node.kind === "prompt" ? 0.012 : 0.006
      );
      node.vel.add(tangent);
    }

    for (const node of this.nodes) {
      node.update();
    }

    this.updateCloudParticles();
  }

  updateCloudParticles() {
    for (const particle of this.cloudParticles) {
      // Drift adds soft noise so the cloud never freezes into a rigid geometric shell.
      const drift = createVector(
        Math.sin(frameCount * 0.012 + particle.phase) * 0.08,
        Math.cos(frameCount * 0.013 + particle.phase * 0.7) * 0.08,
        Math.sin(frameCount * 0.01 + particle.phase * 1.3) * 0.08
      );
      const anchorForce = p5.Vector.sub(particle.anchorNode.pos, particle.pos).mult(0.028);
      const radial = p5.Vector.sub(particle.pos, particle.anchorNode.pos);
      const tangent =
        radial.magSq() < 1
          ? createVector(0, 0, 0)
          : this.clusterAxes[particle.cluster].copy().cross(radial).normalize().mult(particle.orbitStrength);

      particle.vel.add(anchorForce);
      particle.vel.add(drift);
      particle.vel.add(tangent);
      particle.vel.mult(0.92);
      particle.pos.add(particle.vel);
    }
  }

  draw(hoveredId) {
    // The cloud is drawn first so edges and nodes sit on top of it.
    this.drawCloud();

    for (const edge of this.edges) {
      const connectedToHover =
        hoveredId && (edge.a.id === hoveredId || edge.b.id === hoveredId);
      const color = this.getEdgeColor(edge, connectedToHover);

      stroke(color[0], color[1], color[2], color[3]);
      strokeWeight(
        edge.type === "prompt-bridge"
          ? connectedToHover
            ? 1.4
            : 0.9
          : connectedToHover
            ? 1.7
            : 0.95
      );
      line(
        edge.a.pos.x,
        edge.a.pos.y,
        edge.a.pos.z,
        edge.b.pos.x,
        edge.b.pos.y,
        edge.b.pos.z
      );
    }

    for (const entity of this.entities) {
      const isHovered = entity.id === hoveredId;
      const nodeColor = this.getNodeColor(entity.node, isHovered);
      entity.node.display(nodeColor, isHovered, this.appState.rotX, this.appState.rotY);
    }
  }

  drawCloud() {
    // Keeping the previous particle per cluster lets us draw faint local threads through each cloud.
    const previousByCluster = {};

    for (const particle of this.cloudParticles) {
      const color = this.getClusterColor(
        particle.cluster,
        particle.anchorNode.kind === "prompt" ? 148 : 110
      );
      const previous = previousByCluster[particle.cluster];

      stroke(color[0], color[1], color[2], particle.anchorNode.kind === "prompt" ? 30 : 20);
      strokeWeight(particle.anchorNode.kind === "prompt" ? 0.75 : 0.55);
      line(
        particle.anchorNode.pos.x,
        particle.anchorNode.pos.y,
        particle.anchorNode.pos.z,
        particle.pos.x,
        particle.pos.y,
        particle.pos.z
      );

      if (previous) {
        stroke(color[0], color[1], color[2], 14);
        line(
          previous.pos.x,
          previous.pos.y,
          previous.pos.z,
          particle.pos.x,
          particle.pos.y,
          particle.pos.z
        );
      }

      push();
      translate(particle.pos.x, particle.pos.y, particle.pos.z);
      noStroke();
      fill(color[0], color[1], color[2], particle.anchorNode.kind === "prompt" ? 132 : 92);
      sphere(particle.size);
      pop();

      previousByCluster[particle.cluster] = particle;
    }
  }

  getClusterColor(cluster, alpha = 255) {
    // Every cluster starts from the JSON palette and is slightly softened so labels and lines feel less harsh.
    const base = this.config.palette?.clusterColors?.[cluster] || [206, 214, 226];
    const softened = this.blendColor(base, [226, 232, 241], 0.08);
    return [softened[0], softened[1], softened[2], alpha];
  }

  getNodeColor(node, isHovered) {
    const clusterColor = this.getClusterColor(node.cluster, 255);

    if (node.kind === "prompt") {
      const promptHighlight = this.config.palette?.promptHighlight || [246, 239, 228];
      const promptColor = this.blendColor(
        clusterColor,
        promptHighlight,
        isHovered ? 0.76 : 0.64
      );
      return isHovered ? this.blendColor(promptColor, [255, 255, 255], 0.18) : promptColor;
    }

    return isHovered
      ? this.blendColor(clusterColor, [255, 255, 255], 0.18)
      : this.blendColor(clusterColor, [214, 220, 232], 0.06);
  }

  getEdgeColor(edge, isHighlighted) {
    if (edge.type === "prompt-bridge") {
      return [196, 204, 220, isHighlighted ? 140 : 60];
    }

    const alpha = isHighlighted
      ? edge.type === "prompt-output"
        ? 188
        : 164
      : edge.type === "prompt-output"
        ? 94
        : 72;
    return this.getClusterColor(edge.a.cluster, alpha);
  }

  blendColor(colorA, colorB, amount) {
    return [
      lerp(colorA[0], colorB[0], amount),
      lerp(colorA[1], colorB[1], amount),
      lerp(colorA[2], colorB[2], amount),
    ];
  }

  rotateVectorX(vector, angle) {
    // Local orbit math uses manual rotations because we need transformed vectors before anything is drawn.
    return createVector(
      vector.x,
      vector.y * Math.cos(angle) - vector.z * Math.sin(angle),
      vector.y * Math.sin(angle) + vector.z * Math.cos(angle)
    );
  }

  rotateVectorY(vector, angle) {
    return createVector(
      vector.x * Math.cos(angle) + vector.z * Math.sin(angle),
      vector.y,
      -vector.x * Math.sin(angle) + vector.z * Math.cos(angle)
    );
  }

  rotateVectorZ(vector, angle) {
    return createVector(
      vector.x * Math.cos(angle) - vector.y * Math.sin(angle),
      vector.x * Math.sin(angle) + vector.y * Math.cos(angle),
      vector.z
    );
  }
}

window.TextCaseScene = TextCaseScene;
