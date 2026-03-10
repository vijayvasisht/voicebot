import * as sdk from '@azure/cognitiveservices-speech-sdk';
import type { SpeechToTextResult, TextToSpeechRequest } from '@teams-it-bot/shared';
import { SPEECH_DEFAULT_VOICE, SPEECH_DEFAULT_LANGUAGE } from '@teams-it-bot/shared';

export interface SpeechConfig {
  subscriptionKey: string;
  region: string;
}

export class SpeechService {
  private speechConfig: sdk.SpeechConfig;

  constructor(config: SpeechConfig) {
    this.speechConfig = sdk.SpeechConfig.fromSubscription(config.subscriptionKey, config.region);
    this.speechConfig.speechRecognitionLanguage = SPEECH_DEFAULT_LANGUAGE;
    this.speechConfig.speechSynthesisVoiceName = SPEECH_DEFAULT_VOICE;
  }

  /**
   * Transcribes a PCM/WAV audio buffer to text using Azure Cognitive Services.
   */
  async speechToText(audioBuffer: Buffer, language = SPEECH_DEFAULT_LANGUAGE): Promise<SpeechToTextResult> {
    this.speechConfig.speechRecognitionLanguage = language;

    return new Promise((resolve, reject) => {
      const pushStream = sdk.AudioInputStream.createPushStream();
      pushStream.write(audioBuffer);
      pushStream.close();

      const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);
      const recognizer = new sdk.SpeechRecognizer(this.speechConfig, audioConfig);

      const startTime = Date.now();

      recognizer.recognizeOnceAsync(
        (result) => {
          recognizer.close();
          const duration = Date.now() - startTime;

          if (result.reason === sdk.ResultReason.RecognizedSpeech) {
            resolve({
              text: result.text,
              confidence: (result as sdk.SpeechRecognitionResult & { confidence?: number }).confidence ?? 0.9,
              duration,
              language,
            });
          } else if (result.reason === sdk.ResultReason.NoMatch) {
            resolve({ text: '', confidence: 0, duration, language });
          } else {
            reject(new Error(`Speech recognition failed: ${sdk.ResultReason[result.reason]}`));
          }
        },
        (err) => {
          recognizer.close();
          reject(new Error(`Speech recognizer error: ${err}`));
        },
      );
    });
  }

  /**
   * Synthesizes text to audio bytes (PCM/WAV) using Azure Cognitive Services.
   */
  async textToSpeech(request: TextToSpeechRequest): Promise<Buffer> {
    if (request.voice) {
      this.speechConfig.speechSynthesisVoiceName = request.voice;
    }

    return new Promise((resolve, reject) => {
      const synthesizer = new sdk.SpeechSynthesizer(this.speechConfig);

      synthesizer.speakTextAsync(
        request.text,
        (result) => {
          synthesizer.close();
          if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
            resolve(Buffer.from(result.audioData));
          } else {
            reject(new Error(`Speech synthesis failed: ${sdk.ResultReason[result.reason]}`));
          }
        },
        (err) => {
          synthesizer.close();
          reject(new Error(`Speech synthesizer error: ${err}`));
        },
      );
    });
  }
}
