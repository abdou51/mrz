# Face Detection Models Setup

To enable face cropping functionality, you need to download the face detection models.

## Download Models

1. Create a `models` directory in your project root:
```bash
mkdir models
```

2. Download the tiny face detector model from the face-api.js repository:
```bash
cd models
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-weights_manifest.json
curl -O https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/tiny_face_detector_model-shard1
```

Alternatively, you can download them manually from:
- https://github.com/justadudewhohacks/face-api.js/tree/master/weights

## Model Files Required

The following files should be in your `models` directory:
- `tiny_face_detector_model-weights_manifest.json`
- `tiny_face_detector_model-shard1`

## Directory Structure

Your project should look like this:
```
mrz-ocr-parser/
├── models/
│   ├── tiny_face_detector_model-weights_manifest.json
│   └── tiny_face_detector_model-shard1
├── utils/
│   └── faceCrop.js
├── controllers/
│   └── mrzController.js
└── ...
```

## Testing

Once the models are downloaded, the face cropping will work automatically when you upload passport images. The API response will include a `faceCrop` field containing the base64-encoded cropped face image.
