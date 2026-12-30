declare module "#auth-utils" {
	interface User {
		/** Mindenit ID `sub` */
		id: string
		name: string
	}

	/** Never leaves the server. */
	interface SecureSessionData {
		accessToken: string
		refreshToken?: string
		/** Unix ms */
		expiresAt: number
	}
}

export {}
