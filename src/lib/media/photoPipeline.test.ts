import { describe, expect, it } from 'vitest';
import { computeScaledDimensions, validateImageFile } from '@/lib/media/photoPipeline';

describe('photoPipeline', () => {
  it('rejects non-image uploads and oversized files', () => {
    expect(validateImageFile({ type: 'application/pdf', size: 1024 })).not.toBeNull();
    expect(validateImageFile({ type: 'image/jpeg', size: 20 * 1024 * 1024 })).not.toBeNull();
    expect(validateImageFile({ type: 'image/jpeg', size: 0 })).not.toBeNull();
    expect(validateImageFile({ type: 'image/webp', size: 500_000 })).toBeNull();
  });

  it('scales dimensions down to max 1600px while preserving aspect ratio', () => {
    expect(computeScaledDimensions(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(computeScaledDimensions(1200, 3200)).toEqual({ width: 600, height: 1600 });
    expect(computeScaledDimensions(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
