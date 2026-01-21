import { useState, useLayoutEffect, useRef } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface TruncateTitleProps {
  text: string;
  className?: string;
}

export function TruncatedTitle({ text, className = "" }: TruncateTitleProps) {
  const [isOverflowing, setIsOverflowing] = useState(false);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const element = textRef.current;
    if (element) {
      // Check if the scrollable width is larger than the visible width
      setIsOverflowing(element.scrollWidth > element.clientWidth);
    }
  }, [text]); // Re-check if text changes

  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <span
            ref={textRef}
            className={`truncate block w-full cursor-default ${className}`}
          >
            {text}
          </span>
        </TooltipTrigger>

        {/* Only render content if the text is actually cut off */}
        {isOverflowing && (
          <TooltipContent
            side="bottom"
            className="max-w-[300px] break-words shadow-xl"
          >
            <p>{text}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
}
