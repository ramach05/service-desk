<script setup lang="ts">
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { useToast } from 'primevue/usetoast';

import { TICKET_PRIORITIES, type CategoryDto, type TicketCreateInput } from '@service-desk/shared';
import { ApiError, categoriesApi, ticketsApi } from '~/utils/api';
import { queryKeys } from '~/utils/query-keys';

const { t } = useI18n();
const toast = useToast();
const router = useRouter();
const queryClient = useQueryClient();

const title = ref('');
const description = ref('');
const priority = ref<TicketCreateInput['priority'] | undefined>(undefined);
const categoryId = ref<number | undefined>(undefined);
const formError = ref<string | null>(null);

const categoriesQuery = useQuery({
  queryKey: queryKeys.categories,
  queryFn: () => categoriesApi.list(),
  staleTime: 300_000,
});

const priorityOptions = computed(() => TICKET_PRIORITIES.map((value) => ({ value, label: t(`priority.${value}`) })));
const categoryOptions = computed(() =>
  (categoriesQuery.data.value ?? []).map((category: CategoryDto) => ({ value: category.id, label: category.name })),
);

const createMutation = useMutation({
  mutationFn: (input: TicketCreateInput) => ticketsApi.create(input),
  onSuccess: async (ticket) => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.ticketsRoot });
    toast.add({ severity: 'success', summary: `#${ticket.id} ${ticket.title}`, life: 3000 });
    await router.push(`/tickets/${ticket.id}`);
  },
  onError: (error: unknown) => {
    formError.value = error instanceof ApiError ? error.message : String(error);
  },
});

const isValid = computed(
  () => title.value.trim().length >= 3 && description.value.trim().length >= 5 && priority.value !== undefined,
);

function submit(): void {
  if (!isValid.value) {
    if (title.value.trim().length < 3) formError.value = t('tickets.errors.titleRequired');
    else if (description.value.trim().length < 5) formError.value = t('tickets.errors.descriptionRequired');
    else formError.value = t('tickets.errors.priorityRequired');
    return;
  }
  formError.value = null;
  createMutation.mutate({
    title: title.value.trim(),
    description: description.value.trim(),
    priority: priority.value as TicketCreateInput['priority'],
    categoryId: categoryId.value ?? null,
  });
}
</script>

<template>
  <section class="mx-auto max-w-2xl space-y-4">
    <div class="flex items-center gap-2">
      <Button icon="pi pi-arrow-left" text severity="secondary" :label="t('common.back')" @click="router.back()" />
    </div>

    <h1 class="text-2xl font-semibold text-slate-800">{{ t('tickets.new.title') }}</h1>

    <form class="space-y-4 rounded-xl border border-slate-200 bg-white p-6" data-testid="ticket-form" @submit.prevent="submit">
      <div class="flex flex-col gap-1">
        <label for="title" class="text-sm font-medium text-slate-700">{{ t('tickets.new.ticketTitle') }}</label>
        <InputText id="title" v-model="title" maxlength="140" data-testid="field-title" />
      </div>

      <div class="flex flex-col gap-1">
        <label for="description" class="text-sm font-medium text-slate-700">{{ t('tickets.new.description') }}</label>
        <Textarea id="description" v-model="description" rows="6" maxlength="4000" auto-resize data-testid="field-description" />
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1">
          <label class="text-sm font-medium text-slate-700">{{ t('tickets.priority') }}</label>
          <Select v-model="priority" :options="priorityOptions" option-label="label" option-value="value" :placeholder="t('tickets.priority')" fluid data-testid="field-priority" />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-sm font-medium text-slate-700">{{ t('tickets.category') }} <span class="text-slate-400">({{ t('common.optional') }})</span></label>
          <Select v-model="categoryId" :options="categoryOptions" option-label="label" option-value="value" :placeholder="t('common.none')" show-clear fluid data-testid="field-category" />
        </div>
      </div>

      <p v-if="formError" class="text-sm text-red-600" data-testid="form-error">{{ formError }}</p>

      <div class="flex justify-end gap-2 pt-2">
        <Button type="button" :label="t('common.cancel')" severity="secondary" text @click="router.back()" />
        <Button type="submit" :label="t('tickets.new.submit')" :loading="createMutation.isPending.value" :disabled="!isValid" data-testid="submit-ticket" />
      </div>
    </form>
  </section>
</template>
