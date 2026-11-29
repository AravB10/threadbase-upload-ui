import { useState, useRef, useEffect } from "react";
import apiClient from "../services/apiClient.js";

// ─────────────────────────────────────────────────────────────────────────────
// TODO Task 1: Drag-and-drop
//   - add onDragOver / onDragLeave / onDrop handlers to the drop zone
//   - call e.preventDefault() in onDragOver AND onDrop
//   - read the dropped file from e.dataTransfer.files[0]
//   - toggle an `isDragging` state to apply the "dragging" class
//
// TODO Task 2: Client-side validation
//   - before uploading, check file.type is an allowed image type
//   - and file.size <= 5 * 1024 * 1024 (5MB)
//   - show an error and stop if invalid
//
// TODO Task 3: Local preview
//   - const url = URL.createObjectURL(file); use it as <img src>
//   - revoke it with URL.revokeObjectURL in a useEffect cleanup
//
// TODO Task 4: Axios upload with progress
//   - build FormData, append the file under the name "avatar"
//   - apiClient.post("/api/upload", formData, { onUploadProgress: ... })
//   - percent = Math.round((event.loaded * 100) / event.total)
//   - DO NOT set a Content-Type header
// ─────────────────────────────────────────────────────────────────────────────

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function AvatarUploader() {
  const [file, setFile] = useState(null);
  const inputRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Task 1: Handle file selection and validation.
  function handleFile(selectedFile) {
    if (!selectedFile) return;

    setError("");
    setUploadedUrl("");
    setProgress(0);

    // Task 2: Validate file type.
    if (!ALLOWED.includes(selectedFile.type)) {
      setError("Invalid file type. Please select JPEG, PNG, WEBP or GIF.");
      setFile(null);
      return;
    }

    // Task 2: Validate file size.
    if (selectedFile.size > MAX_SIZE) {
      setError("File size must not exceed 5MB.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
  }

  // Task 1: Drag-and-drop handlers.
  function handleDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files[0];
    handleFile(droppedFile);
  }

  // Task 3: Generate and clean up the image preview URL.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Task 4: Upload using FormData and Axios.
  async function upload() {
    if (!file || isUploading) return;

    const formData = new FormData();
    formData.append("avatar", file);

    setProgress(0);
    setError("");
    setUploadedUrl("");
    setIsUploading(true);

    try {
      const response = await apiClient.post("/api/upload", formData, {
        onUploadProgress: (event) => {
          if (event.total) {
            const percent = Math.round(
              (event.loaded * 100) / event.total
            );

            setProgress(percent);
          }
        },
      });

      setUploadedUrl(response.data.url);
      setProgress(100);
    } catch (err) {
      setError(
        err.response?.data?.message || "Upload failed. Please try again."
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div>
      <div
        className={`drop-zone ${isDragging ? "dragging" : ""}`}
        onClick={() => inputRef.current.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <p>Drag an image here, or click to choose</p>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            handleFile(e.target.files[0]);
            e.target.value = "";
          }}
        />

        {file && <p>Selected file: {file.name}</p>}
      </div>

      {/* Task 3: Display image preview. */}
      {previewUrl && (
        <div>
          <img
            src={previewUrl}
            alt="Avatar preview"
            className="preview"
          />
        </div>
      )}

      {/* Task 2: Display validation or upload errors. */}
      {error && <p className="error">{error}</p>}

      {/* Task 4: Upload progress bar. */}
      {progress > 0 && (
        <div className="bar">
          <div
            className="fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {isUploading && <p>Uploading... {progress}%</p>}

      {/* Display uploaded image URL. */}
      {uploadedUrl && (
        <p>
          Upload successful!{" "}
          <a href={uploadedUrl} target="_blank" rel="noreferrer">
            View uploaded image
          </a>
        </p>
      )}

      <button onClick={upload} disabled={!file || isUploading}>
        {isUploading ? "Uploading..." : "Upload"}
      </button>
    </div>
  );
}