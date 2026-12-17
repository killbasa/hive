<script lang="ts">
	import { debounce } from '@hive/common';
	import HiveIcon from '#components/images/HiveIcon.svelte';
	import { client } from '#lib/client.js';
	import { toast } from '#lib/stores/toasts.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { FormEventHandler } from 'svelte/elements';

	let exists = $state<boolean>();
	let username = $state('');
	let loginPassword = $state('');

	let signupPassword = $state('');
	let signupConfirmPassword = $state('');
	let signupDisabled = $derived(
		username === '' ||
			signupPassword === '' ||
			signupPassword !== signupConfirmPassword,
	);

	const checkUsername = debounce(async () => {
		if (username === '') {
			exists = undefined;
			return;
		}

		const response = await client.POST('/users/exists', {
			body: {
				username,
			},
		});

		if (response.error) {
			toast.error('Something went wrong');
		} else {
			exists = response.data.exists;
		}
	}, 500);

	const handleLogin: FormEventHandler<HTMLFormElement> = async (event) => {
		event.preventDefault();

		const response = await client.POST('/auth/credentials/login', {
			body: {
				username,
				password: loginPassword,
			},
		});

		if (response.response.ok) {
			await goto(resolve('/(app)'));
		} else {
			toast.error(response.error?.message ?? 'An error occurred');
		}
	};

	const handleSignup: FormEventHandler<HTMLFormElement> = async (event) => {
		event.preventDefault();

		if (signupPassword !== signupConfirmPassword) {
			toast.error('Passwords do not match');
			return;
		}

		const { response, error } = await client.PUT('/auth/credentials/signup', {
			body: {
				username,
				password: signupPassword,
			},
		});

		if (response.ok) {
			toast.success('Account created');
			exists = true;
		} else if (response.status === 403) {
			toast.error('User registration is disabled');
		} else if (response.status === 409) {
			toast.error('User already exists');
		} else {
			toast.error(error?.message ?? 'An error occurred');
		}
	};
</script>

<svelte:head>
	<title>Login</title>
</svelte:head>

<div
	class="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/3 flex flex-col"
>
	<div class="select-none p-2 text-3xl flex h-full items-center gap-2">
		<HiveIcon class="size-9" />
		<h1>Hive</h1>
	</div>

	<div class="flex flex-col w-80">
		<input
			type="text"
			name="username"
			placeholder="Username"
			class="input input-bordered focus:input-primary mt-4 mb-2"
			bind:value={username}
			oninput={checkUsername}
			autocomplete="off"
		/>

		{#if exists === true}
			<form onsubmit={handleLogin} class="flex flex-col gap-4">
				<input
					type="password"
					name="password"
					placeholder="Password"
					class="input input-bordered focus:input-primary"
					bind:value={loginPassword}
				/>
				<button type="submit" class="btn btn-primary">Log in</button>
			</form>
		{:else if exists === false}
			<form onsubmit={handleSignup} class="flex flex-col gap-4">
				<div class="flex flex-col gap-2">
					<input
						type="password"
						name="password"
						placeholder="Password"
						class="input input-bordered focus:input-primary"
						bind:value={signupPassword}
					/>
					<input
						type="password"
						name="password"
						placeholder="Confirm password"
						class="input input-bordered focus:input-primary"
						bind:value={signupConfirmPassword}
					/>
				</div>

				<button type="submit" class="btn btn-primary" disabled={signupDisabled}>
					Create account
				</button>
			</form>
		{/if}
	</div>
</div>
