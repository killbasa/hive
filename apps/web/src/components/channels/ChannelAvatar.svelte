<script lang="ts">
	import { config } from '#lib/config.js';

	let {
		channelId,
		...rest
	}: {
		channelId: string;
		class?: string;
	} = $props();
</script>

<div class="avatar {rest.class ?? ''}">
	<div class="mask mask-circle">
		<img
			src="{config.assetsPath}/{channelId}/assets/avatar.jpg"
			alt="Channel avatar"
		/>
	</div>
</div>
