<script setup lang="ts">
import Button from 'primevue/button';
import Dialog from 'primevue/dialog';
import InputNumber from 'primevue/inputnumber';
import InputText from 'primevue/inputtext';
import { useConfirm } from 'primevue/useconfirm';
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { useToast } from 'primevue/usetoast';

import type { CategoryDto } from '@service-desk/shared';
import { ApiError, categoriesApi } from '~/utils/api';
import { queryKeys } from '~/utils/query-keys';

definePageMeta({ middleware: 'admin' });

const { t } = useI18n();
const toast = useToast();
const confirm = useConfirm();
const queryClient = useQueryClient();

const categoriesQuery = useQuery({
  queryKey: queryKeys.categories,
  queryFn: () => categoriesApi.list(),
});

const dialogOpen = ref(false);
const name = ref('');
const slaHours = ref(24);
const formError = ref<string | null>(null);

const createMutation = useMutation({
  mutationFn: () => categoriesApi.create({ name: name.value.trim(), slaHours: slaHours.value }),
  onSuccess: (category) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    queryClient.invalidateQueries({ queryKey: queryKeys.ticketsRoot });
    toast.add({ severity: 'success', summary: t('admin.categoryCreated'), detail: category.name, life: 2500 });
    dialogOpen.value = false;
    name.value = '';
    slaHours.value = 24;
  },
  onError: (error: Error) => {
    formError.value = error instanceof ApiError ? error.message : error.message;
  },
});

const removeMutation = useMutation({
  mutationFn: (id: number) => categoriesApi.remove(id),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    queryClient.invalidateQueries({ queryKey: queryKeys.ticketsRoot });
    toast.add({ severity: 'success', summary: t('admin.categoryDeleted'), life: 2500 });
  },
  onError: (error: Error) => toast.add({ severity: 'error', summary: error.message, life: 3500 }),
});

function openDialog(): void {
  formError.value = null;
  dialogOpen.value = true;
}

function save(): void {
  if (name.value.trim().length < 2) {
    formError.value = t('auth.name') + ' ≥ 2';
    return;
  }
  createMutation.mutate();
}

function confirmRemove(category: CategoryDto): void {
  confirm.require({
    message: `${t('admin.deleteCategoryConfirm')}\n${category.name}`,
    header: t('common.delete'),
    acceptLabel: t('common.delete'),
    rejectLabel: t('common.cancel'),
    acceptClass: 'p-button-danger',
    accept: () => removeMutation.mutate(category.id),
  });
}

const categories = computed<CategoryDto[]>(() => categoriesQuery.data.value ?? []);
</script>

<template>
  <section class="space-y-4">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-800">{{ t('admin.categoriesTitle') }}</h1>
        <p class="text-sm text-slate-500">{{ t('admin.categoriesHint') }}</p>
      </div>
      <Button :label="t('admin.newCategory')" icon="pi pi-plus" data-testid="new-category" @click="openDialog" />
    </div>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-4 py-3">{{ t('admin.name') }}</th>
            <th class="px-4 py-3">{{ t('admin.slaHours') }}</th>
            <th class="px-4 py-3 text-right">{{ t('common.actions') }}</th>
          </tr>
        </thead>
        <tbody data-testid="categories-body">
          <tr v-if="categoriesQuery.isPending.value">
            <td colspan="3" class="px-4 py-8 text-center text-slate-400">{{ t('common.loading') }}</td>
          </tr>
          <tr v-else-if="categories.length === 0">
            <td colspan="3" class="px-4 py-8 text-center text-slate-400">{{ t('common.empty') }}</td>
          </tr>
          <tr v-for="category in categories" v-else :key="category.id" class="border-b border-slate-100 last:border-0">
            <td class="px-4 py-3 font-medium text-slate-800">{{ category.name }}</td>
            <td class="px-4 py-3 text-slate-600">{{ category.slaHours }} {{ t('dashboard.hours') }}</td>
            <td class="px-4 py-3 text-right">
              <Button icon="pi pi-trash" text severity="danger" size="small" data-testid="delete-category" @click="confirmRemove(category)" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <Dialog v-model:visible="dialogOpen" modal :header="t('admin.newCategory')" :style="{ width: '28rem' }">
      <div class="flex flex-col gap-4">
        <div class="flex flex-col gap-1">
          <label class="text-sm font-medium text-slate-700">{{ t('admin.name') }}</label>
          <InputText v-model="name" maxlength="60" data-testid="category-name" />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-sm font-medium text-slate-700">{{ t('admin.slaHours') }}</label>
          <InputNumber v-model="slaHours" :min="1" :max="8760" :use-grouping="false" data-testid="category-sla" />
        </div>
        <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>
      </div>
      <template #footer>
        <Button :label="t('common.cancel')" severity="secondary" text @click="dialogOpen = false" />
        <Button :label="t('common.create')" :loading="createMutation.isPending.value" data-testid="category-save" @click="save" />
      </template>
    </Dialog>
  </section>
</template>
