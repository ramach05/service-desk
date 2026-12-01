<script setup lang="ts">
import AppHeader from '~/components/AppHeader.vue';
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <AppHeader />
    <main class="page-container flex-1 py-6">
      <slot />
    </main>
    <footer class="border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-400">
      IT Service Desk · Nuxt 4 + NestJS
    </footer>
  </div>
</template>
