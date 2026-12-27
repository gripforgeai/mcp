// media_upload: an image of the computer goes to the storage (sending.ts), then asset_update adds it to the page of the asset.
import { createSending } from './sending.js'
import { openSource } from './source.js'
import { ask, LocalFailure, type LocalContext, type LocalTool } from './tool.js'

/**
 * Nothing is kept between two calls: an image is small, and a call that failed sends it again. An upload that the page
 * did not take is left to the server, which forgets it after 24 hours.
 */
export function createMediaUpload(context: LocalContext): LocalTool<'media_upload'> {
	const { start, sendFile } = createSending(context, 'media')

	return async ({ file_path, asset_id, caption, cover }, signal) => {
		const source = await openSource(file_path)
		try {
			// The server decides which images it shows. A model or a sound never is one: nothing is sent for nothing.
			if (!source.type.startsWith('image/'))
				throw new LocalFailure({
					code: 'upload.type_refused',
					detail: 'accepted: an image'
				})
			const pending = await start(source, signal)
			await sendFile(source, pending, signal)
			await source.assertUnchanged()
			const added = {
				upload_id: pending.ticket.upload_id,
				...(caption === undefined ? {} : { caption }),
				...(cover ? { cover } : {})
			}
			const { media, warnings } = await ask(
				context.hosted,
				'asset_update',
				{ asset_id, media: [added] },
				(answer) => Array.isArray(answer.media) && Array.isArray(answer.warnings),
				signal
			)
			const codes = new Set(warnings.map(({ code }) => code))
			const earlier = pending.ticket.warnings.filter(({ code }) => !codes.has(code))
			return { asset_id, media: media ?? [], warnings: [...earlier, ...warnings] }
		} finally {
			await source.close()
		}
	}
}
