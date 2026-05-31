const OpenAI = require('openai');
const axios = require('axios');
const FormData = require('form-data');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Convert speech to text using OpenAI Whisper API
 */
async function speechToText(audioBuffer) {
  try {
    const transcription = await openai.audio.transcriptions.create({
      file: audioBuffer,
      model: 'whisper-1',
      language: 'en'
    });

    return transcription.text;
  } catch (error) {
    console.error('Speech-to-text error:', error);
    throw new Error('Failed to transcribe audio');
  }
}

/**
 * Convert text to speech using OpenAI TTS (ultra-realistic human voices)
 */
async function textToSpeech(text, voiceId = null) {
  try {
    // voiceId can be 'alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'
    const voiceToUse = voiceId || 'nova'; // Nova is a very natural sounding female voice

    const mp3 = await openai.audio.speech.create({
      model: "tts-1",
      voice: voiceToUse,
      input: text,
    });
    
    const buffer = Buffer.from(await mp3.arrayBuffer());
    return buffer;
  } catch (error) {
    console.error('Text-to-speech error:', error);
    throw new Error('Failed to generate speech via OpenAI');
  }
}

/**
 * Get available voices from ElevenLabs
 */
async function getAvailableVoices() {
  try {
    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY
      }
    });

    return response.data.voices;
  } catch (error) {
    console.error('Get voices error:', error);
    throw new Error('Failed to fetch voices');
  }
}

module.exports = {
  speechToText,
  textToSpeech,
  getAvailableVoices
};
