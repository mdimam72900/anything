import { useState, useRef } from "react";
import {
  Upload,
  FileText,
  Loader2,
  Copy,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

export default function OCRExtractor() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [textInput, setTextInput] = useState("");
  const [inputType, setInputType] = useState("image"); // "image" or "text"
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  const formatExtractedOutput = (data) => {
    return `আবেদনকারীর নাম: ${data.applicantName || ""}
NID: ${data.nid || ""}
Serial number: ${data.serialNumber || ""}
বর্তমান তথ্য
Name (Bengali): ${data.currentNameBengali || ""}
চাহিত তথ্য
Name (Bengali): ${data.desiredNameBengali || ""}
বর্তমান তথ্য
Name (English): ${data.currentNameEnglish || ""}
চাহিত তথ্য
Name (English): ${data.desiredNameEnglish || ""}
বর্তমান তথ্য
Date of Birth: ${data.currentDOB || ""}
চাহিত তথ্য
Date of Birth: ${data.desiredDOB || ""}
বর্তমান তথ্য
Birth Registration: ${data.currentBirthReg || ""}
চাহিত তথ্য
Birth Registration: ${data.desiredBirthReg || ""}
বর্তমান তথ্য
Father's Name: ${data.currentFatherName || ""}
চাহিত তথ্য
Father's Name: ${data.desiredFatherName || ""}
বর্তমান তথ্য
Father's NID: ${data.currentFatherNID || ""}
চাহিত তথ্য
Father's NID: ${data.desiredFatherNID || ""}
বর্তমান তথ্য
Mother's Name: ${data.currentMotherName || ""}
চাহিত তথ্য
Mother's Name: ${data.desiredMotherName || ""}
বর্তমান তথ্য
Mother's NID: ${data.currentMotherNID || ""}
চাহিত তথ্য
Mother's NID: ${data.desiredMotherNID || ""}
বর্তমান তথ্য
Marital Status: ${data.currentMaritalStatus || ""}
চাহিত তথ্য
Marital Status: ${data.desiredMaritalStatus || ""}
বর্তমান তথ্য
Spouse's Name: ${data.currentSpouseName || ""}
চাহিত তথ্য
Spouse's Name: ${data.desiredSpouseName || ""}
বর্তমান তথ্য
Spouse's NID: ${data.currentSpouseNID || ""}
চাহিত তথ্য
Spouse's NID: ${data.desiredSpouseNID || ""}
বর্তমান তথ্য
Educational Qualifications: ${data.currentEducation || ""}
চাহিত তথ্য
Educational Qualifications: ${data.desiredEducation || ""}
বর্তমান তথ্য
Mobile Number: ${data.currentMobile || ""}
চাহিত তথ্য
Mobile Number: ${data.desiredMobile || ""}`;
  };

  const processImage = async (file) => {
    try {
      setIsProcessing(true);
      setError(null);

      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const base64 = await base64Promise;

      const prompt = `You are a structured OCR and text data extractor. Extract all relevant information from this image and return them in JSON format. If a field is not found, leave it as empty string.

Extract data for these fields only and return as JSON:
- applicantName (আবেদনকারীর নাম)
- nid (NID)  
- serialNumber (Serial number)
- currentNameBengali (বর্তমান তথ্য Name Bengali)
- desiredNameBengali (চাহিত তথ্য Name Bengali)
- currentNameEnglish (বর্তমান তথ্য Name English)
- desiredNameEnglish (চাহিত তথ্য Name English)
- currentDOB (বর্তমান তথ্য Date of Birth)
- desiredDOB (চাহিত তথ্য Date of Birth)
- currentBirthReg (বর্তমান তথ্য Birth Registration)
- desiredBirthReg (চাহিত তথ্য Birth Registration)
- currentFatherName (বর্তমান তথ্য Father's Name)
- desiredFatherName (চাহিত তথ্য Father's Name)
- currentFatherNID (বর্তমান তথ্য Father's NID)
- desiredFatherNID (চাহিত তথ্য Father's NID)
- currentMotherName (বর্তমান তথ্য Mother's Name)
- desiredMotherName (চাহিত তথ্য Mother's Name)
- currentMotherNID (বর্তমান তথ্য Mother's NID)
- desiredMotherNID (চাহিত তথ্য Mother's NID)
- currentMaritalStatus (বর্তমান তথ্য Marital Status)
- desiredMaritalStatus (চাহিত তথ্য Marital Status)
- currentSpouseName (বর্তমান তথ্য Spouse's Name)
- desiredSpouseName (চাহিত তথ্য Spouse's Name)
- currentSpouseNID (বর্তমান তথ্য Spouse's NID)
- desiredSpouseNID (চাহিত তথ্য Spouse's NID)
- currentEducation (বর্তমান তথ্য Educational Qualifications)
- desiredEducation (চাহিত তথ্য Educational Qualifications)
- currentMobile (বর্তমান তথ্য Mobile Number)
- desiredMobile (চাহিত তথ্য Mobile Number)

Return only valid JSON. Do not create or guess information that is not visible in the image.`;

      const response = await fetch("/integrations/gpt-vision/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: prompt,
                },
                {
                  type: "image_url",
                  image_url: {
                    url: base64,
                  },
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to process image");
      }

      const result = await response.json();
      const extractedText = result.choices?.[0]?.message?.content;

      if (!extractedText) {
        throw new Error("No data extracted from image");
      }

      // Try to parse as JSON
      let parsedData;
      try {
        // Clean up the response to extract JSON
        const jsonMatch = extractedText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No valid JSON found in response");
        }
      } catch (e) {
        // If JSON parsing fails, try to extract data manually
        parsedData = parseTextManually(extractedText);
      }

      setExtractedData(parsedData);
    } catch (error) {
      console.error("Error processing image:", error);
      setError("Failed to process image. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const processText = async (text) => {
    try {
      setIsProcessing(true);
      setError(null);

      const prompt = `You are a structured text data extractor. Extract all relevant information from this text and return them in JSON format. If a field is not found, leave it as empty string.

Text to process: ${text}

Extract data for these fields only and return as JSON:
- applicantName (আবেদনকারীর নাম)
- nid (NID)  
- serialNumber (Serial number)
- currentNameBengali (বর্তমান তথ্য Name Bengali)
- desiredNameBengali (চাহিত তথ্য Name Bengali)
- currentNameEnglish (বর্তমান তথ্য Name English)
- desiredNameEnglish (চাহিত তথ্য Name English)
- currentDOB (বর্তমান তথ্য Date of Birth)
- desiredDOB (চাহিত তথ্য Date of Birth)
- currentBirthReg (বর্তমান তথ্য Birth Registration)
- desiredBirthReg (চাহিত তথ্য Birth Registration)
- currentFatherName (বর্তমান তথ্য Father's Name)
- desiredFatherName (চাহিত তথ্য Father's Name)
- currentFatherNID (বর্তমান তথ্য Father's NID)
- desiredFatherNID (চাহিত তথ্য Father's NID)
- currentMotherName (বর্তমান তথ্য Mother's Name)
- desiredMotherName (চাহিত তথ্য Mother's Name)
- currentMotherNID (বর্তমান তথ্য Mother's NID)
- desiredMotherNID (চাহিত তথ্য Mother's NID)
- currentMaritalStatus (বর্তমান তথ্য Marital Status)
- desiredMaritalStatus (চাহিত তথ্য Marital Status)
- currentSpouseName (বর্তমান তথ্য Spouse's Name)
- desiredSpouseName (চাহিত তথ্য Spouse's Name)
- currentSpouseNID (বর্তমান তথ্য Spouse's NID)
- desiredSpouseNID (চাহিত তথ্য Spouse's NID)
- currentEducation (বর্তমান তথ্য Educational Qualifications)
- desiredEducation (চাহিত তথ্য Educational Qualifications)
- currentMobile (বর্তমান তথ্য Mobile Number)
- desiredMobile (চাহিত তথ্য Mobile Number)

Return only valid JSON. Do not create or guess information that is not present in the text.`;

      const response = await fetch("/integrations/gpt-vision/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: prompt,
                },
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to process text");
      }

      const result = await response.json();
      const extractedText = result.choices?.[0]?.message?.content;

      if (!extractedText) {
        throw new Error("No data extracted from text");
      }

      // Try to parse as JSON
      let parsedData;
      try {
        const jsonMatch = extractedText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No valid JSON found in response");
        }
      } catch (e) {
        parsedData = parseTextManually(extractedText);
      }

      setExtractedData(parsedData);
    } catch (error) {
      console.error("Error processing text:", error);
      setError("Failed to process text. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const parseTextManually = (text) => {
    // Fallback manual parsing if JSON parsing fails
    const data = {};
    const lines = text.split("\n");

    lines.forEach((line) => {
      const lower = line.toLowerCase();
      if (lower.includes("আবেদনকারীর নাম") || lower.includes("applicant name")) {
        data.applicantName = extractValue(line);
      } else if (
        lower.includes("nid") &&
        !lower.includes("father") &&
        !lower.includes("mother") &&
        !lower.includes("spouse")
      ) {
        data.nid = extractValue(line);
      } else if (lower.includes("serial")) {
        data.serialNumber = extractValue(line);
      }
      // Add more parsing logic as needed
    });

    return data;
  };

  const extractValue = (line) => {
    const colonIndex = line.indexOf(":");
    if (colonIndex !== -1) {
      return line.substring(colonIndex + 1).trim();
    }
    return "";
  };

  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = [
        "image/png",
        "image/jpeg",
        "image/jpg",
        "image/webp",
        "image/gif",
      ];
      if (!validTypes.includes(file.type)) {
        setError("Please upload a valid image file (PNG, JPEG, WEBP, or GIF)");
        return;
      }

      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        setError("File size must be less than 10MB");
        return;
      }

      processImage(file);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload({ target: { files: [file] } });
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  const copyToClipboard = async () => {
    if (extractedData) {
      try {
        await navigator.clipboard.writeText(
          formatExtractedOutput(extractedData),
        );
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error("Failed to copy to clipboard:", err);
      }
    }
  };

  const clearResults = () => {
    setExtractedData(null);
    setError(null);
    setTextInput("");
    setCopied(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <>
      {/* Header Section */}
      <section className="relative bg-white dark:bg-[#121212] py-12 lg:py-20 overflow-hidden">
        {/* Decorative background elements */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
          <div className="absolute top-20 left-20 w-96 h-96">
            <div className="w-full h-full border-2 border-dashed border-[#C9C9C9] dark:border-[#404040] opacity-20 rounded-full transform -translate-x-1/2 -translate-y-1/2"></div>
          </div>
          <div className="absolute bottom-20 right-20 w-80 h-80">
            <div className="w-full h-full border-2 border-dashed border-[#C9C9C9] dark:border-[#404040] opacity-20 rounded-full transform translate-x-1/4 translate-y-1/4"></div>
          </div>
        </div>

        <div className="max-w-[1200px] mx-auto px-6 lg:px-8 relative z-10">
          {/* Hero Content */}
          <div className="text-center mb-12 lg:mb-16">
            <h1 className="font-big-shoulders-text font-black text-[#0E0B18] dark:text-white text-4xl lg:text-6xl xl:text-7xl leading-[1.1] tracking-tight uppercase mb-6">
              OCR Document
              <br />
              Data Extractor
            </h1>
            <p className="text-[#555555] dark:text-[#B3B3B3] text-lg lg:text-xl font-montserrat leading-relaxed max-w-3xl mx-auto">
              Upload an image or paste text to extract structured data from
              Bangladeshi government forms and documents. Supports NID
              applications, birth registration forms, and other official
              documents.
            </p>
          </div>

          {/* Input Type Toggle */}
          <div className="flex justify-center mb-8">
            <div className="bg-[#F7F5F2] dark:bg-[#1E1E1E] rounded-full p-1 border border-[#E5E5E5] dark:border-[#333333]">
              <button
                onClick={() => setInputType("image")}
                className={`px-6 py-3 rounded-full font-montserrat font-semibold text-sm transition-all duration-200 ${
                  inputType === "image"
                    ? "bg-white dark:bg-[#333333] text-[#0E0B18] dark:text-white shadow-sm"
                    : "text-[#555555] dark:text-[#B3B3B3] hover:text-[#0E0B18] dark:hover:text-white"
                }`}
              >
                <Upload size={16} className="inline mr-2" />
                Upload Image
              </button>
              <button
                onClick={() => setInputType("text")}
                className={`px-6 py-3 rounded-full font-montserrat font-semibold text-sm transition-all duration-200 ${
                  inputType === "text"
                    ? "bg-white dark:bg-[#333333] text-[#0E0B18] dark:text-white shadow-sm"
                    : "text-[#555555] dark:text-[#B3B3B3] hover:text-[#0E0B18] dark:hover:text-white"
                }`}
              >
                <FileText size={16} className="inline mr-2" />
                Paste Text
              </button>
            </div>
          </div>

          {/* Input Area */}
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            {/* Left Column - Input */}
            <div className="space-y-6">
              {inputType === "image" ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border-2 border-dashed border-[#C9C9C9] dark:border-[#404040] rounded-xl p-8 lg:p-12 text-center hover:border-[#5B4FE5] dark:hover:border-[#7B6FE5] transition-colors duration-200 bg-[#FAFAFA] dark:bg-[#1E1E1E]"
                >
                  <Upload
                    size={48}
                    className="mx-auto mb-4 text-[#C9C9C9] dark:text-[#404040]"
                  />
                  <h3 className="font-montserrat font-semibold text-lg text-[#0E0B18] dark:text-white mb-2">
                    Drop your image here
                  </h3>
                  <p className="text-[#555555] dark:text-[#B3B3B3] mb-6">
                    or click to browse files
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="inline-flex items-center space-x-2 px-6 py-3 bg-[#5B4FE5] hover:bg-[#4F42D1] disabled:bg-[#C9C9C9] text-white rounded-lg font-montserrat font-semibold text-sm transition-colors duration-200 disabled:cursor-not-allowed"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <Upload size={16} />
                        <span>Select Image</span>
                      </>
                    )}
                  </button>
                  <p className="text-xs text-[#888888] dark:text-[#666666] mt-4">
                    Supports PNG, JPEG, WEBP, GIF (max 10MB)
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <label className="block font-montserrat font-semibold text-[#0E0B18] dark:text-white mb-2">
                    Paste your document text here:
                  </label>
                  <textarea
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Paste the text content from your document here..."
                    rows={12}
                    className="w-full p-4 border border-[#E5E5E5] dark:border-[#333333] rounded-lg bg-white dark:bg-[#1E1E1E] text-[#0E0B18] dark:text-white font-inter text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#5B4FE5] focus:border-transparent"
                  />
                  <button
                    onClick={() => processText(textInput)}
                    disabled={!textInput.trim() || isProcessing}
                    className="inline-flex items-center space-x-2 px-6 py-3 bg-[#5B4FE5] hover:bg-[#4F42D1] disabled:bg-[#C9C9C9] text-white rounded-lg font-montserrat font-semibold text-sm transition-colors duration-200 disabled:cursor-not-allowed"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <FileText size={16} />
                        <span>Extract Data</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Error Display */}
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <AlertCircle
                      size={20}
                      className="text-red-600 dark:text-red-400"
                    />
                    <p className="text-red-700 dark:text-red-300 font-inter text-sm">
                      {error}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Results */}
            <div className="space-y-6">
              <div className="bg-[#F7F5F2] dark:bg-[#1E1E1E] border border-[#E5E5E5] dark:border-[#333333] rounded-xl p-6 min-h-[400px]">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-montserrat font-semibold text-lg text-[#0E0B18] dark:text-white">
                    Extracted Data
                  </h3>
                  {extractedData && (
                    <div className="flex space-x-2">
                      <button
                        onClick={copyToClipboard}
                        className="inline-flex items-center space-x-1 px-3 py-2 bg-[#5B4FE5] hover:bg-[#4F42D1] text-white rounded-lg font-inter text-xs transition-colors duration-200"
                      >
                        {copied ? (
                          <>
                            <CheckCircle size={14} />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={14} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={clearResults}
                        className="px-3 py-2 bg-[#888888] hover:bg-[#777777] text-white rounded-lg font-inter text-xs transition-colors duration-200"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {isProcessing ? (
                  <div className="flex items-center justify-center py-20">
                    <div className="text-center space-y-4">
                      <Loader2
                        size={32}
                        className="animate-spin text-[#5B4FE5] mx-auto"
                      />
                      <p className="text-[#555555] dark:text-[#B3B3B3] font-inter">
                        Extracting data from your {inputType}...
                      </p>
                    </div>
                  </div>
                ) : extractedData ? (
                  <pre className="bg-white dark:bg-[#262626] border border-[#E5E5E5] dark:border-[#333333] rounded-lg p-4 text-[#0E0B18] dark:text-white font-mono text-xs whitespace-pre-wrap overflow-auto max-h-[500px]">
                    {formatExtractedOutput(extractedData)}
                  </pre>
                ) : (
                  <div className="flex items-center justify-center py-20">
                    <div className="text-center space-y-4">
                      <FileText
                        size={48}
                        className="text-[#C9C9C9] dark:text-[#404040] mx-auto"
                      />
                      <p className="text-[#555555] dark:text-[#B3B3B3] font-inter">
                        Upload an image or paste text to see extracted data here
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Extraction Rules */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-montserrat font-semibold text-blue-900 dark:text-blue-300 mb-2">
                  Extraction Rules:
                </h4>
                <ul className="text-blue-700 dark:text-blue-300 font-inter text-sm space-y-1">
                  <li>
                    • Only information found in the document will be extracted
                  </li>
                  <li>
                    • Empty fields will be left blank if data is not present
                  </li>
                  <li>• Supports both Bengali and English text recognition</li>
                  <li>• Optimized for Bangladesh government forms</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Font loading styles */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Big+Shoulders+Text:wght@900&family=Montserrat:wght@400;600;700&family=Inter:wght@400;500&display=swap');
        
        .font-big-shoulders-text {
          font-family: 'Big Shoulders Text', cursive;
        }
        
        .font-montserrat {
          font-family: 'Montserrat', sans-serif;
        }
        
        .font-inter {
          font-family: 'Inter', sans-serif;
        }

        /* Custom scrollbar for the results area */
        pre::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        pre::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 4px;
        }

        .dark pre::-webkit-scrollbar-track {
          background: #333;
        }

        pre::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 4px;
        }

        .dark pre::-webkit-scrollbar-thumb {
          background: #666;
        }

        pre::-webkit-scrollbar-thumb:hover {
          background: #a8a8a8;
        }

        .dark pre::-webkit-scrollbar-thumb:hover {
          background: #777;
        }
      `}</style>
    </>
  );
}
