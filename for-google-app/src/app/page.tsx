import { existsSync } from 'node:fs';
import path from 'node:path';
import { MODELS } from '@/components/maps/models';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';
import { CarWashTransform } from '@/components/sections/CarWashTransform';
import { CareerDriveMaps } from '@/components/sections/CareerDriveMaps';
import { DoodleHero } from '@/components/sections/DoodleHero';
import { History } from '@/components/sections/History';
import { OfflineRunner } from '@/components/sections/OfflineRunner';
import { SiteFooter } from '@/components/sections/SiteFooter';
import { RecruiterDock } from '@/components/ui/RecruiterDock';
import { TakeoverScreen } from '@/components/ui/TakeoverScreen';
import { SEQUENCES, sequenceFiles } from '@/components/wash/sequences';
import type { SequenceId } from '@/components/wash/sequences';

/** True when every frame of the set is in public/, so the page never asks for a missing one */
function hasFrames(id: SequenceId): boolean {
  const { dir } = SEQUENCES[id];
  return sequenceFiles(id).every((file) =>
    existsSync(path.join(process.cwd(), 'public/sequences', dir, file)),
  );
}

export default function Page() {
  // Looked up while building, so the page never asks the server for a model that isn't there
  const models = MODELS.map(({ file }) => file).filter((file) =>
    existsSync(path.join(process.cwd(), 'public/models', file)),
  );

  return (
    <SmoothScrollProvider>
      <main>
        <DoodleHero />
        <CareerDriveMaps models={models} />
        <OfflineRunner />
        <History
          opening={
            <CarWashTransform
              sequences={{ desktop: hasFrames('desktop'), mobile: hasFrames('mobile') }}
            />
          }
        />
      </main>
      <SiteFooter />
      <RecruiterDock />
      <TakeoverScreen />
    </SmoothScrollProvider>
  );
}
