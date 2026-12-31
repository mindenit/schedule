<script setup lang="ts">
import { format } from "date-fns"

const isOpen = useState(DIALOG_KEYS.account, () => false)
const { loggedIn, user, error: sessionError } = useUserSession()
const syncStore = useSyncStore()
const { status, question, isQuestionOpen, lastSyncedAt, skippedLinks } = storeToRefs(syncStore)

const statusText = computed(() => {
	if (question.value) return "Призупинено: потрібне ваше рішення"
	switch (status.value) {
		case "syncing":
			return "Синхронізуємо…"
		case "synced":
			return `Синхронізовано о ${format(lastSyncedAt.value!, "HH:mm")}`
		case "delayed":
			return "Сервер зараз недоступний, спробуємо пізніше"
		case "unauthorized":
			return "Сесія завершилась, увійдіть знову"
		case "failed":
			return "Не вдалося синхронізувати. Дані збережені на цьому пристрої"
		default:
			return "Очікує на синхронізацію"
	}
})

const isSignOutOpen = ref(false)
const isBusy = ref(false)
/** The final sync before clearing the device did not save everything. */
const isLossPossible = ref(false)

function openSignOut() {
	isLossPossible.value = false
	isSignOutOpen.value = true
}

async function signOut(options?: Parameters<typeof syncStore.signOut>[0]) {
	isBusy.value = true
	try {
		await syncStore.signOut(options)
	} catch {
		toast.error(options?.eraseAccount ? "Не вдалося видалити дані" : "Не вдалося вийти", {
			description: "Перевірте з'єднання та спробуйте ще раз",
		})
	} finally {
		isBusy.value = false
	}
}

async function clearAndSignOut() {
	if (!isLossPossible.value) {
		isBusy.value = true
		const isSynced = await syncStore.sync()
		isBusy.value = false
		if (!isSynced || skippedLinks.value > 0) {
			isLossPossible.value = true
			return
		}
	}
	await signOut({ clearDevice: true })
}
</script>

<template>
	<MiDialog v-model:open="isOpen" size="lg" title="Акаунт">
		<MiSection
			v-if="!loggedIn"
			heading="Mindenit ID"
			description="Увійдіть, щоб посилання, збережені розклади та налаштування були однакові на всіх ваших пристроях."
			:level="3"
			:landmark="false"
		>
			<MiAlert v-if="sessionError" tone="warn" class="mb-3">
				Не вдалося перевірити, чи ви увійшли. Перевірте з'єднання.
			</MiAlert>
			<MiAlert v-else-if="status === 'unauthorized'" class="mb-3">
				Сесія завершилась. Усе збережене лишилось на цьому пристрої.
			</MiAlert>
			<MiButton href="/auth/mindenit" variant="primary">
				<AppIcon name="ph:sign-in" />
				Увійти
			</MiButton>
		</MiSection>

		<MiSection v-else heading="Mindenit ID" :level="3" :landmark="false">
			<MiList>
				<MiListRow>
					<MiAvatar :name="user?.name" />
					<span class="mi-list__text">
						<span class="mi-list__title">{{ user?.name || "Ваш акаунт" }}</span>
					</span>
					<MiButton
						href="https://id.mindenit.org/account"
						target="_blank"
						rel="noopener"
						size="sm"
						variant="outline"
					>
						<AppIcon name="ph:pencil-simple" />
						Профіль
					</MiButton>
					<MiButton size="sm" variant="outline" @click="openSignOut">
						<AppIcon name="ph:sign-out" />
						Вийти
					</MiButton>
				</MiListRow>

				<MiListRow>
					<span class="mi-list__text">
						<span class="mi-list__title">Синхронізація</span>
						<span class="mi-list__sub" role="status">{{ statusText }}</span>
						<span v-if="skippedLinks > 0" class="mi-list__sub">
							Лише на цьому пристрої: {{ skippedLinks }}
							{{ pluralUk(skippedLinks, "посилання", "посилання", "посилань") }}
							(некоректні або понад ліміт)
						</span>
					</span>
					<MiButton
						v-if="question"
						size="sm"
						variant="primary"
						@click="isQuestionOpen = true"
					>
						Вирішити
					</MiButton>
					<MiButton
						v-else-if="status === 'unauthorized'"
						href="/auth/mindenit"
						size="sm"
						variant="primary"
					>
						Увійти
					</MiButton>
					<MiButton
						v-else
						size="sm"
						variant="outline"
						:loading="status === 'syncing'"
						@click="syncStore.sync()"
					>
						<AppIcon name="ph:arrows-clockwise" />
						Оновити
					</MiButton>
				</MiListRow>

				<MiListRow>
					<span class="mi-list__text">
						<span class="mi-list__title">Синхронізовані дані</span>
						<span class="mi-list__sub">
							Видалити з акаунта. На цьому пристрої вони залишаться
						</span>
					</span>
					<MiAlertDialog
						title="Видалити дані з акаунта?"
						description="Посилання, розклади та налаштування зникнуть з акаунта, і ви вийдете з нього. На ваших пристроях вони залишаться."
						confirm-label="Видалити й вийти"
						destructive
						@confirm="signOut({ eraseAccount: true })"
					>
						<template #trigger>
							<MiButton size="sm" variant="danger" :loading="isBusy">
								<AppIcon name="ph:trash" />
								Видалити
							</MiButton>
						</template>
					</MiAlertDialog>
				</MiListRow>
			</MiList>

			<MiDialog
				v-model:open="isSignOutOpen"
				size="md-wide"
				title="Вийти з акаунта"
				description="Що зробити з посиланнями та розкладами на цьому пристрої? На чужому пристрої краще їх очистити."
			>
				<MiAlert v-if="isLossPossible" tone="warn">
					Не все вдалося зберегти в акаунті. Якщо очистити пристрій зараз, ці зміни буде
					втрачено.
				</MiAlert>
				<template #footer>
					<MiButton variant="primary" :disabled="isBusy" @click="signOut()">
						Залишити дані й вийти
					</MiButton>
					<MiButton
						variant="danger"
						:loading="isBusy"
						:disabled="isBusy"
						@click="clearAndSignOut"
					>
						{{ isLossPossible ? "Усе одно очистити й вийти" : "Очистити й вийти" }}
					</MiButton>
				</template>
			</MiDialog>
		</MiSection>
	</MiDialog>
</template>
