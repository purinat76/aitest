

import React, { useState, useCallback, useEffect } from 'react';
import { DataEntryPage } from './components/DataEntryPage';
import { DataDashboard } from './components/DataDashboard';
import { SummaryPage } from './components/SummaryPage';
import { Chatbot } from './components/Chatbot';
import { EditRecordModal } from './components/EditRecordModal';
import { LoginPage } from './components/LoginPage';
import { DataRecord } from './types';
import { DatabaseIcon, SwitchUserIcon, MessageSquareIcon, MenuIcon, XIcon } from './components/icons';

type Page = 'entry' | 'dashboard' | 'summary' | 'chatbot';
type UserRole = 'user' | 'admin';

const initialMockData: DataRecord[] = [
  {
    id: 'mock-1',
    question: 'What are the side effects of this medication?',
    questionType: 'Medical Advice',
    answer: 'Common side effects include nausea and dizziness. Please consult the leaflet for a full list.',
    responder: 'Dr. Smith',
    asker: 'Patient',
    reference: 'Leaflet',
    duration: '5 minutes',
    timestamp: new Date('2023-10-26T10:00:00Z'),
    verified: true,
  },
  {
    id: 'mock-2',
    question: 'How do I schedule a follow-up appointment?',
    questionType: 'Administrative',
    answer: 'You can schedule a follow-up by calling the front desk or using our online patient portal.',
    responder: 'Nurse Joy',
    asker: 'Patient',
    reference: 'iMed',
    duration: '2 minutes',
    timestamp: new Date('2023-10-25T14:30:00Z'),
    verified: true,
  },
  {
    id: 'mock-3',
    question: 'What is the recovery time for a knee surgery?',
    questionType: 'Procedure Information',
    answer: 'Recovery time varies, but it is typically 6-8 weeks for initial healing, with full recovery taking several months.',
    responder: 'Dr. Smith',
    asker: 'Doctor',
    reference: 'https://example.com/knee-surgery-recovery',
    duration: '15 minutes',
    timestamp: new Date('2023-09-15T11:00:00Z'),
    verified: false,
  },
    {
    id: 'mock-4',
    question: 'Can you explain the billing process?',
    questionType: 'Administrative',
    answer: 'We will send an itemized bill to your insurance provider first. You will receive a statement for the remaining balance.',
    responder: 'Admin Alice',
    asker: 'Patient',
    reference: 'Internal File',
    duration: '7 minutes',
    timestamp: new Date('2023-10-27T09:00:00Z'),
    verified: true,
  },
    {
    id: 'mock-5',
    question: 'Is it safe to exercise after vaccination?',
    questionType: 'General Inquiry',
    answer: 'It is generally safe, but listen to your body. Avoid strenuous exercise if you are feeling unwell.',
    responder: 'Nurse Joy',
    asker: 'Patient',
    reference: 'iMed',
    duration: '3 minutes',
    timestamp: new Date('2023-09-20T16:00:00Z'),
    verified: false,
  },
];


const App: React.FC = () => {
  const [records, setRecords] = useState<DataRecord[]>(() => {
    try {
      const savedRecords = localStorage.getItem('dataRecords');
      if (savedRecords) {
        const parsed = JSON.parse(savedRecords);
        // Convert timestamp strings back to Date objects
        return parsed.map((r: any) => ({...r, timestamp: new Date(r.timestamp)}));
      }
    } catch (e) {
      console.error("Failed to load records from localStorage", e);
    }
    // If nothing in localStorage, start with mock data
    return initialMockData;
  });

  const [activePage, setActivePage] = useState<Page>('chatbot');
  const [userRole, setUserRole] = useState<UserRole>('user');
  const [editingRecord, setEditingRecord] = useState<DataRecord | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  // Persist records to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('dataRecords', JSON.stringify(records));
    } catch (e) {
      console.error("Failed to save records to localStorage", e);
    }
  }, [records]);

  useEffect(() => {
    if (userRole === 'user' && activePage === 'summary') {
      setActivePage('chatbot');
    }
  }, [userRole, activePage]);

  const addRecord = useCallback((newRecord: Omit<DataRecord, 'id' | 'timestamp' | 'verified'>) => {
    const recordToSave: DataRecord = { ...newRecord, id: crypto.randomUUID(), timestamp: new Date(), verified: false };
    setRecords(prevRecords => [...prevRecords, recordToSave]);
    setActivePage('dashboard');
  }, []);

  const deleteRecord = useCallback((idToDelete: string) => {
    setRecords(prevRecords => prevRecords.filter(record => record.id !== idToDelete));
  }, []);

  const updateRecord = useCallback((updatedRecord: DataRecord) => {
    setRecords(prevRecords =>
        prevRecords.map(record =>
            record.id === updatedRecord.id ? updatedRecord : record
        )
    );
    setEditingRecord(null);
  }, []);

  const toggleVerifiedStatus = useCallback((idToToggle: string) => {
    const recordToUpdate = records.find(r => r.id === idToToggle);
    if (!recordToUpdate) return;
    
    const updatedRecord = { ...recordToUpdate, verified: !recordToUpdate.verified };

    setRecords(prevRecords =>
        prevRecords.map(record =>
            record.id === idToToggle ? updatedRecord : record
        )
    );
  }, [records]);
  
  const handleAdminLogin = (role: UserRole) => {
    if (role === 'admin') {
      setUserRole('admin');
      setIsAdminAuthenticated(true);
    }
  };

  const handleLogout = () => {
    setIsAdminAuthenticated(false);
    setUserRole('user');
    setActivePage('chatbot');
  };

  const handleSwitchToAdmin = () => {
    setUserRole('admin');
  };

  const handleBackToUser = () => {
    setUserRole('user');
  };

  const navButtonClasses = "px-4 py-2 rounded-md text-sm font-medium transition-colors";
  const activeNavButtonClasses = "bg-indigo-600 text-white";
  const inactiveNavButtonClasses = "text-gray-300 hover:bg-gray-700 hover:text-white";

  const renderContent = () => {
    return (
      <>
        {activePage === 'entry' && <DataEntryPage addRecord={addRecord} />}
        {activePage === 'dashboard' && <DataDashboard records={records} deleteRecord={deleteRecord} userRole={userRole} toggleVerifiedStatus={toggleVerifiedStatus} onEdit={setEditingRecord} />}
        {activePage === 'summary' && userRole === 'admin' && <SummaryPage records={records} />}
        {activePage === 'chatbot' && <Chatbot records={records} />}
      </>
    );
  };

  const handleMobileNavClick = (page: Page) => {
    setActivePage(page);
    setIsMobileMenuOpen(false);
  };

  const mobileNavButtonClasses = `w-full text-left ${navButtonClasses}`;

  if (userRole === 'admin' && !isAdminAuthenticated) {
    return <LoginPage onLogin={handleAdminLogin} onBack={handleBackToUser} />;
  }

  return (
    <div className="flex flex-col h-screen font-sans">
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700 p-4 shadow-lg sticky top-0 z-10">
        <div className="container mx-auto flex items-center justify-between">
           <div className="flex items-center">
             <DatabaseIcon className="w-6 h-6 mr-3 text-indigo-400" />
             <h1 className="text-xl md:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
               Data Platform
             </h1>
           </div>
           <div className="flex items-center space-x-2 sm:space-x-4">
            <div className="text-sm text-gray-400 hidden sm:block">
                Role: <span className="font-bold text-indigo-400 capitalize">{userRole}</span>
            </div>
            {userRole === 'admin' ? (
              <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
                  title="Logout"
              >
                  Logout
              </button>
            ) : (
              <button
                  onClick={handleSwitchToAdmin}
                  className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors flex items-center gap-1"
                  title="Login as Admin"
              >
                  <SwitchUserIcon className="w-4 h-4"/>
                  Admin Login
              </button>
            )}
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-2 bg-gray-900/50 p-1 rounded-lg border border-gray-700">
                <button 
                onClick={() => setActivePage('chatbot')}
                className={`${navButtonClasses} ${activePage === 'chatbot' ? activeNavButtonClasses : inactiveNavButtonClasses} flex items-center gap-2`}
                >
                <MessageSquareIcon className="w-4 h-4" />
                <span>Chatbot</span>
                </button>
                <button
                onClick={() => setActivePage('entry')}
                className={`${navButtonClasses} ${activePage === 'entry' ? activeNavButtonClasses : inactiveNavButtonClasses}`}
                >
                Data Entry
                </button>
                <button 
                onClick={() => setActivePage('dashboard')}
                className={`${navButtonClasses} ${activePage === 'dashboard' ? activeNavButtonClasses : inactiveNavButtonClasses}`}
                >
                Dashboard
                </button>
                {userRole === 'admin' && (
                  <button 
                  onClick={() => setActivePage('summary')}
                  className={`${navButtonClasses} ${activePage === 'summary' ? activeNavButtonClasses : inactiveNavButtonClasses}`}
                  >
                  Summary
                  </button>
                )}
            </nav>
            {/* Mobile Menu Button */}
             <div className="md:hidden">
                <button
                    onClick={() => setIsMobileMenuOpen(prev => !prev)}
                    className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                    title="Menu"
                >
                    {isMobileMenuOpen ? <XIcon className="w-6 h-6 text-gray-300" /> : <MenuIcon className="w-6 h-6 text-gray-300" />}
                </button>
            </div>
           </div>
        </div>
        {/* Mobile Menu Panel */}
        {isMobileMenuOpen && (
            <div className="md:hidden mt-4 border-t border-gray-700 pt-4">
                 <nav className="flex flex-col space-y-2">
                    <button 
                        onClick={() => handleMobileNavClick('chatbot')}
                        className={`${mobileNavButtonClasses} ${activePage === 'chatbot' ? activeNavButtonClasses : inactiveNavButtonClasses} flex items-center gap-2`}
                    >
                        <MessageSquareIcon className="w-4 h-4" />
                        <span>Chatbot</span>
                    </button>
                    <button
                        onClick={() => handleMobileNavClick('entry')}
                        className={`${mobileNavButtonClasses} ${activePage === 'entry' ? activeNavButtonClasses : inactiveNavButtonClasses}`}
                    >
                        Data Entry
                    </button>
                    <button 
                        onClick={() => handleMobileNavClick('dashboard')}
                        className={`${mobileNavButtonClasses} ${activePage === 'dashboard' ? activeNavButtonClasses : inactiveNavButtonClasses}`}
                    >
                        Dashboard
                    </button>
                    {userRole === 'admin' && (
                    <button 
                        onClick={() => handleMobileNavClick('summary')}
                        className={`${mobileNavButtonClasses} ${activePage === 'summary' ? activeNavButtonClasses : inactiveNavButtonClasses}`}
                    >
                        Summary
                    </button>
                    )}
                </nav>
            </div>
        )}
      </header>
      <main className="flex-1 overflow-auto bg-gray-900 custom-scrollbar">
        {renderContent()}
      </main>
      {editingRecord && (
        <EditRecordModal
          record={editingRecord}
          onSave={updateRecord}
          onCancel={() => setEditingRecord(null)}
        />
      )}
    </div>
  );
};

export default App;
