import React from 'react';

export interface AxonControlIndicatorProps {
  visible: boolean;
  label?: string;
  onPress?: () => void;
}

export const AxonControlIndicator: React.FC<AxonControlIndicatorProps> = ({
  visible, label = 'AXON is in control', onPress,
}) => {
  if (!visible) return null;
  const content = (
    <>
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#E85A3C] shrink-0" />
      <span>{label}</span>
    </>
  );
  if (!onPress) {
    return <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#18191C]/95 px-3 py-2 text-[11px] font-medium text-[#D0D2D6] shadow-lg backdrop-blur-md">{content}</div>;
  }
  return (
    <button type="button" onClick={onPress} aria-label={label}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-[#18191C]/95 px-3 text-[11px] font-medium text-[#D0D2D6] shadow-lg backdrop-blur-md hover:bg-[#232428] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E85A3C]">
      {content}
    </button>
  );
};

export default AxonControlIndicator;
