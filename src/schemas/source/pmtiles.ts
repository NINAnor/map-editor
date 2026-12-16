import { z } from 'zod';
import { VectorFillLegendSchema, VectorLineLegendSchema, VectorCircleLegendSchema } from '../legend/vector';

/**
 * PMTiles source schema for cloud-optimized vector tiles
 */

export const PMTileLabelSchema = z.object({
  field: z.string().min(1).describe('Feature property used as label text'),
  'source-layer': z.string().min(1).describe('Dedicated label-point source-layer in the same PMTiles archive'),
  anchor: z.enum(['center', 'left', 'right', 'top', 'bottom', 'top-left', 'top-right', 'bottom-left', 'bottom-right']).optional(),
  offset: z.tuple([z.number(), z.number()]).optional().describe('Text offset in ems'),
  size: z.number().positive().optional(),
  padding: z.number().min(0).optional().describe('Extra collision padding around each label, in pixels'),
  color: z.string().optional(),
  haloColor: z.string().optional().describe('Transparent by default'),
  haloWidth: z.number().min(0).optional(),
  minzoom: z.number().min(0).max(24).optional(),
  maxzoom: z.number().min(0).max(24).optional(),
}).refine(label => label.minzoom === undefined || label.maxzoom === undefined || label.minzoom < label.maxzoom, {
  message: 'Label maxzoom must be greater than minzoom',
  path: ['maxzoom'],
});

export const PMTileFillChildSchema = z.object({
  id: z.string().optional(),
  key: z.string().optional(),
  type: z.literal('fill'),
  'source-layer': z.string(),
  legend: VectorFillLegendSchema.optional(),
  label: PMTileLabelSchema.optional(),
  excludeFields: z.array(z.string()).optional().describe('List of field names to exclude from the info popup'),
});

export const PMTileLineChildSchema = z.object({
  id: z.string().optional(),
  key: z.string().optional(),
  type: z.literal('line'),
  'source-layer': z.string(),
  legend: VectorLineLegendSchema.optional(),
  label: PMTileLabelSchema.optional(),
  excludeFields: z.array(z.string()).optional().describe('List of field names to exclude from the info popup'),
});

export const PMTileCircleChildSchema = z.object({
  id: z.string().optional(),
  key: z.string().optional(),
  type: z.literal('circle'),
  'source-layer': z.string(),
  legend: VectorCircleLegendSchema.optional(),
  label: PMTileLabelSchema.optional(),
  excludeFields: z.array(z.string()).optional().describe('List of field names to exclude from the info popup'),
});

export const PMTileSourceSchema = z
  .object({
    type: z.literal('pmtiles'),
    pmtiles: z.object({
      url: z.string(),
    }),
    children: z.union([PMTileFillChildSchema, PMTileLineChildSchema, PMTileCircleChildSchema]),
  })
  .catchall(z.unknown()); // Allow partial Source properties

/**
 * Inferred types
 */

export type PMTileFillChild = z.infer<typeof PMTileFillChildSchema>;
export type PMTileLineChild = z.infer<typeof PMTileLineChildSchema>;
export type PMTileCircleChild = z.infer<typeof PMTileCircleChildSchema>;
export type PMTileSource = z.infer<typeof PMTileSourceSchema>;
