<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import type { TicketStatus } from '@service-desk/shared';

const props = defineProps<{ status: TicketStatus }>();

const { t } = useI18n();

const classes: Record<TicketStatus, string> = {
  open: 'bg-sky-100 text-sky-700 ring-sky-200',
  in_progress: 'bg-indigo-100 text-indigo-700 ring-indigo-200',
  resolved: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  closed: 'bg-slate-100 text-slate-600 ring-slate-200',
};
</script>

<template>
  <span
    :data-testid="`status-tag-${props.status}`"
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="classes[props.status]"
  >
    {{ t(`status.${props.status}`) }}
  </span>
</template>
