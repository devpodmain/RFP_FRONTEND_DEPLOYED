import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, Pause } from "lucide-react";

const DemoVideoSection = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const handlePlayPause = async () => {
    if (!videoRef.current) return;
    try {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.muted = false;
        await videoRef.current.play();
        setIsPlaying(true);
      }
    } catch (err) {
      console.error("Video play error:", err);
    }
  };

  return (
    <section
      id="video-process"
      className="py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-gray-900"
    >
      {/* Background effects */}
      <div className="absolute inset-0 dark-gradient"></div>
      <div className="absolute inset-0 particles-bg"></div>
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl"></div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-20">
          <div
            className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md rounded-full px-6 py-3 mb-8 border border-white/20 cursor-pointer"
            onClick={handlePlayPause}
          >
            <Play className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-white">
              See How It Works
            </span>
          </div>

          <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
            Watch Our <span className="text-shimmer">Demo Video</span>
          </h2>

          <p className="text-xl text-gray-200 max-w-3xl mx-auto leading-relaxed mb-12">
            See how our intelligent system transforms your RFP workflow from
            upload to final submission
          </p>
        </div>

        {/* Video Container with overlays */}
        <div className="relative w-full max-w-3xl mx-auto mb-16">
          <video
            ref={videoRef}
            className="w-full h-auto rounded-2xl"
            preload="auto"
            playsInline
            poster="/videos/rfp_sample_poster.jpg"
            onEnded={() => setIsPlaying(false)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          >
            <source src="/videos/rfp_sample.mp4" type="video/mp4" />
            Your browser does not support video playback.
          </video>

          {/* Overlay Play Button */}
          {!isPlaying && (
            <button
              type="button"
              onClick={async () => {
                if (videoRef.current) {
                  videoRef.current.muted = false;
                  try {
                    await videoRef.current.play();
                    setIsPlaying(true);
                  } catch (err) {
                    console.error("Play failed:", err);
                  }
                }
              }}
              className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition rounded-2xl"
              aria-label="Play demo video"
            >
              <Play className="h-16 w-16 text-white drop-shadow-lg" />
            </button>
          )}

          {/* Overlay Pause Button */}
          {isPlaying && (
            <button
              type="button"
              onClick={() => {
                if (videoRef.current) {
                  videoRef.current.pause();
                  setIsPlaying(false);
                }
              }}
              className="absolute bottom-4 right-4 flex items-center justify-center bg-black/40 hover:bg-black/60 transition rounded-full p-3"
              aria-label="Pause demo video"
            >
              <Pause className="h-8 w-8 text-white drop-shadow-lg" />
            </button>
          )}

          {/* Subtle overlay for contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/10 to-transparent pointer-events-none rounded-2xl"></div>
        </div>

        {/* Video glow effect */}
        <div className="absolute left-1/2 -translate-x-1/2 top-[40%] w-[80%] h-32 bg-gradient-to-r from-primary/20 to-accent/20 rounded-3xl blur-xl opacity-50 pointer-events-none"></div>

        {/* Call to Action */}
        <div className="text-center">
          <p className="text-gray-200 mb-8 text-lg">
            Ready to experience the future of RFP management?
          </p>
          <Button
            size="lg"
            className="btn-premium px-12 py-4 text-lg font-semibold rounded-full"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            Get Started Now
            <ArrowRight className="ml-2 h-6 w-6" />
          </Button>
        </div>
      </div>
    </section>
  );
};

export default DemoVideoSection;