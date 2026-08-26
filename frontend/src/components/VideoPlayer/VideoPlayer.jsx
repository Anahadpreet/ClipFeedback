import React, { forwardRef, useEffect, useRef, useState } from "react";
import Scrubber from "./Scrubber.jsx";

const VideoPlayer = forwardRef(function VideoPlayer(
  { streamUrl, comments, onTimeUpdate },
  externalRef
) {
  const internalRef = useRef(null);
  const videoRef = externalRef || internalRef;
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      onTimeUpdate?.(video.currentTime);
    };
    const handleLoadedMetadata = () => setDuration(video.duration);

    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
    };
  }, [streamUrl]);

  function seekTo(seconds) {
    if (videoRef.current) videoRef.current.currentTime = seconds;
  }

  return (
    <div className="video-player">
      <video ref={videoRef} src={streamUrl} controls />
      <Scrubber
        currentTime={currentTime}
        duration={duration}
        comments={comments}
        onSeek={seekTo}
      />
      <style>{`
        .video-player { width: 100%; }
        .video-player video {
          width: 100%;
          border-radius: 8px;
          background: black;
          display: block;
        }
      `}</style>
    </div>
  );
});

export default VideoPlayer;
