const faceapi = require('face-api.js');
const canvas = require('canvas');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// monkey patch the node env for face-api
const { Canvas, Image, ImageData } = canvas;
faceapi.env.monkeyPatch({ Canvas, Image, ImageData });

async function loadModels(modelsPath) {
  try {
    // Load only tiny face detector (lightweight)
    await faceapi.nets.tinyFaceDetector.loadFromDisk(modelsPath);
    console.log('Face detection models loaded successfully');
  } catch (error) {
    console.error('Error loading face detection models:', error);
    throw new Error('Failed to load face detection models');
  }
}

async function cropFace(imagePath, modelsPath) {
  try {
    await loadModels(modelsPath);

    // Load and preprocess the image for better face detection
    const imgBuffer = await sharp(imagePath)
      .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
      .normalize()
      .sharpen()
      .jpeg({ quality: 90 })
      .toBuffer();
    
    const img = await canvas.loadImage(imgBuffer);
    console.log(`Image loaded and preprocessed: ${img.width}x${img.height} pixels`);

    // Detect single face with tiny detector - try multiple configurations
    let detection = await faceapi.detectSingleFace(
      img,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.3 })
    );

    // If no face found with lower threshold, try with even lower threshold
    if (!detection) {
      console.log('Trying with lower threshold (0.1)...');
      detection = await faceapi.detectSingleFace(
        img,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.1 })
      );
    }

    // If still no face found, try with different input size
    if (!detection) {
      console.log('Trying with larger input size (416)...');
      detection = await faceapi.detectSingleFace(
        img,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.1 })
      );
    }

    if (!detection) {
      // Try detecting multiple faces and take the largest one
      console.log('Trying multiple face detection...');
      const detections = await faceapi.detectAllFaces(
        img,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.1 })
      );
      
      if (detections.length > 0) {
        // Take the largest face
        detection = detections.reduce((largest, current) => 
          (current.box.width * current.box.height) > (largest.box.width * largest.box.height) ? current : largest
        );
        console.log(`Found ${detections.length} faces, using the largest one`);
      } else {
        console.log('No face detected in image with any method');
        return null;
      }
    }

    const box = detection.box; // { x, y, width, height }
    console.log('Face detected at:', box);

    // Scale the detection back to original image coordinates
    const originalImage = await sharp(imagePath).metadata();
    const scaleX = originalImage.width / img.width;
    const scaleY = originalImage.height / img.height;
    
    const scaledBox = {
      x: Math.round(box.x * scaleX),
      y: Math.round(box.y * scaleY),
      width: Math.round(box.width * scaleX),
      height: Math.round(box.height * scaleY)
    };

    // Add margin for better crop
    const margin = 0.2; 
    const ex = Math.round(scaledBox.width * margin);
    const ey = Math.round(scaledBox.height * margin);
    const cropX = Math.max(0, scaledBox.x - ex);
    const cropY = Math.max(0, scaledBox.y - ey);
    const cropW = Math.min(scaledBox.width + 2 * ex, originalImage.width - cropX);
    const cropH = Math.min(scaledBox.height + 2 * ey, originalImage.height - cropY);

    // Use sharp to crop from original image
    const faceBuffer = await sharp(imagePath)
      .extract({ left: cropX, top: cropY, width: cropW, height: cropH })
      .resize(200, 200)  // optional, fixed size
      .jpeg({ quality: 90 })
      .toBuffer();

    // Convert to base64
    const base64 = faceBuffer.toString('base64');
    const mime = 'image/jpeg';
    const dataUri = `data:${mime};base64,${base64}`;
    
    console.log('Face cropped successfully');
    return {
      faceCrop: dataUri,
      faceBox: {
        x: scaledBox.x,
        y: scaledBox.y,
        width: scaledBox.width,
        height: scaledBox.height,
        confidence: detection.score
      }
    };
  } catch (error) {
    console.error('Error cropping face:', error);
    return null;
  }
}

module.exports = {
  cropFace,
  loadModels
};
