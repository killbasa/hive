<script lang="ts">
	import type { Video } from '#lib/types/videos.js';

	let {
		video,
		class: cls = '',
	}: {
		video: Video;
		class?: string;
	} = $props();
</script>

<aside class={cls}>
	<iframe
		title="YouTube Live Chat"
		src="https://www.youtube.com/live_chat?v={video.id}&embed_domain={window
			.location.hostname}"
		frameborder="0"
		class="size-full"
	></iframe>
</aside>
