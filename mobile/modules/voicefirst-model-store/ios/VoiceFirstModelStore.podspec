Pod::Spec.new do |s|
  s.name           = 'VoiceFirstModelStore'
  s.version        = '0.1.0'
  s.summary        = 'Read-only checks for the opt-in local tutor model in VoiceFirst'
  s.description    = 'Streaming SHA-256 and size of a model file inside the app sandbox, and available memory. No network, no writes.'
  s.author         = 'MU'
  s.homepage       = 'https://github.com/Os-WHGo/VoiceFirst'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files   = '**/*.{h,m,mm,swift,hpp,cpp}'
end
