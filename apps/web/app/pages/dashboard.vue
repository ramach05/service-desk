<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketPriority,
  type TicketStatus,
} from '@service-desk/shared';
import { metricsApi } from '~/utils/api';
import { queryKeys } from '~/utils/query-keys';
import PriorityTag from '~/components/PriorityTag.vue';
import StatusTag from '~/components/StatusTag.vue';

definePageMeta({ middleware: 'staff' });

const { t } = useI18n();

const dashboardQuery = useQuery({
  queryKey: queryKeys.dashboard,
  queryFn: () => metricsApi.dashboard(),
});

const stats = computed(() => {
  const data = dashboardQuery.data.value;
  if (!data) return [];
  return [
    { key: 'total', label: t('dashboard.total'), value: String(data.total), tone: 'slate' },
    { key: 'breached', label: t('dashboard.breached'), value: String(data.breached), tone: data.breached > 0 ? 'red' : 'slate' },
    { key: 'atRisk', label: t('dashboard.atRisk'), value: String(data.atRisk), tone: data.atRisk > 0 ? 'amber' : 'slate' },
    { key: 'unassigned', label: t('dashboard.unassigned'), value: String(data.unassigned), tone: data.unassigned > 0 ? 'amber' : 'slate' },
    { key: 'resolved7', label: t('dashboard.resolved7'), value: String(data.resolvedLast7Days), tone: 'emerald' },
    {
      key: 'avg',
      label: t('dashboard.avgResolution'),
      value: data.avgResolutionHours === null ? t('common.none') : `${data.avgResolutionHours} ${t('dashboard.hours')}`,
      tone: 'slate',
    },
  ];
});

const toneClasses: Record<string, string> = {
  slate: 'text-slate-800',
  red: 'text-red-600',
  amber: 'text-amber-600',
  emerald: 'text-emerald-600',
};

const statusEntries = computed<Array<[TicketStatus, number]>>(() => {
  const byStatus = dashboardQuery.data.value?.byStatus;
  return byStatus ? TICKET_STATUSES.map((status) => [status, byStatus[status]] as [TicketStatus, number]) : [];
});

const priorityEntries = computed<Array<[TicketPriority, number]>>(() => {
  const byPriority = dashboardQuery.data.value?.byPriority;
  return byPriority ? TICKET_PRIORITIES.map((priority) => [priority, byPriority[priority]] as [TicketPriority, number]) : [];
});
</script>

<template>
  <section class="space-y-6">
    <div>
      <h1 class="text-2xl font-semibold text-slate-800">{{ t('dashboard.title') }}</h1>
      <p class="text-sm text-slate-500">{{ t('dashboard.subtitle') }}</p>
    </div>

    <div v-if="dashboardQuery.isPending.value" class="text-sm text-slate-400">{{ t('common.loading') }}</div>

    <template v-else>
      <div class="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div
          v-for="stat in stats"
          :key="stat.key"
          class="rounded-xl border border-slate-200 bg-white p-5"
          data-testid="metric-card"
        >
          <div class="text-xs uppercase tracking-wide text-slate-400">{{ stat.label }}</div>
          <div class="mt-1 text-3xl font-semibold tabular-nums" :class="toneClasses[stat.tone]">{{ stat.value }}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div class="rounded-xl border border-slate-200 bg-white p-6">
          <h2 class="mb-4 text-sm font-semibold text-slate-700">{{ t('dashboard.byStatus') }}</h2>
          <div class="space-y-3">
            <div v-for="[status, count] in statusEntries" :key="status" class="flex items-center justify-between">
              <StatusTag :status="status" />
              <span class="text-lg font-semibold tabular-nums text-slate-700">{{ count }}</span>
            </div>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-6">
          <h2 class="mb-4 text-sm font-semibold text-slate-700">{{ t('dashboard.byPriority') }}</h2>
          <div class="space-y-3">
            <div v-for="[priority, count] in priorityEntries" :key="priority" class="flex items-center justify-between">
              <PriorityTag :priority="priority" />
              <span class="text-lg font-semibold tabular-nums text-slate-700">{{ count }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
