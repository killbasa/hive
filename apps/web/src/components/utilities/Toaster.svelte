<script lang="ts">
	import { flip } from 'svelte/animate';
	import { fly } from 'svelte/transition';
	// biome-ignore lint/correctness/noUnusedImports: legacy
	import { toast } from '#lib/stores/toasts.js';
	import { getVideoContext } from '#lib/stores/video.js';
	import { page } from '$app/state';
	import Toast from './Toast.svelte';

	const video = getVideoContext();

	let isWatchPage = $derived(
		page.route.id?.startsWith('/(app)/watch') ?? false,
	);
	let minimizedStyle = $derived.by(() => {
		if (isWatchPage || !$video) {
			return 'bottom-4';
		}
		return 'bottom-72';
	});
</script>

<ul class="right-4 fixed list-none pointer-events-none z-9999 {minimizedStyle}">
	{#each $toast as item (item.id)}
		<li
			in:fly={item.intro}
			out:fly={item.intro}
			animate:flip={{ duration: 200 }}
		>
			<Toast {item} />
		</li>
	{/each}
</ul>
