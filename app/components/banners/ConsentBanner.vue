<script setup lang="ts">
import { AnimatePresence, motion } from "motion-v"

/**
 * Analytics consent banner — shown once when the user hasn't yet made a choice.
 *
 * Placement: fixed bottom center, near the bottom edge.
 * Animation: slide up / fade on first appearance; fade out on dismiss.
 * Choice is persisted by useConsent() in localStorage (STORAGE_KEYS.analyticsConsent).
 */

const { isPending, acceptConsent, declineConsent } = useConsent()

const { isNewLayout } = storeToRefs(useSettingsStore())
</script>

<template>
	<ClientOnly>
		<Teleport to="body">
			<AnimatePresence>
				<motion.div
					v-if="isPending"
					key="consent-banner"
					role="dialog"
					aria-live="polite"
					aria-label="Згода на аналітику"
					:initial="{ opacity: 0, y: 24 }"
					:animate="{ opacity: 1, y: 0 }"
					:exit="{ opacity: 0, y: 16 }"
					:transition="{ duration: 0.25, ease: 'easeOut' }"
					:class="isNewLayout ? 'bottom-6' : 'bottom-24 md:bottom-6'"
					class="fixed left-1/2 z-50 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 px-0"
				>
					<MiCard
						class="shadow-el3 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
					>
						<!-- Text block -->
						<div class="min-w-0 flex-1">
							<p class="text-sm font-medium">Аналітика використання</p>
							<p class="text-fg-2 mt-0.5 text-xs leading-relaxed">
								Ми використовуємо Google Analytics, щоб розуміти, як користуються
								застосунком. Жодної реклами, жодного продажу даних. Відмова не
								впливає на роботу.
							</p>
						</div>

						<!-- Actions -->
						<div class="flex shrink-0 gap-2">
							<MiButton variant="outline" size="sm" @click="declineConsent">
								Відхилити
							</MiButton>
							<MiButton variant="primary" size="sm" @click="acceptConsent">
								Прийняти
							</MiButton>
						</div>
					</MiCard>
				</motion.div>
			</AnimatePresence>
		</Teleport>
	</ClientOnly>
</template>
