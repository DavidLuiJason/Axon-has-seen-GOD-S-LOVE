import React, { useEffect, useRef } from 'react';
import { ScreenHeader } from '../ScreenHeader';
import { saveFile } from '../../services/saveFile';

export const toolScreen = { toolId: 'axon-code' };

export interface AxonCodeScreenProps {
  onBack: () => void;
  onLogoClick: () => void;
}

/** The AXON Code page runs in its own frame; the app supplies the header band, the back row and file saving. */
export const AxonCodeScreen: React.FC<AxonCodeScreenProps> = ({ onBack, onLogoClick }) => {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      const page = frame.current?.contentWindow;
      if (!page || event.source !== page || event.origin !== window.location.origin) return;
      const { type, name, blob } = (event.data ?? {}) as { type?: string; name?: string; blob?: Blob };
      if (type !== 'axon-code-save' || !name || !(blob instanceof Blob)) return;
      const result = await saveFile(name.replace(/[\\/]/g, '-'), blob, blob.type || 'application/octet-stream');
      page.postMessage({ type: 'axon-code-saved', message: result.message }, window.location.origin);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col bg-[#121315] text-[#ECECEC] overflow-hidden font-sans">
      <ScreenHeader title="Code" tagline="WRITE · RUN · CHECK" backLabel="TOOLS" onBack={onBack} onLogoClick={onLogoClick} collapsible />
      <iframe ref={frame} title="AXON Code" src="./axon-code/index.html" allow="clipboard-read; clipboard-write" className="flex-1 w-full border-0 bg-[#121315]" />
    </div>
  );
};

export default AxonCodeScreen;
