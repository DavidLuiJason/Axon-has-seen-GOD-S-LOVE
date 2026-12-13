import React from 'react';
import { ScreenHeader } from '../ScreenHeader';

export const toolScreen = { toolId: 'axon-code' };

export interface AxonCodeScreenProps {
  onBack: () => void;
  onLogoClick: () => void;
}

/** The AXON Code page runs in its own frame; the app supplies the header band and the back row. */
export const AxonCodeScreen: React.FC<AxonCodeScreenProps> = ({ onBack, onLogoClick }) => (
  <div className="relative w-full h-full flex flex-col bg-[#121315] text-[#ECECEC] overflow-hidden font-sans">
    <ScreenHeader title="Code" tagline="WRITE · RUN · CHECK" backLabel="TOOLS" onBack={onBack} onLogoClick={onLogoClick} collapsible />
    <iframe title="AXON Code" src="./axon-code/index.html" className="flex-1 w-full border-0 bg-[#121315]" />
  </div>
);

export default AxonCodeScreen;
