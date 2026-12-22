'use client';

import { Component } from 'react';
import type { ReactNode } from 'react';
import { webglFailed } from '@/lib/sceneFlags';

/** No WebGL, or a scene that throws: the page switches to its flat versions. */
export class GlBoundary extends Component<{ children: ReactNode }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    webglFailed.set(true);
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}
