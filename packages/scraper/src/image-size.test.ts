import { describe, expect, it } from "vitest";
import { readImageSize } from "./image-size";

const bytes = (length: number, write: (view: DataView, array: Uint8Array) => void) => {
  const array = new Uint8Array(length);
  write(new DataView(array.buffer), array);
  return array;
};

describe("readImageSize", () => {
  it("reads a PNG header", () => {
    const png = bytes(24, (view, array) => {
      array.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      view.setUint32(16, 1200);
      view.setUint32(20, 900);
    });
    expect(readImageSize(png)).toEqual({ width: 1200, height: 900 });
  });

  it("reads a GIF header", () => {
    const gif = bytes(10, (view, array) => {
      array.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
      view.setUint16(6, 640, true);
      view.setUint16(8, 480, true);
    });
    expect(readImageSize(gif)).toEqual({ width: 640, height: 480 });
  });

  it("walks JPEG markers to the frame header", () => {
    const jpeg = bytes(40, (view, array) => {
      array.set([0xff, 0xd8, 0xff, 0xe0]);
      view.setUint16(4, 16); // APP0 segment, 16 bytes
      array.set([0xff, 0xc0], 20); // SOF0
      view.setUint16(22, 17);
      array[24] = 8;
      view.setUint16(25, 1500); // height
      view.setUint16(27, 2000); // width
    });
    expect(readImageSize(jpeg)).toEqual({ width: 2000, height: 1500 });
  });

  it("reads lossy, lossless and extended WebP", () => {
    const riff = (array: Uint8Array, chunk: string) => {
      array.set([..."RIFF"].map((c) => c.charCodeAt(0)));
      array.set([..."WEBP"].map((c) => c.charCodeAt(0)), 8);
      array.set([...chunk].map((c) => c.charCodeAt(0)), 12);
    };
    const lossy = bytes(30, (view, array) => {
      riff(array, "VP8 ");
      view.setUint16(26, 1024, true);
      view.setUint16(28, 768, true);
    });
    const lossless = bytes(25, (view, array) => {
      riff(array, "VP8L");
      view.setUint32(21, (800 - 1) | ((600 - 1) << 14), true);
    });
    const extended = bytes(30, (_view, array) => {
      riff(array, "VP8X");
      array.set([0xff, 0x04, 0x00], 24); // 1280 - 1
      array.set([0x1f, 0x03, 0x00], 27); // 800 - 1
    });

    expect(readImageSize(lossy)).toEqual({ width: 1024, height: 768 });
    expect(readImageSize(lossless)).toEqual({ width: 800, height: 600 });
    expect(readImageSize(extended)).toEqual({ width: 1280, height: 800 });
  });

  it("returns null for other or truncated files", () => {
    expect(readImageSize(new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).toBeNull();
    expect(readImageSize(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
  });
});
