import { describe, expect, it } from 'vitest';

import { allowedTransitions, canTransition } from './transitions.js';

describe('allowedTransitions', () => {
  it('lets agents walk the lifecycle graph', () => {
    expect(allowedTransitions('open', 'agent')).toEqual(['in_progress', 'closed']);
    expect(allowedTransitions('in_progress', 'agent')).toEqual(['resolved', 'open']);
    expect(allowedTransitions('resolved', 'agent')).toEqual(['closed', 'in_progress']);
  });

  it('gives requesters only the confirmation close of a resolved ticket', () => {
    expect(allowedTransitions('resolved', 'requester')).toEqual(['closed']);
    expect(allowedTransitions('open', 'requester')).toEqual([]);
    expect(allowedTransitions('in_progress', 'requester')).toEqual([]);
  });

  it('lets admins reopen a closed ticket while agents cannot', () => {
    expect(allowedTransitions('closed', 'admin')).toEqual(['open']);
    expect(allowedTransitions('closed', 'agent')).toEqual([]);
  });
});

describe('canTransition', () => {
  it('accepts legal role-dependent edges', () => {
    expect(canTransition('open', 'in_progress', 'agent')).toBe(true);
    expect(canTransition('resolved', 'closed', 'requester')).toBe(true);
    expect(canTransition('closed', 'open', 'admin')).toBe(true);
  });

  it('rejects illegal edges for the role', () => {
    expect(canTransition('open', 'resolved', 'agent')).toBe(false);
    expect(canTransition('open', 'closed', 'requester')).toBe(false);
    expect(canTransition('closed', 'open', 'agent')).toBe(false);
  });
});
