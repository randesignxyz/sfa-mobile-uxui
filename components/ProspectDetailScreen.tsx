'use client';

import { CustomerProfileV1 } from './CustomerProfileV1';
import { CustomerProfileV2 } from './CustomerProfileV2';
import { useSettings } from '@/context/SettingsContext';
import type { ComponentProps } from 'react';
export type { ProspectAttachment } from './CustomerProfileV2';

export function ProspectDetailScreen(
  props: ComponentProps<typeof CustomerProfileV2>,
) {
  const { customerProfileVersion } = useSettings();
  switch (customerProfileVersion) {
    case 'v1':
      return <CustomerProfileV1 {...props} />;
    case 'v2':
      return <CustomerProfileV2 {...props} />;
  }
}
