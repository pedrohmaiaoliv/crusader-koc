// Inverse orthographic projection. The visible pixels keep the same geography
// as the SVG-equivalent D3 projection used by markers and borders.
function prepareEarthPixels(size, latitude, textureWidth, textureHeight) {
  const area = size * size;
  const offsets = new Uint32Array(area);
  const rows = new Uint32Array(area);
  const columns = new Uint16Array(area);
  const lighting = new Uint8Array(area);
  const atmosphere = new Uint8Array(area);
  const coverage = new Uint8Array(area);
  const radians = -latitude * Math.PI / 180;
  const north = Math.sin(radians);
  const vertical = Math.cos(radians);
  let count = 0;

  for (let py = 0; py < size; py++) {
    const y = 1 - (2 * py + 1) / size;
    for (let px = 0; px < size; px++) {
      const x = (2 * px + 1) / size - 1;
      const distance = Math.hypot(x, y);
      if (distance >= 1) continue;

      const z = Math.sqrt(Math.max(0, 1 - x*x - y*y));
      const globalZ = y * vertical + z * north;
      const meridian = z * vertical - y * north;
      const lon = Math.atan2(x, meridian);
      const lat = Math.asin(Math.max(-1, Math.min(1, globalZ)));
      const textureRow = Math.min(textureHeight - 1, Math.floor((.5 - lat / Math.PI) * textureHeight));

      offsets[count] = (py * size + px) * 4;
      rows[count] = textureRow * textureWidth * 4;
      columns[count] = Math.floor((.5 + lon / (2 * Math.PI)) * textureWidth) % textureWidth;

      const lit = Math.max(0, -.53 * x + .39 * y + .75 * z);
      lighting[count] = Math.round(255 * (.37 + .61 * lit));
      atmosphere[count] = Math.round(96 * (1 - z) ** 3 * (.67 + .33 * lit));
      coverage[count] = Math.min(255, Math.round(255 * (1 - distance) * size * .72));
      count++;
    }
  }
  return {count, offsets, rows, columns, lighting, atmosphere, coverage};
}

function loadEarthTexture(onReady) {
  const image = new Image();
  let texture;
  let buffer;
  let frame;
  let lookup;
  let previousSize = 0;
  let previousLatitude;

  image.addEventListener("load", () => {
    const reader = document.createElement("canvas");
    reader.width = image.naturalWidth;
    reader.height = image.naturalHeight;
    const source = reader.getContext("2d", {willReadFrequently:true});
    if (!source) return;
    source.drawImage(image, 0, 0);
    texture = source.getImageData(0, 0, reader.width, reader.height);
    buffer = document.createElement("canvas");
    onReady();
  }, {once:true});
  image.src = "./blue-marble.png";

  return function drawSurface(context, center, radius, rotation) {
    if (!texture) return false;
    const size = Math.max(144, Math.min(560, Math.ceil(radius / 8) * 16));
    if (size !== previousSize || rotation[1] !== previousLatitude) {
      previousSize = size;
      previousLatitude = rotation[1];
      buffer.width = buffer.height = size;
      lookup = prepareEarthPixels(size, rotation[1], texture.width, texture.height);
      frame = buffer.getContext("2d").createImageData(size, size);
    }

    const {count, offsets, rows, columns, lighting, atmosphere, coverage} = lookup;
    const pixels = frame.data;
    const source = texture.data;
    const shift = ((Math.round(-rotation[0] * texture.width / 360) % texture.width) + texture.width) % texture.width;

    for (let i = 0; i < count; i++) {
      let column = columns[i] + shift;
      if (column >= texture.width) column -= texture.width;
      const from = rows[i] + column * 4;
      const to = offsets[i];
      const r = source[from], g = source[from + 1], b = source[from + 2];
      const lum = .21 * r + .68 * g + .11 * b;
      const lit = lighting[i] / 255;
      const rim = atmosphere[i];

      pixels[to] = (r * .64 + lum * .13) * lit + 2 + rim * .16;
      pixels[to + 1] = (g * .86 + lum * .19) * lit + 11 + rim * .67;
      pixels[to + 2] = (b * .91 + lum * .24) * lit + 20 + rim;
      pixels[to + 3] = coverage[i];
    }

    buffer.getContext("2d").putImageData(frame, 0, 0);
    const [x,y] = center;
    context.drawImage(buffer, x - radius, y - radius, radius * 2, radius * 2);
    return true;
  };
}
