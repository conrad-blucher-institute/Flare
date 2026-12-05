<!--
HeaderInfo.vue

This component holds the info block that goes underneath the
header banner and before the charts on the page. It is to provide
any contextual information about what is on the page.

Created by: CJ Quintero
Created on: 12/05/2026
-->
<script setup>
/*
	Props:
    header: String - The header text to display in the info block.
      Accepts HTML for styling and formatting

		text: String - The text to display in the info block.
      Accepts HTML for styling and formatting
*/
defineProps({
	header: {
		type: String,
		required: true,
	},
	text: {
		type: String,
		required: true,
	}
})
</script>

<template>
<section class="max-w-[1500px] mx-auto px-5 py-8">
	<h2
		v-html="header"
		class="text-lg lg:text-3xl font-semibold text-center text-dark-text border-b-2 border-dark-text pb-2 mb-6"
	>
	</h2>
  <p v-html="text" class-="leading-relaxed"></p>
</section>
</template>
