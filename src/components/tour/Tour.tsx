import React, { useState, useEffect, useImperativeHandle, forwardRef } from 'react';
import Joyride, { Step, CallBackProps } from 'react-joyride-next';
import { useUserDataStore } from '@/store/useUserDataStore';
import { updateUserProfile } from '@/lib/storage/profile-storage-service';

export interface TourHandle {
  start: () => void;
}

interface TourProps {
  steps: Step[];
  tourFlag: string;
}

const Tour = forwardRef<TourHandle, TourProps>(({ steps, tourFlag }, ref) => {
  const { profile, setProfile } = useUserDataStore();
  const [run, setRun] = useState(false);

  useEffect(() => {
    if (profile && !profile[tourFlag]) {
      setRun(true);
    }
  }, [profile, tourFlag]);

  useImperativeHandle(ref, () => ({
    start: () => setRun(true),
  }));

  const handleJoyrideCallback = async (data: CallBackProps) => {
    const { status } = data;
    if (['finished', 'skipped'].includes(status)) {
      setRun(false);
      if (profile && !profile[tourFlag]) {
        try {
          await updateUserProfile(profile.uid, { [tourFlag]: true });
          setProfile({ ...profile, [tourFlag]: true });
        } catch (error) {
          console.error("Failed to update user profile", error);
        }
      }
    }
  };

  return (
    <Joyride
      steps={steps}
      run={run}
      callback={handleJoyrideCallback}
      continuous={true}
      showProgress={true}
      showSkipButton={true}
      scrollOffset={100}
      disableScrollParentFix={true}
      styles={{
        options: {
          zIndex: 10000,
        },
      }}
    />
  );
});

Tour.displayName = 'Tour';

export default Tour;