<script lang="ts">
	import Card from '#components/Card.svelte';
	import ChannelAvatar from '#components/channels/ChannelAvatar.svelte';
	import { config } from '#lib/config.js';
	import { humanFileSize } from '#lib/utils.js';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { ResolvedPathname } from '$app/types';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const channelUrl = $derived(`${config.assetsPath}/${data.channel.id}`);
	const bannerUrl = $derived(`${channelUrl}/assets/banner.jpg`);

	const tabs: { label: string; href: ResolvedPathname }[] = $derived([
		{
			label: 'Videos',
			href: resolve('/(app)/channels/[channelId]', {
				channelId: data.channel.id,
			}),
		},
		{
			label: 'Streams',
			href: resolve('/(app)/channels/[channelId]/streams', {
				channelId: data.channel.id,
			}),
		},
		{
			label: 'Shorts',
			href: resolve('/(app)/channels/[channelId]/shorts', {
				channelId: data.channel.id,
			}),
		},
		{
			label: 'About',
			href: resolve('/(app)/channels/[channelId]/about', {
				channelId: data.channel.id,
			}),
		},
		{
			label: 'Downloads',
			href: resolve('/(app)/channels/[channelId]/downloads', {
				channelId: data.channel.id,
			}),
		},
	]);
</script>

<section class="flex flex-col gap-4 max-w-5xl mx-auto">
	<Card classBody="pb-0">
		{#snippet figure()}
			<figure>
				<img src={bannerUrl} alt="Channel banner" />
			</figure>
		{/snippet}

		<div class="flex flex-col">
			<div class="flex">
				<ChannelAvatar channelId={data.channel.id} size={24} class="mr-4" />
				<div class="flex flex-col">
					<span class="text-4xl font-bold">{data.channel.name}</span>
					<div>
						<span>{data.stats.videos} videos</span>
						•
						<span>{data.stats.streams} streams</span>
						•
						<span>{data.stats.shorts} shorts</span>
					</div>
					<span>{humanFileSize(data.stats.directorySize)}</span>
				</div>
			</div>
		</div>

		<div role="tablist" class="tabs tabs-border mx-auto tabs-xl">
			{#each tabs as tab (tab.label)}
				<a
					role="tab"
					class="tab"
					href={tab.href}
					class:tab-active={page.url.pathname === tab.href}
				>
					{tab.label}
				</a>
			{/each}
		</div>
	</Card>

	{@render children()}
</section>
