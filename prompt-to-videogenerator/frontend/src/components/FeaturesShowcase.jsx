import React from 'react';
import Galaxy3DBackground from './Galaxy3DBackground';

const FeaturesShowcase = () => {
  return (
    <section className="platform-section py-20 relative overflow-hidden">
      <Galaxy3DBackground variant="features" />
    </section>
  );
};

FeaturesShowcase.displayName = 'FeaturesShowcase';

export default FeaturesShowcase;