Pod::Spec.new do |s|
  s.name           = 'VoiceFirstScreenOff'
  s.version        = '0.1.0'
  s.summary        = 'Hands-free guided class with the screen off for VoiceFirst'
  s.description    = 'Keeps the audio session of a learner-started guided class alive with the screen locked and exposes a lock-screen stop control. Records nothing.'
  s.author         = 'MU'
  s.homepage       = 'https://github.com/Os-WHGo/VoiceFirst'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files   = '**/*.{h,m,mm,swift,hpp,cpp}'
end
