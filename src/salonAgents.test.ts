import { describe, expect, it } from 'vitest';
import { getSalonAgentModule, salonAgentModules } from './salonAgents';

describe('service specialist routing', () => {
  it('defines 14 unique service modules with dedicated specialist agents', () => {
    const ids = salonAgentModules.map(module => module.id);
    const agentNames = salonAgentModules.map(module => module.agentName);
    expect(salonAgentModules).toHaveLength(14);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(agentNames).size).toBe(agentNames.length);
    expect(salonAgentModules.every(module => module.options.length > 0 && module.safetyNote.length > 0)).toBe(true);
  });

  it('routes selected modules to distinct visual or consultation capabilities', () => {
    expect(getSalonAgentModule('hair-color')?.previewKind).toBe('hair-color');
    expect(getSalonAgentModule('makeup')?.previewKind).toBe('makeup');
    expect(getSalonAgentModule('brows-lashes')?.previewKind).toBe('brows');
    expect(getSalonAgentModule('nails')?.cameraFacing).toBe('environment');
    expect(getSalonAgentModule('spa-wellness')?.previewKind).toBe('consultation');
  });

  it('returns no module for unknown identifiers', () => {
    expect(getSalonAgentModule('not-a-real-service')).toBeUndefined();
    expect(getSalonAgentModule(null)).toBeUndefined();
  });
});
