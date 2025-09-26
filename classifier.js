let classifierPromise;

async function getClassifier() {
  if (!classifierPromise) {
    const { pipeline } = await import("@xenova/transformers");
    classifierPromise = pipeline("zero-shot-classification", "Xenova/bart-large-mnli");
  }
  return classifierPromise;
}

module.exports = { getClassifier };