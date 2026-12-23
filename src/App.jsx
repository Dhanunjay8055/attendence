import { DayAttendanceDrawer } from './components/calendar/DayAttendanceDrawer';
import { ToastContainer } from './components/common/ToastContainer';
import { AppShell } from './components/layout/AppShell';
import { PrintReportView } from './components/settings/PrintReportView';
import { NAV_PAGES } from './constants/attendance';
import { AttendanceStoreProvider } from './context/AttendanceContext';
import { useAttendanceStore } from './hooks/useAttendanceStore';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { SemestersPage } from './pages/SemestersPage';
import { SettingsPage } from './pages/SettingsPage';

function ActivePageView() {
  const { activeNav } = useAttendanceStore();

  if (activeNav === NAV_PAGES.CALENDAR) {
    return <CalendarPage />;
  }
  if (activeNav === NAV_PAGES.ANALYTICS) {
    return <AnalyticsPage />;
  }
  if (activeNav === NAV_PAGES.SEMESTERS) {
    return <SemestersPage />;
  }
  if (activeNav === NAV_PAGES.SETTINGS) {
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
