import ExpoModulesCore
import AVFoundation
import MediaPlayer

/**
 * Hands-free guided class with the screen locked (iOS).
 * With the "audio" background mode, iOS keeps an app running only while its
 * audio session is doing I/O. Between MUMU's sentences and the learner's turns
 * there are short silent gaps, so this module plays digital silence through
 * its own output-only AVAudioEngine while the class runs.
 * It never opens the microphone or records: the on-device recognizer remains
 * the only microphone user, only during the learner's turns.
 * The lock screen / headset play-pause controls stop the class.
 */
public class VoiceFirstScreenOffModule: Module {
  private var engine: AVAudioEngine?
  private var player: AVAudioPlayerNode?
  private var silence: AVAudioPCMBuffer?
  private var observers: [NSObjectProtocol] = []
  private var commandTargets: [(MPRemoteCommand, Any)] = []
  private var running = false

  public func definition() -> ModuleDefinition {
    Name("VoiceFirstScreenOff")
    Events("onStopRequested", "onStartFailed")

    Function("isSupported") { true }
    Function("isRunning") { self.running }

    AsyncFunction("startAsync") { (title: String, body: String, stopLabel: String, channelName: String) -> Bool in
      return self.start(title: title, body: body)
    }.runOnQueue(.main)

    AsyncFunction("stopAsync") { () -> Bool in
      self.stop()
      return true
    }.runOnQueue(.main)

    OnDestroy {
      DispatchQueue.main.async { self.stop() }
    }
  }

  private func start(title: String, body: String) -> Bool {
    if running { return true }
    let session = AVAudioSession.sharedInstance()
    do {
#if compiler(>=6.2)
      try session.setCategory(.playAndRecord, mode: .spokenAudio, options: [.defaultToSpeaker, .allowBluetoothHFP, .allowBluetoothA2DP])
#else
      try session.setCategory(.playAndRecord, mode: .spokenAudio, options: [.defaultToSpeaker, .allowBluetooth, .allowBluetoothA2DP])
#endif
      try session.setActive(true)
    } catch {
      return false
    }
    guard startEngine() else { return false }
    running = true
    observeSession()
    setUpLockScreen(title: title, body: body)
    return true
  }

  private func startEngine() -> Bool {
    let engine = AVAudioEngine()
    let player = AVAudioPlayerNode()
    guard let format = AVAudioFormat(standardFormatWithSampleRate: 44_100, channels: 1),
          let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 44_100) else { return false }
    buffer.frameLength = buffer.frameCapacity
    if let channel = buffer.floatChannelData?[0] {
      channel.initialize(repeating: 0, count: Int(buffer.frameLength))
    }
    engine.attach(player)
    engine.connect(player, to: engine.mainMixerNode, format: format)
    do {
      try engine.start()
    } catch {
      return false
    }
    player.scheduleBuffer(buffer, at: nil, options: .loops, completionHandler: nil)
    player.play()
    self.engine = engine
    self.player = player
    self.silence = buffer
    return true
  }

  private func restartEngine() {
    guard running else { return }
    player?.stop()
    engine?.stop()
    engine = nil
    player = nil
    silence = nil
    try? AVAudioSession.sharedInstance().setActive(true)
    if !startEngine() {
      sendEvent("onStartFailed", ["reason": "engine"])
      stop()
    }
  }

  private func observeSession() {
    let center = NotificationCenter.default
    // The recognizer and the voice player change the session category; the
    // output engine stops on such changes and is restarted here.
    observers.append(center.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: .main) { [weak self] note in
      guard let self, let engine = note.object as? AVAudioEngine, engine === self.engine else { return }
      self.restartEngine()
    })
    observers.append(center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
      guard let self,
            let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
            let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
      // A phone call ends the hands-free class instead of resuming behind the learner's back.
      if type == .began {
        self.requestStop()
      }
    })
    observers.append(center.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) { [weak self] _ in
      self?.restartEngine()
    })
  }

  private func setUpLockScreen(title: String, body: String) {
    let commands = MPRemoteCommandCenter.shared()
    for command in [commands.pauseCommand, commands.stopCommand, commands.togglePlayPauseCommand] {
      command.isEnabled = true
      let target = command.addTarget { [weak self] _ in
        self?.requestStop()
        return .success
      }
      commandTargets.append((command, target))
    }
    MPNowPlayingInfoCenter.default().nowPlayingInfo = [
      MPMediaItemPropertyTitle: title,
      MPMediaItemPropertyArtist: body,
      MPNowPlayingInfoPropertyPlaybackRate: 1.0,
    ]
  }

  private func requestStop() {
    DispatchQueue.main.async {
      guard self.running else { return }
      self.sendEvent("onStopRequested", [:])
      self.stop()
    }
  }

  private func stop() {
    running = false
    player?.stop()
    engine?.stop()
    engine = nil
    player = nil
    silence = nil
    observers.forEach { NotificationCenter.default.removeObserver($0) }
    observers = []
    for (command, target) in commandTargets {
      command.removeTarget(target)
    }
    commandTargets = []
    MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
    // The session is left active: the recognizer or the voice player may own it.
  }
}
