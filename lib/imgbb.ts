/**
 * Utility function to upload an image to ImgBB.
 * 
 * @param imageFile - The File object representing the image to upload.
 * @returns The URL of the uploaded image.
 */
export async function uploadToImgBB(imageFile: File): Promise<string | null> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;

  if (!apiKey) {
    console.error("ImgBB API key is missing");
    return null;
  }

  const formData = new FormData();
  formData.append("image", imageFile);

  try {
    const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (data.success) {
      // Return the direct display URL
      return data.data.url;
    } else {
      console.error("ImgBB upload failed:", data.error.message);
      return null;
    }
  } catch (error) {
    console.error("Error uploading to ImgBB:", error);
    return null;
  }
}

interface UploadBatchOptions {
  concurrency?: number;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

async function compressImage(
  imageFile: File,
  maxWidth = 1600,
  maxHeight = 1600,
  quality = 0.8
): Promise<File> {
  if (!imageFile.type.startsWith("image/")) {
    return imageFile;
  }

  const imageBitmap = await createImageBitmap(imageFile);
  const widthRatio = maxWidth / imageBitmap.width;
  const heightRatio = maxHeight / imageBitmap.height;
  const ratio = Math.min(1, widthRatio, heightRatio);

  const targetWidth = Math.round(imageBitmap.width * ratio);
  const targetHeight = Math.round(imageBitmap.height * ratio);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return imageFile;
  }

  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", quality);
  });

  if (!blob) {
    return imageFile;
  }

  return new File([blob], `${imageFile.name.replace(/\.[^.]+$/, "")}.jpg`, {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}

export async function uploadImagesToImgBB(
  imageFiles: File[],
  options: UploadBatchOptions = {}
): Promise<string[]> {
  const {
    concurrency = 4,
    maxWidth = 1600,
    maxHeight = 1600,
    quality = 0.8,
  } = options;

  if (imageFiles.length === 0) return [];

  const uploadedUrls: string[] = [];

  for (let i = 0; i < imageFiles.length; i += concurrency) {
    const chunk = imageFiles.slice(i, i + concurrency);
    const uploadedChunk = await Promise.all(
      chunk.map(async (file) => {
        const optimized = await compressImage(file, maxWidth, maxHeight, quality);
        return uploadToImgBB(optimized);
      })
    );

    uploadedChunk.forEach((url) => {
      if (url) uploadedUrls.push(url);
    });
  }

  return uploadedUrls;
}
