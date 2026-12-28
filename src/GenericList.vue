<script setup lang="ts" generic="T">
defineProps<{
  items: T[]
}>()
</script>

<template>
  <ul>
    <li v-for="(item, index) in items" :key="index">
      <slot :item="item" />
    </li>
  </ul>
</template>
