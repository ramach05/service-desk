<script setup lang="ts">
import Button from 'primevue/button';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import Skeleton from 'primevue/skeleton';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { useToast } from 'primevue/usetoast';

import {
  TICKET_PRIORITIES,
  allowedTransitions,
  type TicketPriority,
  type TicketStatus,
  type UserDto,
} from '@service-desk/shared';
import { ApiError, ticketsApi, usersApi } from '~/utils/api';
import { queryKeys } from '~/utils/query-keys';
import { formatDateTime } from '~/utils/format';
import { useAuthStore } from '~/stores/auth';
import { useTicketsRealtime } from '~/composables/useTicketsRealtime';
import PriorityTag from '~/components/PriorityTag.vue';
import SlaBadge from '~/components/SlaBadge.vue';
import StatusTag from '~/components/StatusTag.vue';

const { t, locale } = useI18n();
const route = useRoute();
const auth = useAuthStore();
const toast = useToast();
const queryClient = useQueryClient();
const router = useRouter();

const id = computed(() => Number(route.params.id));
const currentId = () => (Number.isFinite(id.value) ? id.value : null);

const detailQuery = useQuery({
  queryKey: computed(() => queryKeys.ticket(id.value)),
  queryFn: () => ticketsApi.detail(id.value),
  enabled: computed(() => Number.isFinite(id.value)),
  retry: 0,
});

const agentsQuery = useQuery({
  queryKey: queryKeys.agents,
  queryFn: () => usersApi.listAgents(),
  enabled: auth.isStaff,
  staleTime: 300_000,
});

const ticket = computed(() => detailQuery.data.value ?? null);

const notFound = computed(() => {
  const error = detailQuery.error.value;
  return error instanceof ApiError && (error.status === 404 || error.status === 403);
});

const statusOptions = computed(() => {
  if (!ticket.value) return [];
  return allowedTransitions(ticket.value.status, auth.user?.role ?? 'requester').map((value) => ({
    value,
    label: t(`status.${value}`),
  }));
});

const priorityOptions = computed(() => TICKET_PRIORITIES.map((value) => ({ value, label: t(`priority.${value}`) })));

const assigneeOptions = computed(() => {
  const agents = agentsQuery.data.value ?? [];
  if (auth.isAdmin) return agents.map(toOption);
  return agents.filter((agent: UserDto) => agent.id === auth.user?.id).map(toOption);
});

function toOption(agent: UserDto): { value: number; label: string } {
  return { value: agent.id, label: agent.name };
}

const selectedStatus = ref<TicketStatus | undefined>(undefined);
const selectedPriority = ref<TicketPriority | undefined>(undefined);
const selectedAssignee = ref<number | undefined>(undefined);
const comment = ref('');

const updateMutation = useMutation({
  mutationFn: (input: Parameters<typeof ticketsApi.update>[1]) => ticketsApi.update(id.value, input),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.ticket(id.value) });
    queryClient.invalidateQueries({ queryKey: queryKeys.ticketsRoot });
    toast.add({ severity: 'success', summary: t('ticket.updatedToast'), life: 2500 });
  },
  onError: (error: Error) => toast.add({ severity: 'error', summary: t('ticket.actionFailed'), detail: error.message, life: 4000 }),
});

const commentMutation = useMutation({
  mutationFn: (body: string) => ticketsApi.comment(id.value, body),
  onSuccess: () => {
    comment.value = '';
    queryClient.invalidateQueries({ queryKey: queryKeys.ticket(id.value) });
    toast.add({ severity: 'success', summary: t('ticket.commentAdded'), life: 2000 });
  },
  onError: (error: Error) => toast.add({ severity: 'error', summary: t('ticket.actionFailed'), detail: error.message, life: 4000 }),
});

function changeStatus(value: TicketStatus): void {
  updateMutation.mutate({ status: value });
  selectedStatus.value = undefined;
}

function changePriority(value: TicketPriority): void {
  updateMutation.mutate({ priority: value });
}

function changeAssignee(value: number | null): void {
  updateMutation.mutate({ assigneeId: value });
}

function submitComment(): void {
  const body = comment.value.trim();
  if (!body) return;
  commentMutation.mutate(body);
}

useTicketsRealtime(currentId);
</script>

<template>
  <section class="mx-auto max-w-3xl space-y-4">
    <div class="flex items-center gap-2">
      <Button icon="pi pi-arrow-left" text severity="secondary" :label="t('common.back')" @click="router.push('/tickets')" />
    </div>

    <div v-if="detailQuery.isPending.value" class="space-y-3">
      <Skeleton height="2rem" />
      <Skeleton height="1rem" :width="'80%'" />
      <Skeleton height="8rem" />
    </div>

    <div v-else-if="notFound" class="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
      <i class="pi pi-exclamation-triangle mb-2 text-2xl text-amber-500" />
      <p>{{ t('ticket.notFound') }}</p>
    </div>

    <template v-else-if="ticket">
      <div class="rounded-xl border border-slate-200 bg-white p-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div class="text-xs text-slate-400">#{{ ticket.id }}</div>
            <h1 class="text-xl font-semibold text-slate-800">{{ ticket.title }}</h1>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <StatusTag :status="ticket.status" />
            <PriorityTag :priority="ticket.priority" />
            <SlaBadge :breached="ticket.slaBreached" :at-risk="ticket.slaAtRisk" :due-at="ticket.slaDueAt" />
          </div>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-4 text-sm text-slate-600 sm:grid-cols-4">
          <div>
            <div class="text-xs uppercase text-slate-400">{{ t('ticket.author') }}</div>
            {{ ticket.author.name }}
          </div>
          <div>
            <div class="text-xs uppercase text-slate-400">{{ t('tickets.assignee') }}</div>
            {{ ticket.assignee?.name ?? t('ticket.unassigned') }}
          </div>
          <div>
            <div class="text-xs uppercase text-slate-400">{{ t('tickets.category') }}</div>
            {{ ticket.category?.name ?? t('common.none') }}
          </div>
          <div>
            <div class="text-xs uppercase text-slate-400">{{ t('ticket.created') }}</div>
            {{ formatDateTime(ticket.createdAt, locale) }}
          </div>
        </div>

        <div class="mt-4 border-t border-slate-100 pt-4">
          <div class="mb-1 text-xs uppercase text-slate-400">{{ t('ticket.description') }}</div>
          <p class="whitespace-pre-wrap text-sm text-slate-700">{{ ticket.description }}</p>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-6">
        <h2 class="mb-3 text-sm font-semibold text-slate-700">{{ t('common.actions') }}</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div class="flex flex-col gap-1">
            <label class="text-xs text-slate-500">{{ t('ticket.changeStatus') }}</label>
            <Select
              v-model="selectedStatus"
              :options="statusOptions"
              option-label="label"
              option-value="value"
              :placeholder="t('ticket.changeStatus')"
              :disabled="statusOptions.length === 0"
              fluid
              data-testid="status-select"
              @update:model-value="(value: TicketStatus) => value && changeStatus(value)"
            />
          </div>

          <div v-if="auth.isStaff" class="flex flex-col gap-1">
            <label class="text-xs text-slate-500">{{ t('ticket.assign') }}</label>
            <Select
              v-model="selectedAssignee"
              :options="assigneeOptions"
              option-label="label"
              option-value="value"
              :placeholder="ticket.assignee?.name ?? t('ticket.unassigned')"
              :show-clear="auth.isAdmin"
              fluid
              data-testid="assignee-select"
              @update:model-value="(value: number | null) => changeAssignee(value ?? null)"
            />
          </div>

          <div v-if="auth.isStaff" class="flex flex-col gap-1">
            <label class="text-xs text-slate-500">{{ t('tickets.priority') }}</label>
            <Select
              v-model="selectedPriority"
              :options="priorityOptions"
              option-label="label"
              option-value="value"
              :placeholder="t(`priority.${ticket.priority}`)"
              fluid
              @update:model-value="(value: TicketPriority) => value && changePriority(value)"
            />
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-6">
        <h2 class="mb-3 text-sm font-semibold text-slate-700">
          {{ t('ticket.comments') }}
          <span class="ml-1 text-xs font-normal text-slate-400">{{ ticket.comments.length }}</span>
        </h2>

        <ul class="space-y-3">
          <li v-if="ticket.comments.length === 0" class="text-sm text-slate-400">{{ t('ticket.noComments') }}</li>
          <li v-for="entry in ticket.comments" :key="entry.id" class="rounded-lg bg-slate-50 p-3">
            <div class="mb-1 flex items-center justify-between text-xs text-slate-400">
              <span class="font-medium text-slate-600">{{ entry.author.name }}</span>
              <span>{{ formatDateTime(entry.createdAt, locale) }}</span>
            </div>
            <p class="whitespace-pre-wrap text-sm text-slate-700">{{ entry.body }}</p>
          </li>
        </ul>

        <div class="mt-4 flex items-start gap-2">
          <Textarea v-model="comment" rows="2" :placeholder="t('ticket.commentPlaceholder')" class="flex-1" data-testid="comment-input" />
          <Button
            :label="t('ticket.addComment')"
            icon="pi pi-send"
            :loading="commentMutation.isPending.value"
            :disabled="comment.trim().length === 0"
            data-testid="comment-submit"
            @click="submitComment"
          />
        </div>
      </div>
    </template>
  </section>
</template>
