<script lang="ts">
	import { config } from '#lib/config.js';

	let {
		channelId,
		size = 12,
		...rest
	}: {
		channelId: string;
		size?: number;
		class?: string;
	} = $props();
</script>

<div class="avatar {rest.class ?? ''}">
	<div class="mask mask-circle h-{size} w-{size}">
		<img
			src="{config.assetsPath}/{channelId}/assets/avatar.jpg"
			alt="Channel avatar"
		/>
	</div>
</div>
