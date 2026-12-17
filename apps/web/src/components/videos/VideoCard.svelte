<script lang="ts">
	import { config } from '#lib/config.js';
	import { resolve } from '$app/paths';
	import type { Video } from '#lib/types/videos.js';

	let {
		video,
		showIcon = false,
	}: {
		video: Video;
		showIcon?: boolean;
	} = $props();

	const channelUrl = $derived(`${config.assetsPath}/${video.channelId}`);
</script>

<div class="card">
	<a href={resolve('/(app)/watch/[videoId]', { videoId: video.id })}>
		<div class="flex flex-col">
			<img
				src="{channelUrl}/videos/{video.id}/thumbnail.png"
				alt="Video thumbnail"
				loading="lazy"
				class="rounded-lg"
			/>
			{#if video.watchProgress > 0}
				<progress
					class="progress-primary h-2"
					value={Math.floor(video.watchProgress)}
					max={video.duration}
				></progress>
			{/if}
		</div>
	</a>
	<div class="p-2 flex gap-2">
		{#if showIcon}
			<a
				href={resolve('/(app)/channels/[channelId]', {
					channelId: video.channelId,
				})}
				class="mask mask-circle size-12 min-w-12"
			>
				<img
					src="{config.assetsPath}/{video.channelId}/assets/avatar.jpg"
					alt="Channel avatar"
				/>
			</a>
		{/if}
		<span class="text-lg font-semibold">{video.title}</span>
	</div>
</div>

<style lang="postcss">
	progress {
		--rounded-box: 0;
	}
</style>
