export type SvgIconCategory =
  | 'Extracted HTML'
  | 'Navigation'
  | 'Playback'
  | 'Actions'
  | 'Media Badges'
  | 'Brand';

export interface SvgPathNode {
  type: 'path';
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  fillRule?: 'evenodd' | 'nonzero';
  clipRule?: 'evenodd' | 'nonzero';
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeLinejoin?: 'round' | 'miter' | 'bevel';
}

export interface SvgRectNode {
  type: 'rect';
  x?: number;
  y?: number;
  width: number;
  height: number;
  rx?: number;
  ry?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}

export interface SvgCircleNode {
  type: 'circle';
  cx: number;
  cy: number;
  r: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}

export interface SvgLineNode {
  type: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'round' | 'butt' | 'square';
}

export interface SvgPolylineNode {
  type: 'polyline';
  points: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeLinejoin?: 'round' | 'miter' | 'bevel';
}

export type SvgShapeNode =
  | SvgPathNode
  | SvgRectNode
  | SvgCircleNode
  | SvgLineNode
  | SvgPolylineNode;

export interface SvgIconAsset {
  id: string;
  name: string;
  title: string;
  category: SvgIconCategory;
  source: 'Extracted from HTML' | 'Streaming UI Kit';
  viewBox: string;
  defaultStyle: 'fill' | 'stroke' | 'brand';
  description: string;
  shapes: SvgShapeNode[];
}

export const SVG_ICON_CATALOG: SvgIconAsset[] = [
  // === 1-8: EXACT SVG ICONS EXTRACTED FROM PRIME VIDEO HTML ===
  {
    id: 'prime-video-apptile',
    name: 'Prime Video Apptile',
    title: 'Prime Video Apptile',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 825 825',
    defaultStyle: 'brand',
    description:
      'Official Prime Video rounded-square app icon extracted from the deep-link banner.',
    shapes: [
      {
        type: 'rect',
        width: 825,
        height: 825,
        rx: 146.96,
        ry: 146.96,
        fill: '#0578ff',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M204.52,507.61c-2.11,0-3.44-1.01-3.99-3.02l-29.83-107.34c-.37-1.19-.27-2.15.27-2.89.55-.73,1.47-1.1,2.75-1.1h23.23c2.02,0,3.3,1.05,3.85,3.16l17.87,80.95h1.1l17.87-80.95c.55-2.11,1.83-3.16,3.85-3.16h23.23c1.28,0,2.2.37,2.75,1.1.55.73.64,1.7.28,2.89l-29.83,107.34c-.55,2.02-1.88,3.02-3.99,3.02h-29.41Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M289.29,507.61c-1.1,0-1.97-.32-2.61-.96-.64-.64-.96-1.51-.96-2.61v-107.2c0-1.1.32-1.97.96-2.61.64-.64,1.51-.96,2.61-.96h21.99c2.38,0,3.57,1.19,3.57,3.57v107.2c0,1.1-.32,1.97-.96,2.61-.64.64-1.51.96-2.61.96h-21.99ZM300.28,384.32c-4.76,0-8.8-1.56-12.1-4.67-3.3-3.12-4.95-7.24-4.95-12.37s1.6-9.35,4.81-12.37c3.3-3.11,7.38-4.67,12.23-4.67s8.89,1.56,12.1,4.67c3.3,3.03,4.95,7.15,4.95,12.37s-1.65,9.25-4.95,12.37c-3.3,3.12-7.33,4.67-12.1,4.67Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M371.41,510.36c-7.79,0-14.66-2.47-20.62-7.42-5.96-5.04-10.58-12.05-13.88-21.03-3.21-9.07-4.81-19.56-4.81-31.48s1.6-22.36,4.81-31.34c3.3-9.07,7.93-16.08,13.88-21.03,5.96-5.04,12.83-7.56,20.62-7.56,6.14,0,11.5,1.56,16.08,4.67,4.58,3.12,8.57,7.88,11.96,14.29h1.1v-49.48c0-1.1.32-1.97.96-2.61s1.51-.96,2.61-.96h21.99c1.01,0,1.83.37,2.47,1.1.73.64,1.1,1.47,1.1,2.47v144.04c0,.92-.37,1.74-1.1,2.47-.64.73-1.47,1.1-2.47,1.1h-18.14c-2.01,0-3.3-1.19-3.85-3.57l-2.75-13.47h-1.1c-2.47,5.96-6.37,10.77-11.68,14.43-5.22,3.57-10.95,5.36-17.18,5.36ZM381.58,485.89c6.23,0,11.04-3.07,14.43-9.21,3.39-6.14,5.09-14.89,5.09-26.25s-1.7-20.11-5.09-26.25c-3.39-6.14-8.2-9.21-14.43-9.21s-11,3.07-14.29,9.21-4.95,14.89-4.95,26.25,1.65,20.11,4.95,26.25c3.3,6.14,8.06,9.21,14.29,9.21Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M445.56,451.26c0-11.64,2.11-22.04,6.32-31.2,4.31-9.26,10.22-16.49,17.73-21.72,7.51-5.22,16.08-7.83,25.7-7.83s17.45,2.52,24.6,7.56c7.24,5.04,12.83,12.05,16.77,21.03,4.03,8.89,6.05,19.06,6.05,30.51v5.77c0,1.1-.37,1.97-1.1,2.61-.64.64-1.56.96-2.75.96h-62.81c1.37,18.87,7.79,28.31,19.24,28.31,9.44,0,15.3-4.9,17.59-14.71.55-2.29,1.93-3.21,4.12-2.75l20.34,4.54c2.47.55,3.3,2.01,2.47,4.4-3.48,10.17-9.07,18-16.77,23.5-7.7,5.41-16.95,8.11-27.76,8.11-9.71,0-18.33-2.47-25.84-7.42-7.51-4.95-13.38-11.91-17.59-20.89-4.22-8.98-6.32-19.24-6.32-30.79ZM513.05,439.71c-.83-8.61-2.75-15.12-5.77-19.52-2.93-4.4-6.92-6.6-11.96-6.6s-9.12,2.24-12.51,6.73c-3.3,4.49-5.45,10.95-6.46,19.38h36.7Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M603.87,510.36c-9.26,0-17.64-2.61-25.15-7.84-7.51-5.22-13.47-12.37-17.87-21.44-4.31-9.16-6.46-19.38-6.46-30.65s2.15-21.44,6.46-30.51c4.4-9.16,10.35-16.36,17.87-21.58,7.51-5.22,15.9-7.83,25.15-7.83s17.78,2.61,25.29,7.83c7.61,5.22,13.56,12.42,17.87,21.58,4.4,9.07,6.6,19.24,6.6,30.51s-2.2,21.49-6.6,30.65c-4.31,9.07-10.26,16.22-17.87,21.44-7.51,5.22-15.94,7.84-25.29,7.84ZM603.87,486.99c6.32,0,11.13-3.11,14.43-9.35,3.39-6.32,5.09-15.39,5.09-27.21s-1.7-20.84-5.09-27.07c-3.3-6.32-8.11-9.48-14.43-9.48s-11,3.16-14.29,9.48c-3.3,6.23-4.95,15.26-4.95,27.07s1.65,20.89,4.95,27.21c3.3,6.23,8.06,9.35,14.29,9.35Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M166.07,355.64c-.92,0-1.74-.37-2.47-1.1-.73-.64-1.1-1.47-1.1-2.47v-142.94c0-1.01.37-1.83,1.1-2.47.73-.73,1.56-1.1,2.47-1.1h18.14c2.02,0,3.3,1.19,3.85,3.57l2.75,13.47h1.1c2.47-5.96,6.32-10.72,11.55-14.29,5.31-3.67,11.09-5.5,17.32-5.5,7.79,0,14.66,2.52,20.62,7.56,5.96,4.95,10.54,11.96,13.74,21.03,3.3,8.98,4.95,19.43,4.95,31.34s-1.65,22.4-4.95,31.47c-3.21,8.98-7.79,15.99-13.74,21.03-5.96,4.95-12.83,7.42-20.62,7.42-6.14,0-11.5-1.56-16.08-4.67-4.58-3.12-8.57-7.88-11.96-14.29h-1.1v48.38c0,1.01-.37,1.83-1.1,2.47-.64.73-1.47,1.1-2.47,1.1h-21.99ZM191.09,262.73c0,11.36,1.7,20.11,5.09,26.25,3.39,6.14,8.2,9.21,14.43,9.21s11-3.07,14.29-9.21c3.3-6.14,4.95-14.89,4.95-26.25s-1.65-20.11-4.95-26.25c-3.3-6.14-8.06-9.21-14.29-9.21s-11.04,3.07-14.43,9.21c-3.39,6.14-5.09,14.89-5.09,26.25Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M340.69,232.21c-.27,1.1-.87,1.79-1.79,2.06-.82.28-1.88.14-3.16-.41-3.21-1.38-5.87-2.38-7.97-3.02-2.11-.73-4.4-1.1-6.87-1.1-5.68,0-9.99,2.11-12.92,6.32-2.93,4.12-4.4,10.17-4.4,18.14v62.12c0,1.01-.32,1.88-.96,2.61-.64.64-1.51.96-2.61.96h-21.99c-.92,0-1.74-.37-2.47-1.1-.73-.73-1.1-1.56-1.1-2.47v-107.2c0-1.1.32-1.97.96-2.61.73-.64,1.6-.96,2.61-.96h18.14c1.1,0,1.97.32,2.61.96.64.64,1.05,1.51,1.24,2.61l2.75,13.47h1.1c2.47-6.32,6.05-11.13,10.72-14.43,4.67-3.39,10.17-5.08,16.49-5.08,4.86,0,9.25.91,13.19,2.75,1.01.55,1.61,1.24,1.79,2.06.27.73.23,1.79-.14,3.16l-5.22,21.17Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M358.28,319.9c-1.1,0-1.97-.32-2.61-.96-.64-.64-.96-1.51-.96-2.61v-107.2c0-1.1.32-1.97.96-2.61.64-.64,1.51-.96,2.61-.96h21.99c2.38,0,3.58,1.19,3.58,3.57v107.2c0,1.1-.32,1.97-.96,2.61-.64.64-1.51.96-2.61.96h-21.99ZM369.27,196.62c-4.76,0-8.8-1.56-12.09-4.67-3.3-3.12-4.95-7.24-4.95-12.37s1.6-9.35,4.81-12.37c3.3-3.12,7.38-4.67,12.23-4.67s8.89,1.56,12.1,4.67c3.3,3.02,4.95,7.15,4.95,12.37s-1.65,9.25-4.95,12.37c-3.3,3.12-7.33,4.67-12.1,4.67Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M405.79,319.9c-.92,0-1.74-.37-2.48-1.1-.73-.73-1.1-1.56-1.1-2.47v-107.2c0-1.1.32-1.97.96-2.61.73-.64,1.6-.96,2.61-.96h18.14c2.11,0,3.39,1.19,3.85,3.57l2.75,13.47h1.1c2.48-6.41,6.05-11.32,10.72-14.71s10.17-5.09,16.49-5.09c6.69,0,12.46,1.74,17.32,5.22,4.86,3.48,8.57,8.34,11.13,14.57h1.1c4.12-6.6,8.71-11.55,13.74-14.84,5.13-3.3,10.86-4.95,17.18-4.95,6.78,0,12.65,1.83,17.59,5.5,5.04,3.66,8.84,8.93,11.41,15.81,2.66,6.78,3.99,14.8,3.99,24.05v68.17c0,1.01-.32,1.88-.96,2.61-.64.64-1.51.96-2.61.96h-21.99c-.91,0-1.74-.37-2.47-1.1-.73-.73-1.1-1.56-1.1-2.47v-65.97c0-6.78-1.28-11.96-3.85-15.53-2.57-3.57-6.23-5.36-11-5.36-5.41,0-9.53,2.11-12.37,6.32-2.75,4.22-4.12,10.35-4.12,18.42v62.12c0,1.01-.32,1.88-.96,2.61-.64.64-1.51.96-2.61.96h-21.99c-.92,0-1.74-.37-2.47-1.1-.73-.73-1.1-1.56-1.1-2.47v-65.97c0-6.78-1.28-11.96-3.85-15.53-2.57-3.57-6.23-5.36-11-5.36-5.41,0-9.53,2.11-12.37,6.32-2.75,4.22-4.12,10.35-4.12,18.42v62.12c0,1.01-.32,1.88-.96,2.61-.64.64-1.51.96-2.61.96h-21.99Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M565.33,263.55c0-11.64,2.11-22.04,6.32-31.2,4.31-9.26,10.22-16.49,17.73-21.71,7.51-5.22,16.08-7.84,25.7-7.84s17.45,2.52,24.6,7.56c7.24,5.04,12.83,12.05,16.77,21.03,4.03,8.89,6.05,19.06,6.05,30.51v5.77c0,1.1-.36,1.97-1.1,2.61-.64.64-1.56.96-2.75.96h-62.81c1.38,18.88,7.79,28.31,19.24,28.31,9.44,0,15.3-4.9,17.59-14.71.55-2.29,1.92-3.21,4.12-2.75l20.34,4.54c2.47.55,3.3,2.02,2.47,4.4-3.48,10.17-9.07,18.01-16.77,23.5-7.7,5.41-16.95,8.11-27.76,8.11-9.71,0-18.33-2.47-25.84-7.42-7.51-4.95-13.38-11.91-17.59-20.89-4.22-8.98-6.32-19.24-6.32-30.79ZM632.81,252.01c-.82-8.61-2.75-15.12-5.77-19.52-2.93-4.4-6.92-6.6-11.96-6.6s-9.12,2.25-12.51,6.74c-3.3,4.49-5.45,10.95-6.46,19.38h36.7Z',
      },
      {
        type: 'path',
        fill: '#ffffff',
        d: 'M533.86,636.16c-19.21,8.41-40.02,14.89-62.44,19.46-22.42,4.57-45,6.85-67.73,6.85-26.79,0-53.2-3.22-79.26-9.65-26.06-6.44-50.37-16.12-72.95-29.04-22.58-12.92-41.6-28.94-57.07-48.03-3.84-4.77-6.28-8.78-7.32-11.99-1.14-3.64-.73-6.23,1.25-7.79,1.45-1.14,3.35-1.3,5.68-.47,2.34.83,5.42,2.75,9.26,5.76,17.85,14.33,38.2,26.21,61.04,35.66,22.84,9.44,46.69,16.43,71.55,20.94,24.86,4.52,49.75,6.77,74.66,6.77,20.97,0,41.83-1.51,62.6-4.52,20.76-3.01,40.02-7.11,57.77-12.3,17.75-5.19,32.85-11.11,45.31-17.75,3.95-2.08,7.01-3.38,9.18-3.9,2.18-.52,4.05,0,5.61,1.56,1.14,1.35,1.71,2.7,1.71,4.05,0,3.64-3.48,8.51-10.43,14.64-13.08,11.42-29.22,21.34-48.43,29.75ZM555.66,563.75c2.18-2.08,5.45-4.31,9.81-6.7,11.83-6.22,24.34-9.34,37.53-9.34,6.75,0,13.47.93,20.16,2.8,6.7,1.87,11.03,4.25,13,7.16,2.08,3.01,2.85,7.99,2.34,14.95-.52,6.96-1.92,13.6-4.2,19.93-4.15,12.25-11.37,22.83-21.64,31.76-5.71,5.29-10.07,7.94-13.08,7.94-1.14,0-2.18-.47-3.11-1.4-1.45-1.35-1.97-3.02-1.56-4.99.41-1.97,1.66-4.67,3.74-8.1,5.4-8.51,9.68-17.28,12.85-26.32,3.17-9.03,3.81-14.95,1.95-17.75-1.24-1.77-4.36-2.98-9.34-3.66-4.98-.68-10.85-.78-17.6-.31-6.75.47-13.24,1.38-19.47,2.72-3.84.73-6.8.96-8.88.7-2.08-.26-3.48-1.22-4.2-2.88-1.04-2.29-.47-4.47,1.71-6.54h0Z',
      },
    ],
  },
  {
    id: 'caret-down',
    name: 'Caret Down',
    title: 'Caret Down',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Dropdown menu disclosure chevron extracted from navigation triggers.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        d: 'M6.643 9.069 C 6.113 9.256,5.857 9.918,6.113 10.444 C 6.174 10.570,6.942 11.363,8.829 13.245 C 11.219 15.629,11.478 15.876,11.657 15.935 C 11.906 16.017,12.094 16.017,12.343 15.935 C 12.522 15.876,12.781 15.629,15.171 13.245 C 18.046 10.377,18.001 10.429,17.999 9.982 C 17.998 9.669,17.903 9.462,17.661 9.249 C 17.449 9.062,17.278 9.000,16.980 9.001 C 16.582 9.002,16.576 9.008,14.210 11.371 L 12.000 13.579 9.770 11.354 C 7.753 9.343,7.521 9.124,7.343 9.065 C 7.101 8.985,6.876 8.986,6.643 9.069',
      },
    ],
  },
  {
    id: 'caret-right',
    name: 'Caret Right',
    title: 'Caret Right',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Right directional chevron extracted from Browse All subscription rows.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        d: 'M9.758 6.054 C 9.416 6.147,9.160 6.395,9.061 6.729 C 8.985 6.987,8.985 7.053,9.063 7.323 C 9.125 7.532,9.207 7.620,11.353 9.770 L 13.578 12.000 11.354 14.230 C 9.343 16.247,9.124 16.479,9.065 16.657 C 8.936 17.047,9.021 17.423,9.300 17.702 C 9.602 18.005,10.053 18.078,10.444 17.887 C 10.570 17.826,11.363 17.058,13.245 15.171 C 15.629 12.781,15.876 12.522,15.935 12.343 C 16.017 12.094,16.017 11.906,15.935 11.657 C 15.876 11.478,15.631 11.221,13.268 8.853 C 11.507 7.087,10.608 6.214,10.484 6.148 C 10.252 6.024,9.992 5.990,9.758 6.054',
      },
    ],
  },
  {
    id: 'channels',
    name: 'Channels (Subscriptions)',
    title: 'Channels',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Add-on Channels & Subscriptions grid-plus icon extracted from top nav.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        d: 'M2.664 2.063 C 2.436 2.146,2.257 2.297,2.131 2.511 L 2.020 2.700 2.020 6.500 L 2.020 10.300 2.131 10.489 C 2.192 10.592,2.301 10.723,2.374 10.778 C 2.675 11.008,2.531 11.000,6.498 11.000 C 10.604 11.000,10.387 11.015,10.701 10.701 C 11.015 10.387,11.000 10.604,11.000 6.500 C 11.000 2.396,11.015 2.613,10.701 2.299 C 10.386 1.984,10.606 2.000,6.483 2.003 C 3.408 2.005,2.795 2.015,2.664 2.063 M13.664 2.063 C 13.436 2.146,13.257 2.297,13.131 2.511 L 13.020 2.700 13.020 6.500 L 13.020 10.300 13.131 10.489 C 13.192 10.592,13.301 10.723,13.374 10.778 C 13.675 11.008,13.531 11.000,17.498 11.000 C 21.604 11.000,21.387 11.015,21.701 10.701 C 22.015 10.387,22.000 10.604,22.000 6.500 C 22.000 2.396,22.015 2.613,21.701 2.299 C 21.386 1.984,21.606 2.000,17.483 2.003 C 14.408 2.005,13.795 2.015,13.664 2.063 M9.000 6.500 L 9.000 9.000 6.500 9.000 L 4.000 9.000 4.000 6.500 L 4.000 4.000 6.500 4.000 L 9.000 4.000 9.000 6.500 M20.000 6.500 L 20.000 9.000 17.500 9.000 L 15.000 9.000 15.000 6.500 L 15.000 4.000 17.500 4.000 L 20.000 4.000 20.000 6.500 M2.664 13.063 C 2.436 13.146,2.257 13.297,2.131 13.511 L 2.020 13.700 2.020 17.500 L 2.020 21.300 2.131 21.489 C 2.192 21.592,2.301 21.723,2.374 21.778 C 2.675 22.008,2.531 22.000,6.498 22.000 C 10.604 22.000,10.387 22.015,10.701 21.701 C 11.015 21.387,11.000 21.604,11.000 17.500 C 11.000 13.396,11.015 13.613,10.701 13.299 C 10.386 12.984,10.606 13.000,6.483 13.003 C 3.408 13.005,2.795 13.015,2.664 13.063 M17.240 13.035 C 16.941 13.133,16.694 13.350,16.572 13.620 C 16.508 13.762,16.499 13.933,16.488 15.150 L 16.475 16.520 15.116 16.520 C 13.625 16.520,13.618 16.521,13.341 16.765 C 12.904 17.148,12.897 17.822,13.325 18.228 C 13.605 18.494,13.637 18.499,15.128 18.512 L 16.475 18.525 16.488 19.872 C 16.499 21.067,16.508 21.238,16.572 21.380 C 16.732 21.736,17.127 21.999,17.500 21.999 C 17.873 21.999,18.268 21.736,18.428 21.380 C 18.492 21.238,18.501 21.067,18.512 19.872 L 18.525 18.525 19.872 18.512 C 21.363 18.499,21.395 18.494,21.675 18.228 C 22.103 17.822,22.096 17.148,21.659 16.765 C 21.382 16.521,21.375 16.520,19.884 16.520 L 18.525 16.520 18.512 15.150 C 18.501 13.933,18.492 13.762,18.428 13.620 C 18.337 13.417,18.145 13.216,17.943 13.112 C 17.771 13.024,17.399 12.983,17.240 13.035 M9.000 17.500 L 9.000 20.000 6.500 20.000 L 4.000 20.000 4.000 17.500 L 4.000 15.000 6.500 15.000 L 9.000 15.000 9.000 17.500',
      },
    ],
  },
  {
    id: 'store-bag',
    name: 'Store Bag',
    title: 'Store',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Prime Video Store rent/buy bag icon extracted from dynamic nav.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        d: 'M9.503 2.041 C 8.483 2.217,7.556 2.976,7.202 3.925 C 7.027 4.393,7.001 4.639,7.001 5.849 L 7.000 6.998 4.869 7.009 L 2.738 7.020 2.539 7.122 C 2.312 7.239,2.102 7.491,2.040 7.720 C 2.011 7.828,2.002 9.427,2.011 12.809 C 2.024 17.275,2.031 17.766,2.092 18.013 C 2.358 19.085,2.821 19.909,3.550 20.605 C 4.122 21.152,4.727 21.515,5.465 21.754 C 6.194 21.990,5.896 21.980,12.000 21.980 C 18.104 21.980,17.806 21.990,18.535 21.754 C 20.034 21.268,21.241 20.077,21.737 18.593 C 21.990 17.837,21.974 18.211,21.989 12.804 C 22.004 7.245,22.024 7.622,21.702 7.300 C 21.400 6.998,21.420 7.000,19.073 7.000 L 17.000 7.000 17.000 5.858 C 17.000 4.609,16.970 4.349,16.766 3.849 C 16.499 3.193,15.964 2.633,15.296 2.312 C 14.674 2.013,14.813 2.026,12.120 2.016 C 10.789 2.011,9.611 2.023,9.503 2.041 M14.340 4.066 C 14.593 4.153,14.847 4.407,14.934 4.660 C 14.989 4.822,15.000 5.033,15.000 5.927 L 15.000 7.000 12.000 7.000 L 9.000 7.000 9.000 5.927 C 9.000 4.691,9.021 4.577,9.300 4.298 C 9.596 4.002,9.550 4.007,11.983 4.003 C 13.897 4.000,14.168 4.008,14.340 4.066 M7.000 10.570 C 7.000 11.528,7.017 12.198,7.042 12.289 C 7.103 12.509,7.315 12.762,7.531 12.874 C 7.932 13.080,8.390 13.012,8.700 12.702 C 8.994 12.408,9.000 12.363,9.000 10.573 L 9.000 9.000 12.000 9.000 L 15.000 9.000 15.000 10.570 C 15.000 11.528,15.017 12.198,15.042 12.289 C 15.103 12.509,15.315 12.762,15.531 12.874 C 15.932 13.080,16.390 13.012,16.700 12.702 C 16.994 12.408,17.000 12.363,17.000 10.573 L 17.000 9.000 18.500 9.000 L 20.000 9.000 20.000 13.116 C 20.000 17.763,20.008 17.617,19.704 18.260 C 19.281 19.152,18.537 19.741,17.581 19.938 C 17.146 20.028,6.849 20.030,6.425 19.940 C 5.466 19.737,4.729 19.164,4.312 18.296 C 4.002 17.651,4.024 18.031,4.010 13.270 L 3.998 9.000 5.499 9.000 L 7.000 9.000 7.000 10.570',
      },
    ],
  },
  {
    id: 'search-lens',
    name: 'Search',
    title: 'Search',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Magnifying glass search icon extracted from header utility bar.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        d: 'M9.360 2.025 C 7.466 2.198,5.790 2.960,4.446 4.259 C 3.730 4.951,3.257 5.602,2.817 6.500 C 1.479 9.228,1.809 12.458,3.674 14.900 C 3.949 15.260,4.616 15.933,5.000 16.239 C 6.430 17.378,8.196 17.999,10.000 17.999 C 11.567 17.999,13.170 17.508,14.465 16.632 L 14.911 16.331 17.645 19.066 C 19.449 20.870,20.434 21.828,20.540 21.879 C 20.942 22.074,21.370 22.002,21.686 21.686 C 22.002 21.370,22.074 20.942,21.879 20.540 C 21.828 20.434,20.870 19.449,19.066 17.645 L 16.331 14.911 16.632 14.465 C 18.219 12.120,18.436 9.087,17.200 6.529 C 16.809 5.718,16.392 5.120,15.761 4.464 C 14.541 3.195,12.996 2.388,11.240 2.100 C 10.865 2.039,9.711 1.992,9.360 2.025 M11.041 4.097 C 12.371 4.333,13.638 5.046,14.506 6.045 C 15.229 6.879,15.707 7.879,15.909 8.980 C 15.999 9.468,15.999 10.532,15.909 11.020 C 15.805 11.587,15.653 12.064,15.423 12.545 C 14.584 14.296,13.102 15.462,11.174 15.887 C 10.603 16.013,9.397 16.013,8.826 15.887 C 6.341 15.339,4.548 13.496,4.090 11.020 C 4.000 10.531,4.000 9.469,4.090 8.980 C 4.394 7.335,5.309 5.928,6.660 5.025 C 7.725 4.313,8.873 3.981,10.140 4.019 C 10.448 4.029,10.853 4.063,11.041 4.097',
      },
    ],
  },
  {
    id: 'categories-remaster',
    name: 'Categories Remaster',
    title: 'Categories Remaster',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: '3x3 circular dot matrix Categories icon extracted from header.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        d: 'M4.580 3.047 C 3.859 3.185,3.199 3.848,3.044 4.592 C 2.905 5.257,3.105 5.912,3.596 6.404 C 4.393 7.200,5.607 7.200,6.404 6.404 C 7.200 5.607,7.200 4.393,6.404 3.596 C 5.913 3.106,5.277 2.914,4.580 3.047 M11.580 3.047 C 10.859 3.185,10.199 3.848,10.044 4.592 C 9.789 5.816,10.751 7.000,12.000 7.000 C 13.080 7.000,14.000 6.080,14.000 5.000 C 14.000 4.477,13.790 3.983,13.404 3.596 C 12.913 3.106,12.277 2.914,11.580 3.047 M18.580 3.047 C 17.859 3.185,17.199 3.848,17.044 4.592 C 16.789 5.816,17.751 7.000,19.000 7.000 C 19.920 7.000,20.768 6.310,20.956 5.408 C 21.095 4.743,20.895 4.088,20.404 3.596 C 19.913 3.106,19.277 2.914,18.580 3.047 M4.580 10.047 C 4.236 10.113,3.883 10.310,3.596 10.596 C 2.800 11.393,2.800 12.607,3.596 13.404 C 4.393 14.200,5.607 14.200,6.404 13.404 C 7.200 12.607,7.200 11.393,6.404 10.596 C 5.913 10.106,5.277 9.914,4.580 10.047 M11.580 10.047 C 10.707 10.214,10.000 11.087,10.000 12.000 C 10.000 12.920,10.690 13.768,11.592 13.956 C 12.816 14.211,14.000 13.249,14.000 12.000 C 14.000 11.477,13.790 10.983,13.404 10.596 C 12.913 10.106,12.277 9.914,11.580 10.047 M18.580 10.047 C 17.707 10.214,17.000 11.087,17.000 12.000 C 17.000 12.920,17.690 13.768,18.592 13.956 C 19.816 14.211,21.000 13.249,21.000 12.000 C 21.000 11.477,20.790 10.983,20.404 10.596 C 19.913 10.106,19.277 9.914,18.580 10.047 M4.580 17.047 C 3.859 17.185,3.199 17.848,3.044 18.592 C 2.789 19.816,3.751 21.000,5.000 21.000 C 5.920 21.000,6.768 20.310,6.956 19.408 C 7.095 18.743,6.895 18.088,6.404 17.596 C 5.913 17.106,5.277 16.914,4.580 17.047 M11.580 17.047 C 10.859 17.185,10.199 17.848,10.044 18.592 C 9.789 19.816,10.751 21.000,12.000 21.000 C 13.080 21.000,14.000 20.080,14.000 19.000 C 14.000 18.477,13.790 17.983,13.404 17.596 C 12.913 17.106,12.277 16.914,11.580 17.047 M18.580 17.047 C 17.859 17.185,17.199 17.848,17.044 18.592 C 16.789 19.816,17.751 21.000,19.000 21.000 C 20.080 21.000,21.000 20.080,21.000 19.000 C 21.000 18.477,20.790 17.983,20.404 17.596 C 19.913 17.106,19.277 16.914,18.580 17.047',
      },
    ],
  },
  {
    id: 'bookmark-mystuff',
    name: 'Bookmark (My Stuff)',
    title: 'Bookmark',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Watchlist / My Stuff ribbon bookmark icon extracted from header.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        d: 'M6.120 2.060 C 5.795 2.140,5.568 2.248,5.300 2.452 C 4.948 2.720,4.755 2.990,4.593 3.440 L 4.500 3.700 4.489 12.237 C 4.482 17.760,4.493 20.850,4.518 20.989 C 4.626 21.574,5.032 21.943,5.620 21.990 C 5.817 22.006,5.910 21.991,6.102 21.913 C 6.233 21.860,7.613 21.103,9.170 20.230 L 12.000 18.645 14.830 20.230 C 16.386 21.103,17.767 21.860,17.898 21.913 C 18.090 21.991,18.183 22.006,18.380 21.990 C 18.968 21.943,19.374 21.574,19.482 20.989 C 19.507 20.850,19.518 17.760,19.511 12.237 L 19.500 3.700 19.407 3.442 C 19.171 2.789,18.725 2.342,18.080 2.113 L 17.820 2.020 12.080 2.013 C 7.380 2.007,6.300 2.016,6.120 2.060 M17.120 11.560 C 17.120 15.542,17.109 18.800,17.097 18.800 C 17.084 18.800,16.071 18.239,14.847 17.553 C 13.622 16.868,12.542 16.272,12.446 16.230 C 12.208 16.125,11.789 16.126,11.547 16.233 C 11.447 16.277,10.367 16.872,9.146 17.556 C 7.926 18.240,6.916 18.800,6.903 18.800 C 6.891 18.800,6.880 15.542,6.880 11.560 L 6.880 4.320 12.000 4.320 L 17.120 4.320 17.120 11.560',
      },
    ],
  },
  {
    id: 'prime-smile-arc',
    name: 'Prime Smile Arrow',
    title: 'Prime Smile Arrow',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '180 542 465 124',
    defaultStyle: 'fill',
    description: 'Isolated signature Prime curved arrow vector extracted from the Apptile.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        d: 'M533.86,636.16c-19.21,8.41-40.02,14.89-62.44,19.46-22.42,4.57-45,6.85-67.73,6.85-26.79,0-53.2-3.22-79.26-9.65-26.06-6.44-50.37-16.12-72.95-29.04-22.58-12.92-41.6-28.94-57.07-48.03-3.84-4.77-6.28-8.78-7.32-11.99-1.14-3.64-.73-6.23,1.25-7.79,1.45-1.14,3.35-1.3,5.68-.47,2.34.83,5.42,2.75,9.26,5.76,17.85,14.33,38.2,26.21,61.04,35.66,22.84,9.44,46.69,16.43,71.55,20.94,24.86,4.52,49.75,6.77,74.66,6.77,20.97,0,41.83-1.51,62.6-4.52,20.76-3.01,40.02-7.11,57.77-12.3,17.75-5.19,32.85-11.11,45.31-17.75,3.95-2.08,7.01-3.38,9.18-3.9,2.18-.52,4.05,0,5.61,1.56,1.14,1.35,1.71,2.7,1.71,4.05,0,3.64-3.48,8.51-10.43,14.64-13.08,11.42-29.22,21.34-48.43,29.75ZM555.66,563.75c2.18-2.08,5.45-4.31,9.81-6.7,11.83-6.22,24.34-9.34,37.53-9.34,6.75,0,13.47.93,20.16,2.8,6.7,1.87,11.03,4.25,13,7.16,2.08,3.01,2.85,7.99,2.34,14.95-.52,6.96-1.92,13.6-4.2,19.93-4.15,12.25-11.37,22.83-21.64,31.76-5.71,5.29-10.07,7.94-13.08,7.94-1.14,0-2.18-.47-3.11-1.4-1.45-1.35-1.97-3.02-1.56-4.99.41-1.97,1.66-4.67,3.74-8.1,5.4-8.51,9.68-17.28,12.85-26.32,3.17-9.03,3.81-14.95,1.95-17.75-1.24-1.77-4.36-2.98-9.34-3.66-4.98-.68-10.85-.78-17.6-.31-6.75.47-13.24,1.38-19.47,2.72-3.84.73-6.8.96-8.88.7-2.08-.26-3.48-1.22-4.2-2.88-1.04-2.29-.47-4.47,1.71-6.54h0Z',
      },
    ],
  },

  // === 9-32: STREAMING UI & SEASON 5 DETAIL PAGE SVG ICONS ===
  {
    id: 'megaphone-coming-soon',
    name: 'Coming Soon Megaphone',
    title: 'Announcement',
    category: 'Brand',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'brand',
    description: 'Mint-green announcement megaphone icon used for Season 5 release date callout.',
    shapes: [
      {
        type: 'path',
        fill: '#2de08d',
        d: 'M18.8 3.6c.7-.4 1.7.1 1.7 1v12.8c0 .9-1 1.4-1.7 1l-7.3-4.2H6a2.5 2.5 0 0 1-2.5-2.5v-1.4A2.5 2.5 0 0 1 6 7.8h5.5l7.3-4.2Z',
      },
      {
        type: 'path',
        fill: '#2de08d',
        d: 'M7.2 14.5h2.4l1.1 4.6a1.1 1.1 0 0 1-1.1 1.4H8.4a1.1 1.1 0 0 1-1.1-.9l-.1-5.1Z',
      },
    ],
  },
  {
    id: 'trending-up-circle',
    name: 'Trending Chart Badge',
    title: 'Trending',
    category: 'Brand',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'brand',
    description: 'Green circular upward trend icon used next to #2 in drama TV shows.',
    shapes: [
      { type: 'circle', cx: 12, cy: 12, r: 9.5, fill: 'none', stroke: '#2de08d', strokeWidth: 2 },
      {
        type: 'polyline',
        points: '7.5 14.5 10.5 11.5 12.8 13.5 16.5 9.5',
        fill: 'none',
        stroke: '#2de08d',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
      {
        type: 'polyline',
        points: '13.5 9.5 16.5 9.5 16.5 12.5',
        fill: 'none',
        stroke: '#2de08d',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
    ],
  },
  {
    id: 'prime-gold-bag',
    name: 'Prime Bag Badge',
    title: 'Prime Bag',
    category: 'Brand',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'brand',
    description: 'Golden Prime entitlement bag icon shown on season selectors and episodes.',
    shapes: [
      {
        type: 'path',
        fill: '#f5c518',
        d: 'M7 7V6a5 5 0 0 1 10 0v1h2.5A1.5 1.5 0 0 1 21 8.5v10A3.5 3.5 0 0 1 17.5 22h-11A3.5 3.5 0 0 1 3 18.5v-10A1.5 1.5 0 0 1 4.5 7H7Zm2 0h6V6a3 3 0 0 0-6 0v1Zm0 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
      },
    ],
  },
  {
    id: 'trailer-reel',
    name: 'Watch Trailer',
    title: 'Watch Trailer',
    category: 'Playback',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Film-strip trailer icon shown inside the full-width white Watch trailer CTA.',
    shapes: [
      {
        type: 'rect',
        x: 2.5,
        y: 4.5,
        width: 19,
        height: 15,
        rx: 2.5,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
      },
      { type: 'line', x1: 6.5, y1: 4.5, x2: 6.5, y2: 19.5, stroke: 'currentColor', strokeWidth: 1.8 },
      { type: 'line', x1: 17.5, y1: 4.5, x2: 17.5, y2: 19.5, stroke: 'currentColor', strokeWidth: 1.8 },
      {
        type: 'path',
        fill: 'currentColor',
        d: 'M10.4 9.5c0-.4.45-.64.8-.43l3.9 2.5c.32.2.32.66 0 .86l-3.9 2.5c-.35.21-.8-.03-.8-.43v-5Z',
      },
    ],
  },
  {
    id: 'play-solid',
    name: 'Play Episode',
    title: 'Play',
    category: 'Playback',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Primary playback triangle with optically balanced rounded corners.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        d: 'M6.5 4.91C6.5 3.74 7.78 3.02 8.78 3.62L19.45 10.03C20.42 10.61 20.42 12.01 19.45 12.59L8.78 19C7.78 19.6 6.5 18.88 6.5 17.71V4.91Z',
      },
    ],
  },
  {
    id: 'pause-solid',
    name: 'Pause Playback',
    title: 'Pause',
    category: 'Playback',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Dual vertical bars for pausing video playback.',
    shapes: [
      { type: 'rect', x: 6, y: 4, width: 4, height: 16, rx: 1.5, fill: 'currentColor' },
      { type: 'rect', x: 14, y: 4, width: 4, height: 16, rx: 1.5, fill: 'currentColor' },
    ],
  },
  {
    id: 'skip-back-10',
    name: 'Rewind 10s',
    title: 'Rewind 10s',
    category: 'Playback',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Counter-clockwise 10-second rewind transport control.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M3 12a9 9 0 1 0 3-6.7L3 8',
      },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M3 3v5h5',
      },
    ],
  },
  {
    id: 'skip-forward-10',
    name: 'Forward 10s',
    title: 'Forward 10s',
    category: 'Playback',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Clockwise 10-second fast-forward transport control.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M21 12a9 9 0 1 1-3-6.7L21 8',
      },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M21 3v5h-5',
      },
    ],
  },
  {
    id: 'volume-high',
    name: 'Volume On',
    title: 'Volume On',
    category: 'Playback',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Speaker cone with acoustic wave arcs.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M11 5L6 9H2v6h4l5 4V5z',
      },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M15.54 8.46a5 5 0 0 1 0 7.07',
      },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M19.07 4.93a10 10 0 0 1 0 14.14',
      },
    ],
  },
  {
    id: 'volume-muted',
    name: 'Volume Muted',
    title: 'Volume Muted',
    category: 'Playback',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Muted speaker state with cross stroke.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M11 5L6 9H2v6h4l5 4V5z',
      },
      { type: 'line', x1: 22, y1: 9, x2: 16, y2: 15, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
      { type: 'line', x1: 16, y1: 9, x2: 22, y2: 15, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
    ],
  },
  {
    id: 'watchlist-add',
    name: 'Watchlist Plus',
    title: 'Add to Watchlist',
    category: 'Actions',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Plus stroke icon for Watchlist action button.',
    shapes: [
      { type: 'line', x1: 12, y1: 5, x2: 12, y2: 19, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
      { type: 'line', x1: 5, y1: 12, x2: 19, y2: 12, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
    ],
  },
  {
    id: 'watchlist-check',
    name: 'In Watchlist',
    title: 'In Watchlist',
    category: 'Actions',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Confirmation checkmark indicating a title is saved in Watchlist.',
    shapes: [
      {
        type: 'polyline',
        points: '20 6 9 17 4 12',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2.25,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
    ],
  },
  {
    id: 'thumbs-up',
    name: 'Like Title',
    title: 'Like',
    category: 'Actions',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Positive recommendation feedback action icon.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z',
      },
    ],
  },
  {
    id: 'thumbs-down',
    name: 'Not For Me',
    title: 'Not For Me',
    category: 'Actions',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Negative recommendation feedback action icon.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z',
      },
    ],
  },
  {
    id: 'share-link',
    name: 'Share Title',
    title: 'Share',
    category: 'Actions',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Connected node share icon for copying or sending title links.',
    shapes: [
      { type: 'circle', cx: 18, cy: 5, r: 3, fill: 'none', stroke: 'currentColor', strokeWidth: 2 },
      { type: 'circle', cx: 6, cy: 12, r: 3, fill: 'none', stroke: 'currentColor', strokeWidth: 2 },
      { type: 'circle', cx: 18, cy: 19, r: 3, fill: 'none', stroke: 'currentColor', strokeWidth: 2 },
      { type: 'line', x1: 8.59, y1: 13.51, x2: 15.42, y2: 17.49, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
      { type: 'line', x1: 15.41, y1: 6.51, x2: 8.59, y2: 10.49, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
    ],
  },
  {
    id: 'download-episode',
    name: 'Download Episode',
    title: 'Download',
    category: 'Actions',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Offline episode download tray icon.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4',
      },
      {
        type: 'polyline',
        points: '7 10 12 15 17 10',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
      { type: 'line', x1: 12, y1: 15, x2: 12, y2: 3, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
    ],
  },
  {
    id: 'more-vertical',
    name: 'Episode Options',
    title: 'More Options',
    category: 'Actions',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'fill',
    description: 'Three vertical dots menu trigger on each episode row.',
    shapes: [
      { type: 'circle', cx: 12, cy: 5, r: 1.75, fill: 'currentColor' },
      { type: 'circle', cx: 12, cy: 12, r: 1.75, fill: 'currentColor' },
      { type: 'circle', cx: 12, cy: 19, r: 1.75, fill: 'currentColor' },
    ],
  },
  {
    id: 'chevron-up-top',
    name: 'Back to Top',
    title: 'Scroll to Top',
    category: 'Navigation',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Upward chevron inside the floating scroll-to-top button.',
    shapes: [
      {
        type: 'polyline',
        points: '6 15 12 9 18 15',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
    ],
  },
  {
    id: 'home-nav',
    name: 'Home Navigation',
    title: 'Home',
    category: 'Navigation',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Primary Storefront Home navigation icon.',
    shapes: [
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-9.5Z',
      },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M9 21.5V13h6v8.5',
      },
    ],
  },
  {
    id: 'live-tv-signal',
    name: 'Live TV',
    title: 'Live TV',
    category: 'Navigation',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Broadcast signal icon for Prime Live TV channels.',
    shapes: [
      { type: 'circle', cx: 12, cy: 12, r: 2, fill: 'currentColor' },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        d: 'M16.24 7.76a6 6 0 0 1 0 8.48m-8.48 0a6 6 0 0 1 0-8.48',
      },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        d: 'M19.07 4.93a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14',
      },
    ],
  },
  {
    id: 'profile-user',
    name: 'Profile Avatar',
    title: 'Profile',
    category: 'Navigation',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Account and viewer profile selector icon.',
    shapes: [
      { type: 'circle', cx: 12, cy: 8, r: 4, fill: 'none', stroke: 'currentColor', strokeWidth: 2 },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        d: 'M4 20c0-3.31 3.58-6 8-6s8 2.69 8 6',
      },
    ],
  },
  {
    id: 'subtitles-box',
    name: 'Subtitles Caption Box',
    title: 'Subtitles',
    category: 'Media Badges',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Compact Prime Video closed caption line box shown beside episode age ratings.',
    shapes: [
      {
        type: 'rect',
        x: 2.5,
        y: 5,
        width: 19,
        height: 14,
        rx: 2.5,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
      },
      { type: 'line', x1: 6.5, y1: 12, x2: 11.5, y2: 12, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
      { type: 'line', x1: 14.5, y1: 12, x2: 17.5, y2: 12, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
      { type: 'line', x1: 6.5, y1: 15.5, x2: 9.5, y2: 15.5, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
      { type: 'line', x1: 12.5, y1: 15.5, x2: 17.5, y2: 15.5, stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
    ],
  },
  {
    id: 'audio-description',
    name: 'Audio Descriptions',
    title: 'Audio Descriptions',
    category: 'Extracted HTML',
    source: 'Extracted from HTML',
    viewBox: '0 0 28 12',
    defaultStyle: 'fill',
    description: 'Official Prime Video Audio Descriptions (AD))) badge vector extracted from title detail.',
    shapes: [
      {
        type: 'path',
        fill: 'currentColor',
        fillRule: 'evenodd',
        clipRule: 'evenodd',
        d: 'M12.404 10.986V1.003c.725 0 3.265-.058 4.403.352 1.76.676 3.05 2.326 3.05 4.449 0 2.053-.736 3.579-2.244 4.55-1.179.84-4.508.613-5.209.632Zm-10.052 0h3.154l.832-1.283H9.25v1.283h2.21V1.003H8.734l-6.382 9.983Zm12.333-2.761c0 .061.046.113.107.118.064.006.129.008.194.008 1.308 0 2.368-1.076 2.368-2.404 0-1.328-1.06-2.405-2.368-2.405-.065 0-.13.003-.194.008a.118.118 0 0 0-.107.118v4.557Zm-7.33-.611H9.23v-3.24l-1.875 3.24ZM24.71 11c.834-1.52 1.439-3.191 1.439-4.953 0-1.798-.549-3.501-1.416-5.047h-1.46c1.008 1.544 1.626 3.257 1.626 5.047 0 1.754-.671 3.434-1.64 4.953h1.451Zm-2.269 0c.979-1.488 1.677-3.165 1.677-4.953 0-1.826-.647-3.536-1.664-5.047H20.9c1.223 1.505 1.968 3.232 1.968 5.047 0 1.777-.793 3.47-1.968 4.953h1.541Zm-2.478 0c1.201-1.431 2.051-3.12 2.051-4.953 0-1.873-.806-3.596-2.055-5.047h-2.006c1.904 1.313 2.811 3.191 2.811 5.047 0 1.816-.741 3.656-2.709 4.953h1.908Z',
      },
    ],
  },
  {
    id: 'uhd-4k-emblem',
    name: 'UHD 4K Frame',
    title: '4K UHD',
    category: 'Media Badges',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'stroke',
    description: 'Ultra High Definition 2160p playback capability frame.',
    shapes: [
      {
        type: 'rect',
        x: 2,
        y: 4.5,
        width: 20,
        height: 15,
        rx: 2.5,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
      },
      {
        type: 'path',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        d: 'M6.5 9v3.2h3.5M10 9v6M13.8 9v6M17.5 9l-3.2 3 3.4 3',
      },
    ],
  },
  {
    id: 'prime-check-badge',
    name: 'Included with Prime',
    title: 'Included with Prime',
    category: 'Brand',
    source: 'Streaming UI Kit',
    viewBox: '0 0 24 24',
    defaultStyle: 'brand',
    description: 'Solid Prime blue circular checkmark signifying membership inclusion.',
    shapes: [
      { type: 'circle', cx: 12, cy: 12, r: 10, fill: '#1a98ff' },
      {
        type: 'polyline',
        points: '8 12.2 10.8 15 16.5 9.2',
        fill: 'none',
        stroke: '#ffffff',
        strokeWidth: 2.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
    ],
  },
];

function serializeShapeToSvg(
  shape: SvgShapeNode,
  color: string,
  preserveBrand: boolean
): string {
  const resolveColor = (value?: string) => {
    if (!value) return undefined;
    if (value === 'currentColor') return color;
    if (!preserveBrand && value !== 'none') return color;
    return value;
  };

  if (shape.type === 'path') {
    const attrs = [
      `d="${shape.d}"`,
      shape.fill ? `fill="${resolveColor(shape.fill)}"` : null,
      shape.stroke ? `stroke="${resolveColor(shape.stroke)}"` : null,
      shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : null,
      shape.fillRule ? `fill-rule="${shape.fillRule}"` : null,
      shape.clipRule ? `clip-rule="${shape.clipRule}"` : null,
      shape.strokeLinecap ? `stroke-linecap="${shape.strokeLinecap}"` : null,
      shape.strokeLinejoin ? `stroke-linejoin="${shape.strokeLinejoin}"` : null,
    ].filter(Boolean);
    return `  <path ${attrs.join(' ')} />`;
  }

  if (shape.type === 'rect') {
    const attrs = [
      shape.x !== undefined ? `x="${shape.x}"` : null,
      shape.y !== undefined ? `y="${shape.y}"` : null,
      `width="${shape.width}"`,
      `height="${shape.height}"`,
      shape.rx !== undefined ? `rx="${shape.rx}"` : null,
      shape.ry !== undefined ? `ry="${shape.ry}"` : null,
      shape.fill ? `fill="${resolveColor(shape.fill)}"` : null,
      shape.stroke ? `stroke="${resolveColor(shape.stroke)}"` : null,
      shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : null,
    ].filter(Boolean);
    return `  <rect ${attrs.join(' ')} />`;
  }

  if (shape.type === 'circle') {
    const attrs = [
      `cx="${shape.cx}"`,
      `cy="${shape.cy}"`,
      `r="${shape.r}"`,
      shape.fill ? `fill="${resolveColor(shape.fill)}"` : null,
      shape.stroke ? `stroke="${resolveColor(shape.stroke)}"` : null,
      shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : null,
    ].filter(Boolean);
    return `  <circle ${attrs.join(' ')} />`;
  }

  if (shape.type === 'line') {
    const attrs = [
      `x1="${shape.x1}"`,
      `y1="${shape.y1}"`,
      `x2="${shape.x2}"`,
      `y2="${shape.y2}"`,
      shape.stroke ? `stroke="${resolveColor(shape.stroke)}"` : null,
      shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : null,
      shape.strokeLinecap ? `stroke-linecap="${shape.strokeLinecap}"` : null,
    ].filter(Boolean);
    return `  <line ${attrs.join(' ')} />`;
  }

  const attrs = [
    `points="${shape.points}"`,
    shape.fill ? `fill="${resolveColor(shape.fill)}"` : null,
    shape.stroke ? `stroke="${resolveColor(shape.stroke)}"` : null,
    shape.strokeWidth ? `stroke-width="${shape.strokeWidth}"` : null,
    shape.strokeLinecap ? `stroke-linecap="${shape.strokeLinecap}"` : null,
    shape.strokeLinejoin ? `stroke-linejoin="${shape.strokeLinejoin}"` : null,
  ].filter(Boolean);
  return `  <polyline ${attrs.join(' ')} />`;
}

export function serializeSvgMarkup(
  icon: SvgIconAsset,
  size = 24,
  color = 'currentColor'
): string {
  const preserveBrand = icon.defaultStyle === 'brand';
  const body = icon.shapes
    .map((shape) => serializeShapeToSvg(shape, color, preserveBrand))
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${icon.viewBox}" fill="none">\n${body}\n</svg>`;
}

export function serializeJsxComponent(icon: SvgIconAsset): string {
  const componentName =
    icon.id
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('') + 'Icon';

  const jsxShapes = icon.shapes
    .map((shape) => {
      if (shape.type === 'path') {
        const attrs = [
          `d="${shape.d}"`,
          shape.fill ? `fill="${shape.fill}"` : null,
          shape.stroke ? `stroke="${shape.stroke}"` : null,
          shape.strokeWidth ? `strokeWidth={${shape.strokeWidth}}` : null,
          shape.fillRule ? `fillRule="${shape.fillRule}"` : null,
          shape.clipRule ? `clipRule="${shape.clipRule}"` : null,
          shape.strokeLinecap ? `strokeLinecap="${shape.strokeLinecap}"` : null,
          shape.strokeLinejoin ? `strokeLinejoin="${shape.strokeLinejoin}"` : null,
        ].filter(Boolean);
        return `      <path ${attrs.join(' ')} />`;
      }
      if (shape.type === 'rect') {
        const attrs = [
          shape.x !== undefined ? `x={${shape.x}}` : null,
          shape.y !== undefined ? `y={${shape.y}}` : null,
          `width={${shape.width}}`,
          `height={${shape.height}}`,
          shape.rx !== undefined ? `rx={${shape.rx}}` : null,
          shape.ry !== undefined ? `ry={${shape.ry}}` : null,
          shape.fill ? `fill="${shape.fill}"` : null,
          shape.stroke ? `stroke="${shape.stroke}"` : null,
          shape.strokeWidth ? `strokeWidth={${shape.strokeWidth}}` : null,
        ].filter(Boolean);
        return `      <rect ${attrs.join(' ')} />`;
      }
      if (shape.type === 'circle') {
        const attrs = [
          `cx={${shape.cx}}`,
          `cy={${shape.cy}}`,
          `r={${shape.r}}`,
          shape.fill ? `fill="${shape.fill}"` : null,
          shape.stroke ? `stroke="${shape.stroke}"` : null,
          shape.strokeWidth ? `strokeWidth={${shape.strokeWidth}}` : null,
        ].filter(Boolean);
        return `      <circle ${attrs.join(' ')} />`;
      }
      if (shape.type === 'line') {
        const attrs = [
          `x1={${shape.x1}}`,
          `y1={${shape.y1}}`,
          `x2={${shape.x2}}`,
          `y2={${shape.y2}}`,
          shape.stroke ? `stroke="${shape.stroke}"` : null,
          shape.strokeWidth ? `strokeWidth={${shape.strokeWidth}}` : null,
          shape.strokeLinecap ? `strokeLinecap="${shape.strokeLinecap}"` : null,
        ].filter(Boolean);
        return `      <line ${attrs.join(' ')} />`;
      }
      const attrs = [
        `points="${shape.points}"`,
        shape.fill ? `fill="${shape.fill}"` : null,
        shape.stroke ? `stroke="${shape.stroke}"` : null,
        shape.strokeWidth ? `strokeWidth={${shape.strokeWidth}}` : null,
        shape.strokeLinecap ? `strokeLinecap="${shape.strokeLinecap}"` : null,
        shape.strokeLinejoin ? `strokeLinejoin="${shape.strokeLinejoin}"` : null,
      ].filter(Boolean);
      return `      <polyline ${attrs.join(' ')} />`;
    })
    .join('\n');

  return `export function ${componentName}({ size = 24, className }: { size?: number; className?: string }) {\n  return (\n    <svg\n      xmlns="http://www.w3.org/2000/svg"\n      width={size}\n      height={size}\n      viewBox="${icon.viewBox}"\n      fill="none"\n      className={className}\n    >\n${jsxShapes}\n    </svg>\n  );\n}`;
}

