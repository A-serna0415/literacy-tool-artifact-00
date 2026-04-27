// -----------------------------------------------------------------------------
// IMAGE CASE SCENE
// This scene turns the image case into two orbiting fragment swarms: one urban
// set and one portrait/family set.
// -----------------------------------------------------------------------------
class ImageCaseScene {
  constructor(config, assets) {
    this.config = config;
    this.assets = assets;
    this.fragments = [];
    this.entities = [];
    // Each group gets its own orbital center, spatial radius, and speed so the two image families stay distinct.
    this.groupConfigs = {
      urban: {
        center: createVector(-62, -16, 26),
        radius: createVector(108, 42, 84),
        speed: 0.0024,
      },
      portrait: {
        center: createVector(62, 20, -34),
        radius: createVector(94, 48, 98),
        speed: -0.002,
      },
    };
  }

  init() {
    const counts = this.countGroups();
    const seen = {};

    // At init time, each fragment gets animation metadata that is reused every frame.
    this.fragments = this.config.fragmentSpecs.map((fragment) => {
      const group = fragment.group || "urban";
      const localIndex = seen[group] || 0;
      seen[group] = localIndex + 1;

      return {
        ...fragment,
        image: this.assets?.[fragment.id] || null,
        localIndex,
        localCount: counts[group] || 1,
        phaseOffset: (localIndex / Math.max(counts[group] || 1, 1)) * Math.PI * 2,
        spinOffset: random(Math.PI * 2),
        tiltX: random(-0.22, 0.22),
        tiltY: random(-0.42, 0.42),
        tiltZ: random(-0.16, 0.16),
        wobble: random(4, 10),
      };
    });
    this.update();
  }

  setAssets(assets) {
    // Images are loaded asynchronously, so this method injects them after the scene already exists.
    this.assets = assets;

    for (const fragment of this.fragments) {
      fragment.image = this.assets?.[fragment.id] || fragment.image || null;
    }
  }

  update() {
    for (const fragment of this.fragments) {
      fragment.image = this.assets?.[fragment.id] || fragment.image || null;
    }

    // Entities are the hoverable and clickable version of fragments used by the outer sketch.
    this.entities = this.fragments.map((fragment, index) => {
      const displaySize = this.getDisplaySize(fragment);
      const localPos = this.getFragmentPosition(fragment, index);
      const rotation = this.getFragmentRotation(fragment, index);

      return {
        id: fragment.id,
        label: fragment.label,
        detail: fragment.detail,
        radius: displaySize.radius,
        hitRadius: Math.hypot(displaySize.w, displaySize.h) * 0.5,
        hitPadding: 16,
        hitPolygonLocal: this.getFragmentCorners(localPos, displaySize, rotation),
        localPos,
        displaySize,
        rotation,
        fragment,
      };
    });
  }

  getEntities() {
    return this.entities;
  }

  getHoverLookup() {
    return this.fragments.map((fragment) => ({
      id: fragment.id,
      label: fragment.label,
      detail: fragment.detail,
    }));
  }

  handlePointerClick(entityId) {
    const currentIndex = this.fragments.findIndex((item) => item.id === entityId);
    if (currentIndex < 0) {
      return false;
    }

    // Clicking any fragment opens the full fragment sequence in the top preview gallery.
    return {
      type: "open-image-preview",
      preview: {
        currentIndex,
        items: this.fragments.map((fragment) => ({
          label: fragment.label,
          src: fragment.assetPath,
        })),
      },
    };
  }

  draw(hoveredId) {
    for (let index = 0; index < this.entities.length; index += 1) {
      const entity = this.entities[index];
      const isHovered = entity.id === hoveredId;
      this.drawFragment(entity, index, isHovered);
    }
  }

  drawFragment(entity, index, isHovered) {
    const fragment = entity.fragment;
    const current = entity.localPos;
    const orbit = this.groupConfigs[fragment.group] || this.groupConfigs.urban;
    const size = entity.displaySize;
    const hoverScale = isHovered ? 1.06 : 1;
    const rotation = entity.rotation;

    push();
    // A guide line from the group center helps the user read each image as part of a larger field.
    stroke(this.config.accent[0], this.config.accent[1], this.config.accent[2], isHovered ? 74 : 34);
    strokeWeight(isHovered ? 1 : 0.7);
    line(orbit.center.x, orbit.center.y, orbit.center.z, current.x, current.y, current.z);
    pop();

    push();
    translate(current.x, current.y, current.z);
    rotateY(rotation.y);
    rotateX(rotation.x);
    rotateZ(rotation.z);

    push();
    noStroke();
    fill(255, 255, 255, isHovered ? 22 : 10);
    plane(size.w * hoverScale + 8, size.h * hoverScale + 8);
    pop();

    push();
    if (fragment.image) {
      // When the source image is ready, it becomes a texture mapped onto a WEBGL plane.
      noStroke();
      tint(255, isHovered ? 255 : 232);
      texture(fragment.image);
      plane(size.w * hoverScale, size.h * hoverScale);
      noTint();
    } else {
      noStroke();
      fill(this.config.accent[0], this.config.accent[1], this.config.accent[2], 28);
      plane(size.w * hoverScale, size.h * hoverScale);
    }
    pop();

    push();
    noFill();
    stroke(255, 255, 255, isHovered ? 170 : 72);
    strokeWeight(isHovered ? 1.2 : 0.8);
    plane(size.w * hoverScale + 3, size.h * hoverScale + 3);
    pop();
    pop();
  }

  getFragmentPosition(fragment, index) {
    const orbit = this.groupConfigs[fragment.group] || this.groupConfigs.urban;
    const phase = frameCount * orbit.speed + fragment.phaseOffset;
    const wobble = fragment.wobble;
    const count = Math.max(fragment.localCount || 1, 1);
    const centerIndex = (count - 1) / 2;
    const spreadIndex = fragment.localIndex - centerIndex;
    const ringScale = 0.82 + (fragment.localIndex / count) * 0.34;
    const verticalOffset = spreadIndex * 11;
    const depthOffset = spreadIndex * 7;

    // The position combines a shared orbit, local staggering, and a small wobble so the set never looks too rigid.
    return createVector(
      orbit.center.x + Math.cos(phase) * orbit.radius.x * ringScale + Math.sin(phase * 1.43 + index * 0.3) * wobble,
      orbit.center.y + Math.sin(phase * 0.92 + fragment.phaseOffset * 0.6) * orbit.radius.y + verticalOffset,
      orbit.center.z + Math.sin(phase * 1.14 + fragment.phaseOffset) * orbit.radius.z * ringScale + Math.cos(phase * 1.32) * wobble + depthOffset
    );
  }

  getFragmentRotation(fragment, index) {
    // Tiny rotations stop the image planes from behaving like flat cards pasted into space.
    return {
      y: fragment.tiltY + sin(frameCount * 0.008 + fragment.spinOffset) * 0.22,
      x: fragment.tiltX + cos(frameCount * 0.007 + fragment.spinOffset * 0.7) * 0.12,
      z: fragment.tiltZ + sin(frameCount * 0.006 + index * 0.3) * 0.08,
    };
  }

  getFragmentCorners(localPos, size, rotation) {
    // Hover detection needs the four rotated corners of the image plane, not just its center point.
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

  getDisplaySize(fragment) {
    const image = fragment.image;
    const fallback = fragment.displayMax || 82;

    // If the image is still loading, we keep a believable placeholder size so the layout stays stable.
    if (!image || !image.width || !image.height) {
      return {
        w: fallback * 0.78,
        h: fallback,
        radius: fallback * 0.5,
      };
    }

    const scale = fallback / Math.max(image.width, image.height);
    const w = image.width * scale;
    const h = image.height * scale;

    // The largest image side is clamped to `displayMax`, preserving the original aspect ratio.
    return {
      w,
      h,
      radius: Math.max(w, h) * 0.48,
    };
  }

  countGroups() {
    const counts = {};

    // Group counts are used to distribute phase offsets evenly inside each swarm.
    for (const fragment of this.config.fragmentSpecs) {
      const group = fragment.group || "urban";
      counts[group] = (counts[group] || 0) + 1;
    }

    return counts;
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

window.ImageCaseScene = ImageCaseScene;
