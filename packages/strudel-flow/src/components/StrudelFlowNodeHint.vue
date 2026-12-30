<script setup lang="ts">
defineProps<{
  description: string
  /** The code the node writes now, shown as the example. */
  code: string
}>()
</script>

<template>
  <div class="strudel-flow-node__hint nodrag" role="note">
    <p class="strudel-flow-node__hint-text">{{ description }}</p>
    <p class="strudel-flow-node__hint-label">It writes</p>
    <pre class="strudel-flow-node__hint-code">{{ code }}</pre>
  </div>
</template>
