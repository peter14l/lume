/**
 * Lume Manifest Schema
 * Defines the structure of manifest.json - the entry point for .lume bundles
 */
export interface Manifest {
    lume_version: string;
    format: 'lume';
    metadata: BookMetadata;
    cover: string;
    fonts?: FontConfig;
    chapters: ChapterIndex[];
    custom_scenes: CustomScene[];
    settings: BookSettings;
}
export interface BookMetadata {
    id: string;
    title: string;
    author: string;
    language: string;
    description?: string;
    publisher?: string;
    published_date?: string;
    isbn?: string;
    tags?: string[];
    reading_time_minutes?: number;
}
export interface FontConfig {
    body?: FontSpec;
    heading?: FontSpec;
}
export interface FontSpec {
    name: string;
    file: string;
    weight: number;
}
export interface ChapterIndex {
    id: string;
    title: string;
    order: number;
    file: string;
    scene: string;
    mood: string;
    word_count: number;
    reading_time_minutes?: number;
}
export interface BookSettings {
    default_font_size: number;
    default_ambient_volume: number;
    allow_particle_disable: boolean;
    allow_animation_disable: boolean;
}
export type BuiltInScene = 'forest' | 'ocean' | 'fire' | 'snow' | 'void' | 'desert' | 'city' | 'dawn';
export type Scene = BuiltInScene | string;
export type Mood = 'contemplative' | 'tense' | 'hopeful' | 'vast' | 'stormy' | 'calm' | 'smoldering' | 'blazing' | 'dying' | 'still' | 'blizzard' | 'thaw' | 'dreamlike' | 'nightmare' | 'awakening' | string;
export type Transition = 'fade' | 'dissolve' | 'wave_wash' | 'curtain_fall' | 'ember_scatter' | 'snowfall' | 'ink_bleed' | 'light_burst' | 'void_pull';
export interface CustomScene {
    id: string;
    label: string;
    bg_gradient: GradientConfig;
    overlay_gradient?: OverlayGradientConfig;
    particle: ParticleConfig;
    accent_color: string;
    glow_color: string;
    text_color: string;
    muted_text_color: string;
    ambient_motion: AmbientMotionConfig;
    vignette_color: string;
}
export interface GradientConfig {
    type: 'radial' | 'linear';
    origin?: [string, string];
    angle?: number;
    stops: ColorStop[];
}
export interface OverlayGradientConfig {
    color: string;
    opacity: number;
}
export interface ColorStop {
    color: string;
    position: string;
}
export interface ParticleConfig {
    type: 'firefly' | 'sea_drift' | 'ember' | 'snowflake' | 'void_dust' | 'sand' | 'rain' | 'light_mote' | 'dust';
    color: string;
    bloom_color?: string;
    density?: number;
    size_range?: [number, number];
    speed_range?: [number, number];
    direction?: 'up' | 'down' | 'left' | 'right' | 'random';
    drift?: 'sine' | 'random' | 'perlin' | 'none';
}
export interface AmbientMotionConfig {
    type: 'sine' | 'cosine' | 'noise' | 'brownian' | 'none';
    amplitude?: number;
    period?: number;
}
//# sourceMappingURL=manifest.d.ts.map