import { RouterProvider } from 'react-router-dom';
import { router } from './routes';
import { AuthProvider } from './context/AuthContext';
import { TicketProvider } from './context/TicketProvider';
import { CustomerProvider } from './context/CustomerProvider';
import { LeadProvider } from './context/LeadProvider';
import { ReportProvider } from './context/ReportProvider';
import { NotificationProvider } from './context/NotificationProvider';
import { MessageProvider } from './context/MessageProvider';
import { TeamProvider } from './context/TeamProvider';

export function App() {
  return (
    <AuthProvider>
      <TicketProvider>
        <CustomerProvider>
          <LeadProvider>
            <TeamProvider>
              <ReportProvider>
                <NotificationProvider>
                  <MessageProvider>
                    <RouterProvider router={router} />
                  </MessageProvider>
                </NotificationProvider>
              </ReportProvider>
            </TeamProvider>
          </LeadProvider>
        </CustomerProvider>
      </TicketProvider>
    </AuthProvider>
  );
}

export default App;
