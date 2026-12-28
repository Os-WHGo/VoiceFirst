import CryptoKit
import ExpoModulesCore
import Foundation
import os

/// Read-only helpers for the opt-in local tutor model: streaming SHA-256 of a file inside the
/// app sandbox, its size, and the memory iOS reports as available to this process.
/// No network, no writes, no access outside the app sandbox.
public class VoiceFirstModelStoreModule: Module {
  private func privateURL(_ uri: String) throws -> URL {
    guard uri.hasPrefix("file:///"), !uri.contains(".."), let url = URL(string: uri), url.isFileURL else {
      throw Exception(name: "InvalidUri", description: "Invalid file URI")
    }
    let path = url.standardizedFileURL.resolvingSymlinksInPath().path
    let roots = [NSHomeDirectory(), NSTemporaryDirectory()].map { URL(fileURLWithPath: $0).resolvingSymlinksInPath().path }
    guard roots.contains(where: { path.hasPrefix($0 + "/") }) else {
      throw Exception(name: "OutsideSandbox", description: "Outside app storage")
    }
    return URL(fileURLWithPath: path)
  }

  public func definition() -> ModuleDefinition {
    Name("VoiceFirstModelStore")

    AsyncFunction("fileSizeAsync") { (uri: String) -> Double in
      let url = try self.privateURL(uri)
      guard let attributes = try? FileManager.default.attributesOfItem(atPath: url.path),
            let size = attributes[.size] as? NSNumber else { return -1 }
      return size.doubleValue
    }

    AsyncFunction("sha256FileAsync") { (uri: String) -> String in
      let url = try self.privateURL(uri)
      let handle = try FileHandle(forReadingFrom: url)
      defer { try? handle.close() }
      var hasher = SHA256()
      while true {
        let chunk = try autoreleasepool { try handle.read(upToCount: 1 << 20) }
        guard let data = chunk, !data.isEmpty else { break }
        hasher.update(data: data)
      }
      return hasher.finalize().map { String(format: "%02x", $0) }.joined()
    }

    AsyncFunction("availableMemoryMbAsync") { () -> Double in
      if #available(iOS 13.0, *) {
        return Double(os_proc_available_memory()) / (1024 * 1024)
      }
      return -1
    }
  }
}
