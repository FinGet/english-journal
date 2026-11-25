// Person matte for a whole video (SERIES.md 4.0 big 花字 behind the host), using Apple Vision person
// segmentation frame by frame. Writes a greyscale H.264 video: white = person, black = background.
// usage: swift scripts/matte.swift <in.mp4> <out-matte.mp4> [accurate|balanced]   (absolute paths)
import AVFoundation
import CoreImage
import Foundation
import Vision

let args = CommandLine.arguments
guard args.count >= 3 else {
  print("usage: swift scripts/matte.swift <in.mp4> <out-matte.mp4> [accurate|balanced]")
  exit(1)
}
let inURL = URL(fileURLWithPath: args[1])
let outURL = URL(fileURLWithPath: args[2])
let quality: VNGeneratePersonSegmentationRequest.QualityLevel = (args.count > 3 && args[3] == "balanced") ? .balanced : .accurate
try? FileManager.default.removeItem(at: outURL)

let asset = AVURLAsset(url: inURL)
let track = asset.tracks(withMediaType: .video)[0]
let w = Int(track.naturalSize.width)
let h = Int(track.naturalSize.height)
let fps = track.nominalFrameRate
let total = Int((asset.duration.seconds * Double(fps)).rounded())

let reader = try AVAssetReader(asset: asset)
let readerOut = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
reader.add(readerOut)
reader.startReading()

let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
let input = AVAssetWriterInput(
  mediaType: .video,
  outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: w,
    AVVideoHeightKey: h,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 10_000_000],
  ])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(
  assetWriterInput: input,
  sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: w,
    kCVPixelBufferHeightKey as String: h,
  ])
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let request = VNGeneratePersonSegmentationRequest()
request.qualityLevel = quality
request.outputPixelFormat = kCVPixelFormatType_OneComponent8
let ctx = CIContext()
var n = 0
let started = Date()

while let sample = readerOut.copyNextSampleBuffer() {
  guard let pb = CMSampleBufferGetImageBuffer(sample) else { continue }
  let pts = CMSampleBufferGetPresentationTimeStamp(sample)
  try VNImageRequestHandler(cvPixelBuffer: pb).perform([request])
  guard let maskBuf = request.results?.first?.pixelBuffer else { continue }
  var mask = CIImage(cvPixelBuffer: maskBuf)
  mask = mask.transformed(by: CGAffineTransform(scaleX: CGFloat(w) / mask.extent.width, y: CGFloat(h) / mask.extent.height))
  // single-channel → grey in all three channels
  mask = mask.applyingFilter("CIColorMatrix", parameters: [
    "inputRVector": CIVector(x: 1, y: 0, z: 0, w: 0),
    "inputGVector": CIVector(x: 1, y: 0, z: 0, w: 0),
    "inputBVector": CIVector(x: 1, y: 0, z: 0, w: 0),
    "inputAVector": CIVector(x: 0, y: 0, z: 0, w: 1),
  ])
  var outPB: CVPixelBuffer?
  CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &outPB)
  ctx.render(mask, to: outPB!)
  while !input.isReadyForMoreMediaData { usleep(2000) }
  adaptor.append(outPB!, withPresentationTime: pts)
  n += 1
  if n % 150 == 0 {
    let rate = Double(n) / Date().timeIntervalSince(started)
    print(String(format: "matte %d/%d (%.1f fps)", n, total, rate))
  }
}

input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
print(String(format: "matte done: %d frames in %.0fs → %@", n, Date().timeIntervalSince(started), outURL.path))
