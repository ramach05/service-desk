<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import type { TicketPriority } from '@service-desk/shared';

const props = defineProps<{ priority: TicketPriority }>();

const { t } = useI18n();

const classes: Record<TicketPriority, string> = {
  low: 'bg-slate-100 text-slate-600 ring-slate-200',
  medium: 'bg-sky-100 text-sky-700 ring-sky-200',
  high: 'bg-amber-100 text-amber-800 ring-amber-200',
  urgent: 'bg-red-100 text-red-700 ring-red-200',
};
</script>

<template>
  <span
    :data-testid="`priority-tag-${props.priority}`"
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="classes[props.priority]"
  >
    {{ t(`priority.${props.priority}`) }}
  </span>
</template>
