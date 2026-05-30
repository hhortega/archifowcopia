import React from 'react';
import UserSessionIndicator from './UserSessionIndicator';

const MainHeader = () => {
  return (
    <header className="sticky top-0 z-[1010] bg-card border-b border-border shadow-md overflow-visible">
      <div className="flex items-center justify-between h-16 px-6 overflow-visible">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-heading font-semibold text-foreground">
            ArchiFlow
          </h1>
        </div>

        <div className="flex items-center gap-4 overflow-visible">
          <UserSessionIndicator />
        </div>
      </div>
    </header>
  );
};

export default MainHeader;