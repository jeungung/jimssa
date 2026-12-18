/** 업로드 전에 사진을 maxBytes(기본 200KB) 이하 JPEG 로 줄임 */
export async function compressImage(file: Blob, maxBytes = 200_000, maxDim = 1400): Promise<Blob> {
  const img = await loadImage(file)
  let dim = maxDim
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, dim / Math.max(img.width, img.height))
    const w = Math.round(img.width * scale)
    const h = Math.round(img.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)
    for (let q = 0.82; q >= 0.5; q -= 0.08) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q))
      if (blob && blob.size <= maxBytes) return blob
    }
    dim = Math.round(dim * 0.75)
  }
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 800 / Math.max(img.width, img.height))
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return await new Promise<Blob>((r, j) => canvas.toBlob((b) => (b ? r(b) : j(new Error('압축 실패'))), 'image/jpeg', 0.5))
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      res(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      rej(new Error('이미지를 읽을 수 없어요 (HEIC 라면 카메라 설정에서 "높은 호환성"을 써 주세요)'))
    }
    img.src = url
  })
}
