import { SpeechRecognition } from "@capacitor-community/speech-recognition";
import { Capacitor } from "@capacitor/core";
import { Llama } from "@cantoo/capacitor-llama";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { FileTransfer } from "@capacitor/file-transfer";

window.PULSESpeechRecognition = SpeechRecognition;
window.PULSENativeAI = {
  Capacitor,
  Llama,
  Filesystem,
  Directory,
  FileTransfer,
};
