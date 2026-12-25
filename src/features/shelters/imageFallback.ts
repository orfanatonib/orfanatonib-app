import type { SyntheticEvent } from "react";

export const LOCAL_SHELTER_IMAGE = "/pwa-512.png";

export function showShelterImageFallback(
  event: SyntheticEvent<HTMLImageElement>,
) {
  const image = event.currentTarget;
  if (image.getAttribute("src") !== LOCAL_SHELTER_IMAGE) {
    image.src = LOCAL_SHELTER_IMAGE;
    image.style.objectFit = "contain";
  }
}
