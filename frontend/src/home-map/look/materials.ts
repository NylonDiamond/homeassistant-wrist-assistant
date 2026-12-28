// The look's one material in three.js, and shapes made into what it draws
// (`HomeLookSurface.metal` in the app). Every opaque thing in the 3D view, a
// sofa, a wall or a carpet, is painted by the same material: its colour, how
// rough it is and which cloth, wood or stone it is made of are carried by its
// points, so a whole sofa of six materials is one draw and one shader.
//
// The materials' grey pictures are one small file (`look/materials.webp` beside
// the bundle), its squares one under another, asked for the first time a view
// or a picker's picture is made and kept decoded for the next. Until it is
// here things are drawn plain in their colours, and stay so if it never comes.

import * as THREE from "three";
import { lookFile } from "./files.js";
import { homeMapModelFit } from "../furniture-rules.js";
import { LookMesh } from "./mesh.js";
import { LOOK_SHADE, type LookPile } from "./pieces.js";
import { LOOK_TEXTURES, type LookPaint, type LookStyle, lookCloth, lookTinted } from "./style.js";

/** A picture's side, in pixels. */
const SIDE = 512;
const PICTURES = LOOK_TEXTURES.length - 1;

let pictures: Promise<Uint8Array<ArrayBuffer> | undefined> | undefined;

/** The materials' pictures as pixels, one after another. */
function loadPictures(base: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
  pictures ??= (async () => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = lookFile(base, "materials.webp");
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = SIDE;
    canvas.height = SIDE * PICTURES;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null || image.naturalWidth !== SIDE || image.naturalHeight !== canvas.height) return undefined;
    context.drawImage(image, 0, 0);
    return new Uint8Array(context.getImageData(0, 0, SIDE, canvas.height).data);
  })().catch(() => {
    // Asked for again by the next view.
    pictures = undefined;
    return undefined;
  });
  return pictures;
}

/** One drawing context's copy of the material: `opaque` paints everything,
 * and `lit` makes another of it that can shine, for a lamp's shade. */
export class LookSurface {
  private readonly shared = { lookMap: { value: LookSurface.blank() }, lookReady: { value: 0 } };
  readonly opaque = this.make();
  /** The same for thin cloth, seen from both its sides. */
  readonly cloth = this.make(THREE.DoubleSide);
  private gone = false;

  private static blank(): THREE.DataArrayTexture {
    const texture = new THREE.DataArrayTexture(new Uint8Array([128, 128, 188, 255]), 1, 1, 1);
    texture.needsUpdate = true;
    return texture;
  }

  /** `base` is the look folder's address; `ready` is told once the pictures
   * are here. */
  constructor(base: string, anisotropy: number, ready: () => void) {
    void loadPictures(base).then((data) => {
      if (data === undefined || this.gone) return;
      const texture = new THREE.DataArrayTexture(data, SIDE, SIDE, PICTURES);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = Math.min(anisotropy, 4);
      texture.needsUpdate = true;
      this.shared.lookMap.value.dispose();
      this.shared.lookMap.value = texture;
      this.shared.lookReady.value = 1;
      ready();
    });
  }

  /** Whether the pictures are here, or waited for: a picker's picture is not
   * drawn before. */
  static async loaded(base: string): Promise<void> {
    await loadPictures(base);
  }

  /** The material for something that shines, its own. */
  lit(): THREE.MeshStandardMaterial {
    return this.make(THREE.DoubleSide);
  }

  private make(side: THREE.Side = THREE.FrontSide): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({ side });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.shared);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
attribute vec4 lookTint;
attribute vec4 lookFinish;
varying vec3 vLookTint;
varying vec3 vLookFinish;
varying vec2 vLookUv;
flat varying float vLookLayer;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
vLookTint = lookTint.rgb;
vLookFinish = vec3(lookFinish.xy, lookFinish.z * 2.0);
vLookUv = uv;
vLookLayer = floor(lookFinish.w * 255.0 + 0.5);`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
uniform sampler2DArray lookMap;
uniform float lookReady;
varying vec3 vLookTint;
varying vec3 vLookFinish;
varying vec2 vLookUv;
flat varying float vLookLayer;
vec3 lookLinear(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }`)
        .replace("#include <color_fragment>", `vec3 lookPixel = texture(lookMap, vec3(vLookUv, max(vLookLayer - 1.0, 0.0))).rgb;
float lookOn = vLookLayer > 0.5 ? lookReady : 0.0;
diffuseColor.rgb *= lookLinear(vLookTint) * mix(vec3(1.0), lookLinear(lookPixel.bbb) * 1.62, lookOn);`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vLookFinish.x;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vLookFinish.y;")
        .replace("#include <normal_fragment_maps>", `{
  vec2 lookLean = (lookPixel.rg * 2.0 - 1.0) * vLookFinish.z * lookOn;
  vec3 lookP = -vViewPosition;
  vec3 lookX = dFdx(lookP), lookY = dFdy(lookP);
  vec2 lookU = dFdx(vLookUv), lookV = dFdy(vLookUv);
  vec3 lookA = cross(lookY, normal), lookB = cross(normal, lookX);
  vec3 lookT = lookA * lookU.x + lookB * lookV.x, lookS = lookA * lookU.y + lookB * lookV.y;
  float lookD = max(dot(lookT, lookT), dot(lookS, lookS));
  if (lookD > 0.0) {
    float lookK = inversesqrt(lookD);
    normal = normalize(normal + (lookT * lookLean.x + lookS * lookLean.y) * lookK);
  }
}`);
    };
    material.customProgramCacheKey = () => "home-look";
    return material;
  }

  dispose(): void {
    this.gone = true;
    this.shared.lookMap.value.dispose();
    this.opaque.dispose();
    this.cloth.dispose();
  }
}

/** A pile's shapes for the chip, those with one finish of shadow and glow as
 * one: `glow` is 0 for what never shines, 1 for a lamp's shade and 2 for a
 * screen. */
export interface LookDraw {
  geometry: THREE.BufferGeometry;
  casts: boolean;
  /** Thin cloth, drawn from both sides. */
  thin: boolean;
  glow: number;
}

/** `pile` as as few draws as it takes. */
export function lookDraws(pile: LookPile): LookDraw[] {
  const groups = new Map<string, { casts: boolean; thin: boolean; glow: number; items: LookPile["items"][number][] }>();
  for (const item of pile.items) {
    if (item.mesh.i.length === 0) continue;
    const thin = item.paint.texture === "linen" || item.paint.texture === "jersey" || item.paint.texture === "knit";
    const key = `${item.casts}|${thin}|${item.paint.glow}`;
    const group = groups.get(key);
    if (group === undefined) groups.set(key, { casts: item.casts, thin, glow: item.paint.glow, items: [item] });
    else group.items.push(item);
  }
  return [...groups.values()].map(({ casts, thin, glow, items }) => {
    const points = items.reduce((n, { mesh }) => n + mesh.count, 0), corners = items.reduce((n, { mesh }) => n + mesh.i.length, 0);
    const position = new Float32Array(points * 3), normal = new Int8Array(points * 4), uv = new Float32Array(points * 2);
    const tint = new Uint8Array(points * 4), finish = new Uint8Array(points * 4);
    const index = points > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
    let at = 0, corner = 0;
    const byte = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255);
    for (const { mesh, paint } of items) {
      position.set(mesh.p, at * 3);
      const layer = LOOK_TEXTURES.indexOf(paint.texture);
      const [r, g, b] = paint.tint.map(byte) as [number, number, number];
      const [rough, metal, bump] = [byte(paint.rough), byte(paint.metal), byte(paint.bump / 2)];
      for (let k = 0; k < mesh.count; k++) {
        const to = (at + k) * 4;
        for (let c = 0; c < 3; c++) normal[to + c] = Math.round(mesh.n[k * 3 + c]! * 127);
        uv[(at + k) * 2] = mesh.uv[k * 2]! * paint.repeats;
        uv[(at + k) * 2 + 1] = mesh.uv[k * 2 + 1]! * paint.repeats;
        tint[to] = r;
        tint[to + 1] = g;
        tint[to + 2] = b;
        finish[to] = rough;
        finish[to + 1] = metal;
        finish[to + 2] = bump;
        finish[to + 3] = layer;
      }
      for (const i of mesh.i) index[corner++] = i + at;
      at += mesh.count;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geometry.setAttribute("lookTint", new THREE.BufferAttribute(tint, 4, true));
    geometry.setAttribute("lookFinish", new THREE.BufferAttribute(finish, 4, true));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return { geometry, casts, thin, glow };
  });
}

/** The models' materials a thing's colours change, by name: the fabric ones, a
 * lamp's shade among them, take its `fabric` and the wood ones its `wood`, a
 * darker one that colour times its factor in each linear channel. Every other
 * material (white cloth, metal, glass, a plant) keeps the model's own colour. */
export const HOME_MAP_TINTED_MATERIALS: Readonly<Record<string, { part: "fabric" | "wood"; factor: number }>> = {
  carpet: { part: "fabric", factor: 1 },
  carpetBlue: { part: "fabric", factor: 1 },
  carpetDarker: { part: "fabric", factor: 0.645 },
  lamp: { part: "fabric", factor: 1 },
  wood: { part: "wood", factor: 1 },
  woodDark: { part: "wood", factor: 0.757 },
};

/** A thing the look has no piece for, from its catalog model at the size the
 * map gives it, in the look's own cloth and wood (`HomeLookModels.swift`).
 * `glows` is for a lamp holding a light, `screen` for a TV holding a device. */
export function lookModelPile(pile: LookPile, model: LookModel, size: readonly [number, number, number], style: LookStyle, colors: { fabric?: string | undefined; wood?: string | undefined }, glows: boolean, screen: boolean): LookPile {
  const s = homeMapModelFit(model.natural, size);
  for (const { p, n, i, name, tint } of model.parts) {
    const mesh = new LookMesh();
    for (let k = 0; k < p.length; k += 3) {
      const [nx, ny, nz] = [n[k]! / s.x, n[k + 1]! / s.y, n[k + 2]! / s.z], l = Math.hypot(nx, ny, nz) || 1;
      mesh.point(p[k]! * s.x, p[k + 1]! * s.y, p[k + 2]! * s.z, nx / l, ny / l, nz / l);
    }
    mesh.i = i;
    pile.add(mesh.laid(), modelPaint(name, tint, style, colors, glows, screen));
  }
  return pile;
}

function modelPaint(name: string, tint: readonly [number, number, number], style: LookStyle, { fabric, wood }: { fabric?: string | undefined; wood?: string | undefined }, glows: boolean, screen: boolean): LookPaint {
  const rule = Object.hasOwn(HOME_MAP_TINTED_MATERIALS, name) ? HOME_MAP_TINTED_MATERIALS[name] : undefined;
  if (name === "lamp" && glows) return lookTinted(LOOK_SHADE, fabric);
  if (rule !== undefined) {
    const paint = rule.part === "fabric" ? lookTinted(lookCloth(style.colours.chair, "linen", 2.6), fabric) : lookTinted(style.woodPaint, wood);
    const factor = rule.factor ** (1 / 2.2);
    return { ...paint, tint: [paint.tint[0] * factor, paint.tint[1] * factor, paint.tint[2] * factor] };
  }
  if (name === "carpetWhite") return style.pillowPaint;
  const metal = name.startsWith("metal");
  return { tint, texture: "plain", rough: metal ? 0.4 : 0.6, metal: metal ? 0.4 : 0, bump: 0, repeats: 1, glow: screen && name === "metal" ? 2 : 0 };
}

/** A catalog model as points: its natural width, depth and height, and its
 * parts by material, its foot's middle at the origin. */
export interface LookModel {
  natural: [number, number, number];
  parts: { name: string; tint: [number, number, number]; p: number[]; n: number[]; i: number[] }[];
}

/** A loaded model read once into points, so its own buffers can go. */
export function lookModelOf(scene: THREE.Object3D): LookModel {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene), size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3());
  const parts: LookModel["parts"] = [];
  const v = new THREE.Vector3(), turn = new THREE.Matrix3();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const { position, normal } = mesh.geometry.attributes, index = mesh.geometry.index;
    if (position === undefined) return;
    turn.getNormalMatrix(mesh.matrixWorld);
    const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial | undefined;
    const color = material?.color?.clone().convertLinearToSRGB();
    const part: LookModel["parts"][number] = { name: material?.name ?? "", tint: color === undefined ? [0.6, 0.57, 0.53] : [color.r, color.g, color.b], p: [], n: [], i: [] };
    for (let k = 0; k < position.count; k++) {
      v.fromBufferAttribute(position, k).applyMatrix4(mesh.matrixWorld);
      part.p.push(v.x - centre.x, v.y - box.min.y, v.z - centre.z);
      if (normal === undefined) v.set(0, 1, 0);
      else v.fromBufferAttribute(normal, k).applyMatrix3(turn).normalize();
      part.n.push(v.x, v.y, v.z);
    }
    for (let k = 0; k < (index?.count ?? position.count); k++) part.i.push(index === null || index === undefined ? k : index.getX(k));
    parts.push(part);
  });
  return { natural: [size.x, size.z, size.y], parts };
}
