<script setup lang="ts" generic="T">
defineProps<{
  options: T[]
}>()
</script>

<template>
  <select>
    <option v-for="(option, index) in options" :key="index">
      <slot :option="option" />
    </option>
  </select>
</template>
