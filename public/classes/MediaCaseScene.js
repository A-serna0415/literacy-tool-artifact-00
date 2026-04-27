// -----------------------------------------------------------------------------
// MEDIA CASE SCENE
// This scene stages one orbiting media panel plus surrounding nodes that act as
// placeholders for forensic literacy cues.
// -----------------------------------------------------------------------------
class MediaCaseScene {
  constructor(config, assets) {
    this.config = config;
    this.assets = assets;
    this.panel = null;
    this.nodes = [];
    this.entities = [];
  }

  init() {
    // The panel can cycle through multiple images, so we track both the full list and the active image index.
    this.panel = {
      ...this.config.mediaPanel,
      activeImageIndex: 0,
      images: this.getPanelImages(),
      image: null,
    };
    this.panel.image = this.getCurrentPanelImage();

    // Nodes are lighter than the panel and mostly carry orbital offsets and ids for interaction.
    this.nodes = (this.config.nodeSpecs || []).map((node, index) => ({
      ...node,
      index,
      phaseOffset: typeof node.phaseOffset === "number" ? node.phaseOffset : index * 1.18,
      ringRadius: node.ringRadius || 88,
      verticalOffset: node.verticalOffset || 0,
      depthOffset: node.depthOffset || 0,
      pos: createVector(0, 0, 0),
    }));

    this.update();
  }

  setAssets(assets) {
    // Loaded images arrive later, so the scene needs a way to refresh its internal panel references.
    this.assets = assets;
    if (this.panel) {
      this.panel.images = this.getPanelImages();
      this.panel.image = this.getCurrentPanelImage();
    }
  }

  update() {
    if (this.panel) {
      this.panel.images = this.getPanelImages();
      this.panel.image = this.getCurrentPanelImage();
    }

    const panelState = this.getPanelState();
    this.entities = [];

    // The panel becomes one hoverable/clickable entity.
    if (panelState) {
      this.entities.push({
        id: this.panel.id,
        label: this.panel.label,
        detail: this.panel.detail,
        radius: panelState.displaySize.radius,
        hitRadius: Math.hypot(panelState.displaySize.w, panelState.displaySize.h) * 0.5,
        hitPadding: 16,
        hitPolygonLocal: this.getPanelCorners(panelState.pos, panelState.displaySize, panelState.rotation),
        localPos: panelState.pos.copy(),
        displaySize: panelState.displaySize,
        rotation: panelState.rotation,
        kind: "panel",
      });
    }

    // Each surrounding node also becomes an entity so it can later expose literacy information on hover.
    for (let index = 0; index < this.nodes.length; index += 1) {
      const node = this.nodes[index];
      const nodePos = this.getNodePosition(node, panelState?.pos || createVector(0, 0, 0), index);
      node.pos = nodePos.copy();

      this.entities.push({
        id: node.id,
        label: node.label,
        detail: node.detail,
        radius: node.radius + 10,
        hitRadius: node.radius + 18,
        hitPadding: 12,
        localPos: nodePos,
        node,
        kind: "node",
      });
    }
  }

  getEntities() {
    return this.entities;
  }

  getHoverLookup() {
    const items = [];

    if (this.panel) {
      items.push({
        id: this.panel.id,
        label: this.panel.label,
        detail: this.panel.detail,
      });
    }

    for (const node of this.nodes) {
      items.push({
        id: node.id,
        label: node.label,
        detail: node.detail,
      });
    }

    return items;
  }

  handlePointerClick(entityId) {
    if (!this.panel || entityId !== this.panel.id) {
      return false;
    }

    const assetCount = this.getPanelAssetPaths().length;
    if (assetCount < 2) {
      return false;
    }

    // Clicking the central media panel cycles between the available image variants.
    this.panel.activeImageIndex = (this.panel.activeImageIndex + 1) % assetCount;
    this.panel.image = this.getCurrentPanelImage();
    return true;
  }

  draw(hoveredId) {
    const panelEntity = this.entities.find((entity) => entity.kind === "panel");
    const nodeEntities = this.entities.filter((entity) => entity.kind === "node");

    if (panelEntity) {
      // Links are drawn before the panel so the panel itself stays visually dominant.
      for (const nodeEntity of nodeEntities) {
        const highlighted =
          hoveredId && (hoveredId === panelEntity.id || hoveredId === nodeEntity.id);
        this.drawLink(panelEntity.localPos, nodeEntity.localPos, highlighted);
      }

      this.drawPanel(panelEntity, hoveredId === panelEntity.id);
    }

    for (const entity of nodeEntities) {
      const isHovered = entity.id === hoveredId;
      this.drawNode(entity, isHovered);
    }
  }

  drawPanel(entity, isHovered) {
    const size = entity.displaySize;
    const hoverScale = isHovered ? 1.05 : 1;

    push();
    translate(entity.localPos.x, entity.localPos.y, entity.localPos.z);
    rotateY(entity.rotation.y);
    rotateX(entity.rotation.x);
    rotateZ(entity.rotation.z);

    push();
    noStroke();
    fill(this.config.accent[0], this.config.accent[1], this.config.accent[2], isHovered ? 22 : 10);
    plane(size.w * hoverScale + 8, size.h * hoverScale + 8);
    pop();

    push();
    if (this.panel?.image) {
      // Like the image case, the loaded picture is mapped as a texture onto a WEBGL plane.
      noStroke();
      tint(255, isHovered ? 255 : 236);
      texture(this.panel.image);
      plane(size.w * hoverScale, size.h * hoverScale);
      noTint();
    } else {
      noStroke();
      fill(this.config.accent[0], this.config.accent[1], this.config.accent[2], 32);
      plane(size.w * hoverScale, size.h * hoverScale);
    }
    pop();

    push();
    noFill();
    stroke(255, 255, 255, isHovered ? 182 : 82);
    strokeWeight(isHovered ? 1.2 : 0.9);
    plane(size.w * hoverScale + 3, size.h * hoverScale + 3);
    pop();
    pop();
  }

  drawLink(from, to, highlighted) {
    // The node links let the media case feel like a network of questions around the image.
    const color = highlighted ? this.config.accentAlt : this.config.accent;

    push();
    stroke(color[0], color[1], color[2], highlighted ? 176 : 76);
    strokeWeight(highlighted ? 1.6 : 0.9);
    line(from.x, from.y, from.z, to.x, to.y, to.z);
    pop();
  }

  drawNode(entity, isHovered) {
    const color = isHovered ? this.config.accentAlt : this.config.accent;
    const size = isHovered ? entity.node.radius * 1.45 : entity.node.radius;

    // Each node is rendered as a soft outer glow plus a denser inner core.
    push();
    translate(entity.localPos.x, entity.localPos.y, entity.localPos.z);
    noStroke();
    fill(color[0], color[1], color[2], isHovered ? 40 : 22);
    sphere(size * 1.6);
    fill(color[0], color[1], color[2], isHovered ? 220 : 178);
    sphere(size);
    pop();
  }

  getPanelState() {
    if (!this.panel) {
      return null;
    }

    // The panel orbits slowly so it feels inspectable rather than chaotic.
    const phase = frameCount * 0.0017;
    const pos = createVector(
      Math.cos(phase) * 26,
      Math.sin(phase * 0.84) * 18 - 6,
      Math.sin(phase * 1.08) * 34
    );
    const rotation = {
      y: Math.sin(phase * 0.7) * 0.3 + 0.12,
      x: Math.cos(phase * 0.55) * 0.12 - 0.06,
      z: Math.sin(phase * 0.92) * 0.08,
    };

    return {
      pos,
      rotation,
      displaySize: this.getPanelDisplaySize(),
    };
  }

  getNodePosition(node, panelPos, index) {
    const phase = frameCount * 0.0023 + node.phaseOffset;
    const ringRadius = node.ringRadius || 88;

    // Nodes orbit the panel rather than the world origin, so the whole system reads as one media cluster.
    return createVector(
      panelPos.x + Math.cos(phase) * ringRadius,
      panelPos.y + Math.sin(phase * 1.08) * 28 + node.verticalOffset,
      panelPos.z + Math.sin(phase) * ringRadius * 0.72 + node.depthOffset
    );
  }

  getPanelDisplaySize() {
    const image = this.panel?.image;
    const fallback = this.panel?.displayMax || 150;

    // The panel reserves a stable size even before the image finishes loading.
    if (!image || !image.width || !image.height) {
      return {
        w: fallback * 0.74,
        h: fallback,
        radius: fallback * 0.5,
      };
    }

    const scale = fallback / Math.max(image.width, image.height);
    const w = image.width * scale;
    const h = image.height * scale;

    // The displayed panel preserves aspect ratio while respecting the authored maximum dimension.
    return {
      w,
      h,
      radius: Math.max(w, h) * 0.48,
    };
  }

  getPanelAssetPaths() {
    // This method supports both the newer multi-image format and the older single-image fallback.
    if (Array.isArray(this.panel?.assetPaths)) {
      return this.panel.assetPaths;
    }

    if (Array.isArray(this.config.mediaPanel?.assetPaths)) {
      return this.config.mediaPanel.assetPaths;
    }

    if (this.panel?.assetPath) {
      return [this.panel.assetPath];
    }

    if (this.config.mediaPanel?.assetPath) {
      return [this.config.mediaPanel.assetPath];
    }

    return [];
  }

  getPanelImages() {
    const panelAssets = this.assets?.[this.config.mediaPanel?.id];
    if (Array.isArray(panelAssets)) {
      return panelAssets;
    }

    if (panelAssets) {
      return [panelAssets];
    }

    return [];
  }

  getCurrentPanelImage() {
    const images = this.panel?.images || this.getPanelImages();
    if (!images.length) {
      return null;
    }

    // If the preferred slot is empty, fall back to the first valid image so the panel never disappears unnecessarily.
    const activeIndex = this.panel?.activeImageIndex || 0;
    return images[activeIndex] || images.find(Boolean) || null;
  }

  getPanelCorners(localPos, size, rotation) {
    // Projected corners give the outer hover system an accurate hit area for the rotated panel plane.
    const corners = [
      createVector(-size.w / 2, -size.h / 2, 0),
      createVector(size.w / 2, -size.h / 2, 0),
      createVector(size.w / 2, size.h / 2, 0),
      createVector(-size.w / 2, size.h / 2, 0),
    ];

    return corners.map((corner) => {
      let rotated = this.rotateVectorY(corner, rotation.y);
      rotated = this.rotateVectorX(rotated, rotation.x);
      rotated = this.rotateVectorZ(rotated, rotation.z);
      return p5.Vector.add(localPos, rotated);
    });
  }

  rotateVectorX(vector, angle) {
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

window.MediaCaseScene = MediaCaseScene;
