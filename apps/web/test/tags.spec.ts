import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import PriorityTag from '~/components/PriorityTag.vue';
import StatusTag from '~/components/StatusTag.vue';

describe('StatusTag', () => {
  it('shows the localized status label', () => {
    const wrapper = mount(StatusTag, { props: { status: 'in_progress' } });
    expect(wrapper.text()).toBe('В работе');
    expect(wrapper.attributes('data-testid')).toBe('status-tag-in_progress');
  });

  it('renders a distinct test id per status', () => {
    const wrapper = mount(StatusTag, { props: { status: 'resolved' } });
    expect(wrapper.attributes('data-testid')).toBe('status-tag-resolved');
    expect(wrapper.text()).toBe('Решена');
  });
});

describe('PriorityTag', () => {
  it('shows the localized priority label', () => {
    const wrapper = mount(PriorityTag, { props: { priority: 'urgent' } });
    expect(wrapper.text()).toBe('Срочный');
    expect(wrapper.classes()).toContain('bg-red-100');
  });
});
