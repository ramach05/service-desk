import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import SlaBadge from '~/components/SlaBadge.vue';

describe('SlaBadge', () => {
  it('flags a breached ticket', () => {
    const wrapper = mount(SlaBadge, { props: { breached: true, atRisk: false, dueAt: null } });
    expect(wrapper.text()).toContain('SLA нарушен');
    expect(wrapper.classes()).toContain('bg-red-100');
  });

  it('flags an at-risk ticket', () => {
    const wrapper = mount(SlaBadge, { props: { breached: false, atRisk: true, dueAt: new Date(Date.now() + 3_600_000).toISOString() } });
    expect(wrapper.text()).toContain('Риск SLA');
    expect(wrapper.classes()).toContain('bg-amber-100');
  });

  it('shows on-time when there is a deadline but no risk', () => {
    const wrapper = mount(SlaBadge, { props: { breached: false, atRisk: false, dueAt: new Date(Date.now() + 20 * 3_600_000).toISOString() } });
    expect(wrapper.text()).toContain('В срок');
    expect(wrapper.classes()).toContain('bg-emerald-100');
  });
});
