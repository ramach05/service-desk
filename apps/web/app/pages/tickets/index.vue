<script setup lang="ts">
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Paginator from 'primevue/paginator';
import Select from 'primevue/select';
import { useQuery } from '@tanstack/vue-query';
import { useToast } from 'primevue/usetoast';

import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type CategoryDto,
  type TicketDto,
  type TicketListQuery,
  type UserDto,
} from '@service-desk/shared';
import { categoriesApi, ticketsApi, usersApi, type TicketListParams } from '~/utils/api';
import { queryKeys } from '~/utils/query-keys';
import { relativeDate } from '~/utils/format';
import { useAuthStore } from '~/stores/auth';
import { useTicketsRealtime } from '~/composables/useTicketsRealtime';
import PriorityTag from '~/components/PriorityTag.vue';
import SlaBadge from '~/components/SlaBadge.vue';
import StatusTag from '~/components/StatusTag.vue';

const { t, locale } = useI18n();
const auth = useAuthStore();
const toast = useToast();

const page = ref(1);
const pageSize = ref(20);
const status = ref<TicketListQuery['status']>(undefined);
const priority = ref<TicketListQuery['priority']>(undefined);
const categoryId = ref<number | undefined>(undefined);
const assigneeId = ref<number | undefined>(undefined);
const mine = ref(false);
const search = ref('');
const sortBy = ref<TicketListQuery['sortBy']>('createdAt');
const order = ref<TicketListQuery['order']>('desc');

const debouncedSearch = ref('');
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(search, (value) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    debouncedSearch.value = value.trim();
    page.value = 1;
  }, 300);
});

const params = computed<TicketListParams>(() => ({
  page: page.value,
  pageSize: pageSize.value,
  sortBy: sortBy.value,
  order: order.value,
  ...(status.value ? { status: status.value } : {}),
  ...(priority.value ? { priority: priority.value } : {}),
  ...(categoryId.value ? { categoryId: categoryId.value } : {}),
  ...(assigneeId.value ? { assigneeId: assigneeId.value } : {}),
  ...(mine.value ? { mine: true } : {}),
  ...(debouncedSearch.value ? { search: debouncedSearch.value } : {}),
}));

const ticketsQuery = useQuery({
  queryKey: computed(() => queryKeys.tickets(params.value)),
  queryFn: () => ticketsApi.list(params.value),
});

const categoriesQuery = useQuery({
  queryKey: queryKeys.categories,
  queryFn: () => categoriesApi.list(),
  staleTime: 300_000,
});

const agentsQuery = useQuery({
  queryKey: queryKeys.agents,
  queryFn: () => usersApi.listAgents(),
  enabled: auth.isStaff,
  staleTime: 300_000,
});

const statusOptions = computed(() => TICKET_STATUSES.map((value) => ({ value, label: t(`status.${value}`) })));
const priorityOptions = computed(() => TICKET_PRIORITIES.map((value) => ({ value, label: t(`priority.${value}`) })));
const sortOptions = computed(() =>
  (['createdAt', 'updatedAt', 'slaDueAt'] as const).map((value) => ({ value, label: t(`tickets.sort.${value}`) })),
);
const categoryOptions = computed(() =>
  (categoriesQuery.data.value ?? []).map((category: CategoryDto) => ({ value: category.id, label: category.name })),
);
const assigneeOptions = computed(() =>
  (agentsQuery.data.value ?? []).map((agent: UserDto) => ({ value: agent.id, label: agent.name })),
);

function resetToFirstPage(): void {
  page.value = 1;
}
watch([status, priority, categoryId, assigneeId, mine], resetToFirstPage);

const rows = computed<TicketDto[]>(() => ticketsQuery.data.value?.items ?? []);
const total = computed(() => ticketsQuery.data.value?.total ?? 0);

watch(ticketsQuery.error, (error) => {
  if (error) toast.add({ severity: 'error', summary: t('tickets.errors.loadFailed'), life: 4000 });
});

function onPageChange(event: { page: number; rows: number }): void {
  page.value = event.page + 1;
  pageSize.value = event.rows;
}

useTicketsRealtime();
</script>

<template>
  <section class="space-y-4">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold text-slate-800">{{ t('tickets.title') }}</h1>
      <NuxtLink to="/tickets/new">
        <Button :label="t('nav.newTicket')" icon="pi pi-plus" data-testid="new-ticket" />
      </NuxtLink>
    </div>

    <div class="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <InputText v-model="search" :placeholder="t('common.search')" class="sm:col-span-2" data-testid="search" />
      <Select v-model="status" :options="statusOptions" option-label="label" option-value="value" :placeholder="t('tickets.status')" show-clear fluid />
      <Select v-model="priority" :options="priorityOptions" option-label="label" option-value="value" :placeholder="t('tickets.priority')" show-clear fluid />
      <Select v-model="categoryId" :options="categoryOptions" option-label="label" option-value="value" :placeholder="t('tickets.category')" show-clear fluid />
      <Select
        v-if="auth.isStaff"
        v-model="assigneeId"
        :options="assigneeOptions"
        option-label="label"
        option-value="value"
        :placeholder="t('tickets.assignee')"
        show-clear
        fluid
      />
      <Select v-model="sortBy" :options="sortOptions" option-label="label" option-value="value" :placeholder="t('tickets.sortBy')" fluid />
      <div class="flex items-center gap-4">
        <label class="flex items-center gap-2 text-sm text-slate-600">
          <input v-model="mine" type="checkbox" class="h-4 w-4 rounded border-slate-300" data-testid="mine-filter" />
          {{ t('tickets.mine') }}
        </label>
        <Button :label="order === 'desc' ? t('tickets.order.desc') : t('tickets.order.asc')" icon="pi pi-sort-alt" text severity="secondary" @click="order = order === 'desc' ? 'asc' : 'desc'" />
      </div>
    </div>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-4 py-3">{{ t('tickets.columns.title') }}</th>
            <th class="px-4 py-3">{{ t('tickets.columns.status') }}</th>
            <th class="px-4 py-3">{{ t('tickets.columns.priority') }}</th>
            <th class="hidden px-4 py-3 md:table-cell">{{ t('tickets.columns.category') }}</th>
            <th class="hidden px-4 py-3 lg:table-cell">{{ t('tickets.columns.assignee') }}</th>
            <th class="px-4 py-3">{{ t('tickets.columns.sla') }}</th>
            <th class="hidden px-4 py-3 lg:table-cell">{{ t('tickets.columns.updated') }}</th>
          </tr>
        </thead>
        <tbody data-testid="tickets-table-body">
          <tr v-if="ticketsQuery.isPending.value" class="text-slate-400">
            <td colspan="7" class="px-4 py-10 text-center">{{ t('common.loading') }}</td>
          </tr>
          <tr v-else-if="rows.length === 0">
            <td colspan="7" class="px-4 py-10 text-center text-slate-400">{{ t('common.empty') }}</td>
          </tr>
          <tr
            v-for="ticket in rows"
            v-else
            :key="ticket.id"
            class="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50"
            @click="navigateTo(`/tickets/${ticket.id}`)"
          >
            <td class="px-4 py-3">
              <div class="font-medium text-slate-800">{{ ticket.title }}</div>
              <div class="text-xs text-slate-400">#{{ ticket.id }} · {{ ticket.author.name }}</div>
            </td>
            <td class="px-4 py-3"><StatusTag :status="ticket.status" /></td>
            <td class="px-4 py-3"><PriorityTag :priority="ticket.priority" /></td>
            <td class="hidden px-4 py-3 text-slate-600 md:table-cell">{{ ticket.category?.name ?? t('common.none') }}</td>
            <td class="hidden px-4 py-3 text-slate-600 lg:table-cell">{{ ticket.assignee?.name ?? t('common.none') }}</td>
            <td class="px-4 py-3"><SlaBadge :breached="ticket.slaBreached" :at-risk="ticket.slaAtRisk" :due-at="ticket.slaDueAt" /></td>
            <td class="hidden px-4 py-3 text-xs text-slate-400 lg:table-cell">{{ relativeDate(ticket.updatedAt, locale) }}</td>
          </tr>
        </tbody>
      </table>

      <Paginator
        v-if="total > pageSize"
        :first="(page - 1) * pageSize"
        :rows="pageSize"
        :total-records="total"
        :rows-per-page-options="[10, 20, 50]"
        @page="onPageChange"
      />
      <div v-else class="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">
        {{ t('pagination.label', { from: rows.length ? 1 : 0, to: total, total }) }}
      </div>
    </div>
  </section>
</template>
