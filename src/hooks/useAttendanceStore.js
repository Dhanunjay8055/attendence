import { useContext } from 'react';
import { AttendanceContext } from '../context/AttendanceContext';

export function useAttendanceStore() {
  const ctx = useContext(AttendanceContext);
  if (!ctx) {
    throw new Error(
      'useAttendanceStore must be used inside AttendanceStoreProvider',
    );
  }
  return ctx;
}
