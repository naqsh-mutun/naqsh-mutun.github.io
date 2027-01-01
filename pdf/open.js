// Opens a PDF on the teacher's device only; its pages go to the students as pictures, so any device can show them.
// Kept out of the app's own script: import() is newer than what the old iPads read. pdf.js 5.4.624, Apache 2.0
window.openPdf = async function (data) {
  const lib = await import('/pdf/pdf.js');
  lib.GlobalWorkerOptions.workerSrc = '/pdf/worker.js';
  return lib.getDocument({ data, wasmUrl: '/pdf/wasm/', isEvalSupported: false }).promise;
};
