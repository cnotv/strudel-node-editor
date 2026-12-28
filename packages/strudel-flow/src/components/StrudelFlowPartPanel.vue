<script setup lang="ts">
defineProps<{
  name: string
}>()
</script>

<template>
  <div class="strudel-flow-part-panel">
    <span class="strudel-flow-part-panel__screw strudel-flow-part-panel__screw--start" />
    <span class="strudel-flow-part-panel__screw strudel-flow-part-panel__screw--end" />
    <p class="strudel-flow-part-panel__name">{{ name }}</p>
    <span class="strudel-flow-part-panel__stripe" />
  </div>
</template>
