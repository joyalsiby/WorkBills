import React from 'react';
import { Sidebar } from './Sidebar';

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface text-textMain">
      <Sidebar />
      <div className="relative flex flex-col flex-grow w-full h-full overflow-y-auto overflow-x-hidden custom-scrollbar">
        <div className="mx-auto w-full max-w-5xl px-8 py-10 md:px-12 md:py-12 flex flex-col flex-grow">
          {children}
        </div>
      </div>
    </div>
  );
};
