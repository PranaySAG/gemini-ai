"use client";
import React, { useState, useRef } from "react";
import {
  FaCloudUploadAlt,
  FaCamera,
  FaPaperPlane,
  FaVideo,
  FaVideoSlash,
  FaTrash,
} from "react-icons/fa";
import Webcam from "react-webcam";
import { GoogleGenerativeAI } from "@google/generative-ai";
import ReactMarkdown from "react-markdown";

const CameraComponent = ({
  setImage,
  setImagePreview,
  onImagePresent,
  darkMode,
}) => {
  const webcamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(true);

  const capture = () => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        setImage(imageSrc);
        setImagePreview(imageSrc);
        onImagePresent(true);
      }
    }
  };

  return (
    <div
      className={`flex flex-col items-center justify-center text-center border-2 border-dashed rounded-xl p-4 min-h-[230px] flex-1 shadow-sm transition ${
        darkMode
          ? "bg-[#1e1e1e] border-gray-700 text-gray-100"
          : "bg-white border-gray-300 text-gray-800"
      }`}
    >
      <h3 className="font-semibold mb-2">Camera</h3>
      <div className="relative w-[200px] rounded-lg overflow-hidden">
        {cameraActive ? (
          <Webcam
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            className="w-full h-full object-cover"
            videoConstraints={{ facingMode: "environment" }}
          />
        ) : (
          <div
            className={`w-full h-full flex items-center justify-center text-sm rounded-lg ${
              darkMode
                ? "bg-gray-800 text-gray-300"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            Camera Off
          </div>
        )}
      </div>
      <div className="flex gap-2 justify-center mt-2">
        <button
          onClick={capture}
          className="p-2 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition"
        >
          <FaCamera />
        </button>
        <button
          onClick={() => setCameraActive(!cameraActive)}
          className="p-2 rounded-full bg-gray-600 text-white hover:bg-gray-700 transition"
        >
          {cameraActive ? <FaVideoSlash /> : <FaVideo />}
        </button>
      </div>
    </div>
  );
};

const GeminiImageText = () => {
  const [output, setOutput] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [cameraImage, setCameraImage] = useState(null);
  const [showOutput, setShowOutput] = useState(false);
  const fileInputRef = useRef(null);
  const [isImagePresent, setIsImagePresent] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

  const hiddenFarmingPrompt = `
You are an expert agricultural advisor. Analyze the uploaded crop image and identify if the plant is healthy or suffering from any disease or pest.

If diseased, provide a complete recovery roadmap with the following details:

1. **Diagnosis:** Name of the disease or pest (if identifiable from the image).
2. **Cause:** Explain what typically causes it (e.g., fungus, bacteria, nutrient deficiency, poor watering, etc.).
3. **Treatment Plan:** 
   - Step-by-step cure process (mention daily or weekly actions).
   - Include both organic and chemical options if available.
   - Specify the correct dosage and application method for fertilizers or pesticides.
4. **Fertilizer Recommendation:**
   - Suggest which fertilizers or soil nutrients will help recovery.
   - Include NPK ratio or natural alternatives if possible.
5. **Timeline & Roadmap:**
   - Estimate how long it will take for the crop to recover fully.
   - Give a time-wise roadmap (e.g., “Day 1–3: Apply fungicide”, “Week 2: Add nitrogen fertilizer”).
6. **Preventive Tips:** 
   - Suggest how to prevent this issue in the future.
   - Include soil care, watering habits, and crop rotation ideas.

Make sure the final answer is clear, easy for a farmer to follow, and actionable step-by-step.
`;

  const [userPrompt, setUserPrompt] = useState("");

  const handleImageChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result);
        setCameraImage(null);
        setIsImagePresent(true);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
      setIsImagePresent(false);
      setCameraImage(null);
    }
  };

  const handleImagePresent = (isPresent) => {
    setIsImagePresent(isPresent);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setOutput("Generating...");
    setShowOutput(true);

    if (!imagePreview && !cameraImage) {
      setOutput("Please select or capture an image.");
      return;
    }

    try {
      const imageDataUrl = cameraImage || imagePreview;
      const genAI = new GoogleGenerativeAI(API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const finalPrompt = userPrompt.trim() || hiddenFarmingPrompt;
      const contents = [
        {
          role: "user",
          parts: [
            { text: finalPrompt },
            {
              inlineData: {
                mimeType: imageDataUrl.startsWith("data:image/jpeg")
                  ? "image/jpeg"
                  : "image/png",
                data: imageDataUrl.split(",")[1],
              },
            },
          ],
        },
      ];
      const result = await model.generateContentStream({ contents });
      let buffer = [];
      for await (let response of result.stream) {
        buffer.push(response.text());
        setOutput(buffer.join(""));
      }
    } catch (error) {
      setOutput(`Error: ${error.message}`);
    }
  };

  return (
    <div
      className={`relative max-w-3xl mx-auto mt-10 p-6 rounded-xl shadow-lg transition-all ${
        darkMode ? "bg-[#111] text-gray-100" : "bg-gray-100 text-gray-800"
      }`}
    >
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Crop Image Analysis 🌾</h1>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`px-3 py-1 rounded-md transition ${
            darkMode
              ? "bg-gray-800 text-gray-200 hover:bg-gray-700"
              : "bg-gray-300 text-gray-900 hover:bg-gray-400"
          }`}
        >
          {darkMode ? "☀️ Light" : "🌙 Dark"}
        </button>
      </div>

      {showOutput ? (
        <div
          className={`relative mt-4 p-4 rounded-xl shadow-md border ${
            darkMode
              ? "bg-[#1e1e1e] border-gray-700"
              : "bg-white border-gray-200"
          }`}
        >
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-lg font-bold">AI Farming Analysis</h2>
            <button
              onClick={() => setShowOutput(false)}
              className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg"
            >
              Close
            </button>
          </div>
          <div
            className={`mt-3 max-h-[400px] overflow-y-auto rounded-md p-3 ${
              darkMode
                ? "bg-gray-900 text-gray-100"
                : "bg-gray-50 text-gray-800"
            }`}
          >
            <ReactMarkdown>{output}</ReactMarkdown>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div
              className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-4 min-h-[230px] flex-1 cursor-pointer shadow-sm transition ${
                darkMode
                  ? "bg-[#1e1e1e] border-gray-700 text-gray-100"
                  : "bg-white border-gray-300 text-gray-800"
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <h3 className="font-semibold mb-2">Upload Crop Image</h3>
              {imagePreview ? (
                <div className="relative inline-block">
                  <img
                    src={imagePreview}
                    alt="Uploaded"
                    className="w-[200px] rounded-lg object-cover"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setImagePreview(null);
                      setCameraImage(null);
                      setIsImagePresent(false);
                    }}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-7 h-7 flex items-center justify-center hover:bg-red-600 transition"
                  >
                    <FaTrash size={14} />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-gray-600">
                  <FaCloudUploadAlt className="text-3xl" />
                  <span>Click to Select an Image</span>
                </div>
              )}
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </div>

            <CameraComponent
              setImage={setCameraImage}
              setImagePreview={setImagePreview}
              onImagePresent={handleImagePresent}
              darkMode={darkMode}
            />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-6">
            <input
              type="text"
              name="prompt"
              placeholder="Ask something else about the crop (optional)..."
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              className={`w-full rounded-lg px-3 py-2 border focus:outline-none ${
                darkMode
                  ? "bg-gray-800 border-gray-600 text-gray-100"
                  : "bg-white border-gray-300"
              }`}
            />
            <button
              type="submit"
              disabled={!isImagePresent}
              className={`flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold transition ${
                isImagePresent
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-blue-300 text-white cursor-not-allowed"
              }`}
            >
              <FaPaperPlane /> Generate Analysis
            </button>
          </form>
        </>
      )}
    </div>
  );
};

export default GeminiImageText;
