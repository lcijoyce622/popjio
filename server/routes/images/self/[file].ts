import { SELF_IMAGE_PREFIX } from '../../../../shared/constants/form'
import { isSelfImageFile } from '../../../../shared/rules/pending'
import { loadListingsBuild } from '../../../services/listings-build'

// 自助刊登的圖(打包時轉好的 JPEG);檔名不合格式或沒有這張都是 404
export default defineEventHandler(async (event) => {
  const file = getRouterParam(event, 'file') ?? ''
  if (!isSelfImageFile(file)) throw createError({ statusCode: 404 })
  const { images } = await loadListingsBuild()
  const image = images.get(`${SELF_IMAGE_PREFIX}${file}`)
  if (!image) throw createError({ statusCode: 404 })
  setResponseHeader(event, 'content-type', 'image/jpeg')
  return image.jpeg
})
