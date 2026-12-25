export interface DialogConfig {
	id: string
	version: number
	priority: number // Lower number means higher priority
	enabled: boolean
	/** Skip the first page loads: the dialog appears from this one on. */
	minLoads?: number
	component: string
	minShowInterval?: number
}
