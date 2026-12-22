import { DayAttendanceDrawer } from './components/calendar/DayAttendanceDrawer';
import { ToastContainer } from './components/common/ToastContainer';
import { AppShell } from './components/layout/AppShell';
import { PrintReportView } from './components/settings/PrintReportView';
import {
  AttendanceStoreProvider,
  useAttendanceStore,
} from './hooks/useAttendanceStore';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { TimetablePage } from './pages/TimetablePage';

function ActivePageView() {
  const { activeNav } = useAttendanceStore();

  if (activeNav === 'calendar') {
    return <CalendarPage />;
  }
  if (activeNav === 'analytics') {
    return <AnalyticsPage />;
  }
  if (activeNav === 'timetable') {
    return <TimetablePage />;
  }
  if (activeNav === 'settings') {
    return <SettingsPage />;
  }
  return <DashboardPage />;
}

export function App() {
  return (
    <AttendanceStoreProvider>
      <AppShell>
        <ActivePageView />
      </AppShell>
      <DayAttendanceDrawer />
      <ToastContainer />
      <PrintReportView />
    </AttendanceStoreProvider>
  );
}

export default App;
