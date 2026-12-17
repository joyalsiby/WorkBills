<script setup lang="ts">
import DefaultTheme from "vitepress/theme";

const { Layout } = DefaultTheme;
</script>

<template>
  <div class="wb-shell">
    <!-- Native CSS Scroll-Driven Top Progress Line -->
    <div aria-hidden="true" class="native-scroll-progress" />
    <Layout />
  </div>
</template>
