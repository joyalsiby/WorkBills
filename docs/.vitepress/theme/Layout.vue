<script setup lang="ts">
import DefaultTheme from "vitepress/theme";
import imgCreatorPreview from "../../images/creator-preview.webp";

const { Layout } = DefaultTheme;
</script>

<template>
  <div class="wb-shell">
    <!-- Native CSS Scroll-Driven Top Progress Line -->
    <div aria-hidden="true" class="native-scroll-progress" />
    <Layout>
      <template #aside-outline-after>
        <a
          href="https://joyalsiby.com/"
          target="_blank"
          rel="noopener noreferrer"
          class="wb-aside-maker"
        >
          <div class="wb-aside-maker-media">
            <img
              :src="imgCreatorPreview"
              alt="Joyal Siby portfolio preview"
              loading="lazy"
            />
          </div>
          <div class="wb-aside-maker-body">
            <span class="wb-aside-maker-title">Built by Joyal Siby</span>
            <span class="wb-aside-maker-desc">
              Like the craft behind WorkBills? See more products &amp; case studies.
            </span>
            <span class="wb-aside-maker-link">joyalsiby.com ↗</span>
          </div>
        </a>
      </template>
    </Layout>
  </div>
</template>
