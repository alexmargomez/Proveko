import type { AllModulesDataset } from '../../domain/models';

export interface CommonSectionProps {
  data: AllModulesDataset;
  canExportCsv: boolean;
  onRefresh: () => void;
  onOpenModule: () => void;
}
