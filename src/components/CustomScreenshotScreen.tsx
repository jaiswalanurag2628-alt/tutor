/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CustomScreenConfig } from '../types';

interface CustomScreenshotScreenProps {
  config: CustomScreenConfig;
  label: string;
}

export default function CustomScreenshotScreen({
  config,
  label,
}: CustomScreenshotScreenProps) {
  return (
    <div className="relative w-full h-full bg-white overflow-hidden select-none flex items-center justify-center">
      <img
        src={config.dataUrl}
        alt={label}
        draggable={false}
        className={`w-full h-full pointer-events-none ${
          config.fit === 'cover' ? 'object-cover' : 'object-contain'
        }`}
      />
    </div>
  );
}
