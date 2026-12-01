<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatDelta } from '~/utils/format';

const props = defineProps<{
  breached: boolean;
  atRisk: boolean;
  dueAt: string | null;
}>();

const { t } = useI18n();

type State = 'breached' | 'atRisk' | 'ok' | 'none';

const state = computed<State>(() => {
  if (props.breached) return 'breached';
  if (props.atRisk) return 'atRisk';
  if (props.dueAt) return 'ok';
  return 'none';
});

const classes: Record<State, string> = {
  breached: 'bg-red-100 text-red-700 ring-red-200',
  atRisk: 'bg-amber-100 text-amber-800 ring-amber-200',
  ok: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  none: 'bg-slate-100 text-slate-500 ring-slate-200',
};

const label = computed<string>(() => {
  switch (state.value) {
    case 'breached':
      return t('tickets.sla.breached');
    case 'atRisk':
      return t('tickets.sla.atRisk');
    case 'ok':
      return t('tickets.sla.ok');
    default:
      return t('common.none');
  }
});

const delta = computed<string | null>(() => (props.dueAt ? formatDelta(props.dueAt) : null));
</script>

<template>
  <span
    data-testid="sla-badge"
    class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="classes[state]"
  >
    {{ label }}
    <span v-if="delta" class="tabular-nums opacity-70">{{ delta }}</span>
  </span>
</template>
