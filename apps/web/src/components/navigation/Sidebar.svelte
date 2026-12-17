<script lang="ts">
	import DownloadIcon from '@lucide/svelte/icons/download';
	import ListIcon from '@lucide/svelte/icons/list';
	import LogoutIcon from '@lucide/svelte/icons/log-out';
	import RadarIcon from '@lucide/svelte/icons/radar';
	import GearIcon from '@lucide/svelte/icons/settings';
	import TvIcon from '@lucide/svelte/icons/tv';
	import HiveIcon from '#components/images/HiveIcon.svelte';
	import { client } from '#lib/client.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	async function logout() {
		await client.POST('/auth/logout', {
			headers: { 'Content-Type': null },
		});

		await goto(resolve('/(public)/login'));
	}
</script>

<aside
	class="bg-slate-800 min-h-screen w-content lg:w-48 sticky top-0 col-span-1 justify-between border-r border-slate-700"
>
	<div class="flex flex-col h-full justify-between">
		<div>
			<div class="m-1">
				<a
					class="select-none p-2 text-3xl flex h-full items-center gap-2"
					href={resolve('/(app)')}
				>
					<HiveIcon class="size-9" />
					<span class="hidden lg:block">Hive</span>
				</a>
			</div>

			<div class="m-1 h-px"></div>

			<ul class="w-full">
				<li>
					<a
						href={resolve('/(app)/channels')}
						class="sidebar-item"
						class:sidebar-active={page.route.id?.startsWith('/(app)/channels')}
					>
						<ListIcon class="size-5" />
						<span class="hidden lg:block">Channels</span>
					</a>
				</li>
				<li>
					<a
						href={resolve('/(app)/streams')}
						class="sidebar-item"
						class:sidebar-active={page.route.id?.startsWith('/(app)/streams')}
					>
						<TvIcon class="size-5" />
						<span class="hidden lg:block">Streams</span>
					</a>
				</li>
				<li>
					<a
						href={resolve('/(app)/scans')}
						class="sidebar-item"
						class:sidebar-active={page.route.id?.startsWith('/(app)/scans')}
					>
						<RadarIcon class="size-5" />
						<span class="hidden lg:block">Scans</span>
					</a>
				</li>
				<li>
					<a
						href={resolve('/(app)/downloads')}
						class="sidebar-item"
						class:sidebar-active={page.route.id?.startsWith('/(app)/downloads')}
					>
						<DownloadIcon class="size-5" />
						<span class="hidden lg:block">Downloads</span>
					</a>
				</li>
			</ul>
		</div>

		<ul class="w-full">
			<li>
				<a href={resolve('/(app)/settings')} class="sidebar-item">
					<GearIcon class="size-5" />
					<span class="hidden lg:block">Settings</span>
				</a>
			</li>
			<li>
				<button
					type="button"
					onclick={logout}
					class="sidebar-item cursor-pointer w-full"
				>
					<LogoutIcon class="size-5" />
					<span class="hidden lg:block">Sign out</span>
				</button>
			</li>
		</ul>
	</div>
</aside>

<style lang="postcss">
	@reference "#lib/styles/tailwind.css";

	ul {
		@apply list-none p-0 m-0;

		li {
			@apply m-2;
		}
	}

	.sidebar-item {
		@apply flex p-2 justify-center items-center lg:justify-start gap-2 text-slate-400 hover:text-slate-200 rounded;

		&:hover {
			@apply bg-slate-700;
		}
	}

	.sidebar-active {
		@apply bg-slate-700 text-slate-200;
	}
</style>
