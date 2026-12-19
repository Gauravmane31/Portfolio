'use client';
import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { IntroContext } from './IntroContext';
import AdaptiveRenderingProvider from './adaptive/AdaptiveRenderingProvider';
import PerformanceSettings from './adaptive/PerformanceSettings';
import PerformanceDebugPanel from './adaptive/PerformanceDebugPanel';
import Preloader from './Preloader';
import Background from './Background';
import ScrollProgress from './ScrollProgress';
import CustomCursor from './CustomCursor';
import WaterRipple from './WaterRipple';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  return (
    <MotionConfig reducedMotion="user">
      <AdaptiveRenderingProvider>
        <IntroContext.Provider value={{ ready }}>
          <Background />
          <CustomCursor />
          <WaterRipple />
          <ScrollProgress />
          <Preloader onDone={() => setReady(true)} />
          {children}
          <PerformanceSettings />
          {process.env.NODE_ENV === 'development' && <PerformanceDebugPanel />}
        </IntroContext.Provider>
      </AdaptiveRenderingProvider>
    </MotionConfig>
  );
}
