import { pipeline, env } from '@xenova/transformers';

// Skip local check to download from HuggingFace
env.allowLocalModels = false;

class ClassificationPipeline {
  static task = 'zero-shot-classification';
  static model = 'Xenova/mobilebert-uncased-mnli';
  static instance = null;

  static async getInstance(progress_callback = null) {
    if (this.instance === null) {
      this.instance = pipeline(this.task, this.model, { progress_callback });
    }
    return this.instance;
  }
}

self.onmessage = async (event) => {
  const { text, labels } = event.data;

  try {
    const classifier = await ClassificationPipeline.getInstance((data) => {
      self.postMessage({ status: 'progress', data });
    });

    const output = await classifier(text, labels);
    
    self.postMessage({
      status: 'complete',
      output: {
        label: output.labels[0],
        confidence: output.scores[0]
      }
    });
  } catch (error) {
    self.postMessage({ status: 'error', error: error.message });
  }
};
