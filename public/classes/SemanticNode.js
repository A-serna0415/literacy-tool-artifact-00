// -----------------------------------------------------------------------------
// SEMANTIC NODE
// A small physics-driven point used by the text case for prompts and outputs.
// -----------------------------------------------------------------------------
class SemanticNode {
  constructor(config, boxSize) {
    this.id = config.id;
    this.label = config.label;
    this.displayLabel = config.displayLabel || config.label;
    this.detail = config.detail;
    this.kind = config.kind;
    this.cluster = config.cluster;
    this.boxSize = boxSize;
    // `baseAnchor` is the authored home position, while `anchor` can move every frame as the orbit updates.
    this.baseAnchor = config.anchorVector.copy();
    this.anchor = this.baseAnchor.copy();
    // Nodes begin slightly offset from the anchor so the system feels alive from the first frame.
    this.pos = p5.Vector.add(this.anchor, p5.Vector.random3D().mult(this.kind === "prompt" ? 8 : 22));
    this.vel = createVector(0, 0, 0);
  }

  update() {
    // Velocity first moves the node, then damping slows it back down over time.
    this.pos.add(this.vel);
    this.vel.mult(this.kind === "prompt" ? 0.82 : 0.9);

    // Each node is gently pulled back toward its semantic cluster anchor.
    const spring = p5.Vector.sub(this.anchor, this.pos).mult(this.kind === "prompt" ? 0.072 : 0.022);
    this.vel.add(spring);

    // Nodes are clamped to the cube volume so the semantic cloud never spills outside the chamber.
    const half = this.boxSize / 3.1;
    this.pos.x = constrain(this.pos.x, -half, half);
    this.pos.y = constrain(this.pos.y, -half, half);
    this.pos.z = constrain(this.pos.z, -half, half);
  }

  display(color, isHovered, rotX, rotY) {
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);
    noStroke();

    // Outer shell.
    fill(color[0], color[1], color[2], isHovered ? 56 : this.kind === "prompt" ? 26 : 18);
    sphere(this.kind === "prompt" ? 20 : isHovered ? 9.2 : 7.2);

    // Inner core.
    fill(color[0], color[1], color[2], isHovered ? 255 : this.kind === "prompt" ? 236 : 198);
    sphere(this.kind === "prompt" ? 11.5 : isHovered ? 5.8 : 4.5);

    push();
    translate(this.kind === "prompt" ? 18 : 10, this.kind === "prompt" ? -4 : -1, 0);
    // Undo the scene rotation for the label so the text keeps facing the viewer.
    rotateY(-rotY);
    rotateX(-rotX);
    fill(255, 255, 255, isHovered ? 255 : this.kind === "output" ? 148 : 212);
    textAlign(LEFT, CENTER);
    textSize(this.kind === "prompt" ? 9.6 : 7.1);
    textLeading(this.kind === "prompt" ? 11 : 8.6);
    text(this.displayLabel, 0, 0);
    pop();

    pop();
  }
}

window.SemanticNode = SemanticNode;
