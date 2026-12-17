<script lang="ts">
	import ExpandIcon from '@lucide/svelte/icons/expand';
	import XIcon from '@lucide/svelte/icons/x';
	import { onMount, setContext } from 'svelte';
	import { writable } from 'svelte/store';
	import { logger } from '#lib/logger.js';
	import { getVideoContext } from '#lib/stores/video.js';
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import FileSource from './FileSource.svelte';
	import YoutubeSource from './YoutubeSource.svelte';

	// TODO - appendChild can eventually be replaced with moveBefore
	// See: https://developer.mozilla.org/en-US/docs/Web/API/Element/moveBefore

	const video = getVideoContext();

	// TODO - This probably needs to be handled properly
	let videoElement = $state<HTMLVideoElement | HTMLEmbedElement | null>(null);
	let miniplayerElement: HTMLDivElement;

	let currentTime = writable(0);
	setContext('video-time', currentTime);

	let isWatchPage = $derived(
		page.route.id?.startsWith('/(app)/watch') ?? false,
	);
	let isLivestream = $derived<boolean>(
		$video?.type === 'stream' &&
			($video.status === 'live' || $video.status === 'upcoming'),
	);

	function closeVideo(): void {
		logger.debug('closing video');
		video.set(null);
		unmountVideo();
	}

	function mountVideo(): void {
		if (!videoElement) return;

		if (isWatchPage) {
			// Add video to watch page
			const watchPageElement = document.getElementById('video-container');

			if (watchPageElement && !watchPageElement.hasChildNodes()) {
				unmountVideo();

				logger.debug('mounting video');
				watchPageElement.appendChild(videoElement);
			}
		} else if (!miniplayerElement.hasChildNodes()) {
			unmountVideo();

			// Show mini player
			logger.debug('mounting mini video');
			miniplayerElement.appendChild(videoElement);
		}
	}

	function unmountVideo(): void {
		const element = document.getElementById('video-player');

		if (element) {
			logger.debug('removing previous video');
			element.remove();
		}
	}

	afterNavigate((data) => {
		if (data.shallow) return;
		if (!data.from || data.willUnload) return;

		// Close video if it's a short or the video is paused
		if (!isWatchPage) {
			if (
				(videoElement && 'paused' in videoElement && videoElement.paused) ||
				$video?.type === 'short'
			) {
				return closeVideo();
			} else if ($video?.type === 'stream' && $video?.status === 'upcoming') {
				return closeVideo();
			}
		}

		mountVideo();
	});

	if (import.meta.hot) {
		// Mount video if it was unmounted due to HMR
		onMount(() => {
			logger.debug('mounting video on reload');

			const watchPageElement = document.getElementById('video-container');
			if (watchPageElement) watchPageElement.innerHTML = '';

			mountVideo();
		});
	}
</script>

<div
	class="flex flex-col rounded-lg overflow-hidden z-9999 {$video && isWatchPage
		? //
			'w-full'
		: 'fixed bottom-2 right-2 w-100'}"
>
	{#if $video}
		{#if !isWatchPage}
			<div class="p-1 bg-slate-800 justify-end flex gap-1">
				<a
					href={resolve('/(app)/watch/[videoId]', {
						videoId: $video.id,
					})}
					title="Expand video"
				>
					<ExpandIcon class="p-0.5" />
				</a>
				<button
					type="button"
					onclick={closeVideo}
					title="Close video"
					class="cursor-pointer"
				>
					<XIcon />
				</button>
			</div>
			{#if !isLivestream}
				<progress
					class="progress-primary h-1"
					value={Math.floor($currentTime)}
					max={$video.duration}
				></progress>
			{/if}
		{/if}
	{/if}
	<div bind:this={miniplayerElement}></div>
</div>

{#if $video}
	{#key $video.id}
		{#if isLivestream}
			<YoutubeSource
				video={$video}
				class={isWatchPage ? 'rounded-lg' : 'rounded-b-lg'}
				bind:element={videoElement as HTMLEmbedElement}
			/>
		{:else}
			<FileSource
				video={$video}
				class={isWatchPage ? 'rounded-lg' : 'rounded-b-lg'}
				bind:element={videoElement as HTMLVideoElement}
			/>
		{/if}
	{/key}
{/if}

<style lang="postcss">
	progress {
		--rounded-box: 0;
	}
</style>
