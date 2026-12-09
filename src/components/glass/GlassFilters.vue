<template>
  <svg class="lg-filters" aria-hidden="true" focusable="false">
    <defs>
      <filter id="lg-refract" x="-8%" y="-8%" width="116%" height="116%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="8" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="1.1" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="14" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="lg-refract-dock" x="-12%" y="-12%" width="124%" height="124%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="2" seed="17" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="1.6" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="36" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
</template>

<style>
.lg-filters {
  position: absolute;
  width: 0;
  height: 0;
  pointer-events: none;
}
</style>
