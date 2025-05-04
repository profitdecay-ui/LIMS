import { useState, useEffect } from "react";

export function useMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkSize = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    // Initial check
    checkSize();
    
    // Add event listener for window resize
    window.addEventListener("resize", checkSize);
    
    // Cleanup
    return () => {
      window.removeEventListener("resize", checkSize);
    };
  }, []);

  return isMobile;
}
