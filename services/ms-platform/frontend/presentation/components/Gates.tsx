import React from 'react';
import { useLicensing } from '../context/Contexts';

export const ModuleGate: React.FC<{ module: string; children: React.ReactNode }> = ({ module, children }) => {
  const { hasModule } = useLicensing();
  return hasModule(module) ? <>{children}</> : null;
};

export const SubmoduleGate: React.FC<{
  module?: string;
  submodule: string;
  children: React.ReactNode;
}> = ({ module = '', submodule, children }) => {
  const { hasSubmodule } = useLicensing();
  return hasSubmodule(module, submodule) ? <>{children}</> : null;
};

export const FeatureGate: React.FC<{
  module?: string;
  feature: string;
  children: React.ReactNode;
}> = ({ module = '', feature, children }) => {
  const { hasFeature } = useLicensing();
  return hasFeature(module, feature) ? <>{children}</> : null;
};
