
import React, { useState, useMemo } from 'react';
import { DataRecord } from '../types';
import { SearchIcon, ChevronDownIcon, TrashIcon, VerifiedIcon, PencilIcon } from './icons';

interface DataDashboardProps {
    records: DataRecord[];
    deleteRecord: (id: string) => void;
    userRole: 'user' | 'admin';
    toggleVerifiedStatus: (id: string) => void;
    onEdit: (record: DataRecord) => void;
}

export const DataDashboard: React.FC<DataDashboardProps> = ({ records, deleteRecord, userRole, toggleVerifiedStatus, onEdit }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedMonth, setSelectedMonth] = useState('');
    const [recordToDelete, setRecordToDelete] = useState<DataRecord | null>(null);

    const monthOptions = useMemo(() => {
        const monthSet = new Set<string>();
        records.forEach(record => {
            if (record.timestamp) {
                const month = record.timestamp.toISOString().slice(0, 7); // YYYY-MM
                monthSet.add(month);
            }
        });
        
        return Array.from(monthSet).map(month => {
            const [year, monthNum] = month.split('-');
            const date = new Date(parseInt(year), parseInt(monthNum) - 1);
            return {
                value: month,
                label: date.toLocaleString('default', { month: 'long', year: 'numeric' })
            };
        }).sort((a, b) => b.value.localeCompare(a.value));
    }, [records]);

    const filteredRecords = useMemo(() => {
        let filtered = records;

        if (selectedMonth) {
            filtered = filtered.filter(record => 
                record.timestamp && record.timestamp.toISOString().startsWith(selectedMonth)
            );
        }

        if (searchTerm) {
            filtered = filtered.filter(record =>
                Object.values(record).some(value => {
                    if (value instanceof Date) {
                        return value.toLocaleString().toLowerCase().includes(searchTerm.toLowerCase());
                    }
                    if (typeof value === 'boolean') { // Allow searching for "verified"
                        return (value ? 'verified' : 'unverified').includes(searchTerm.toLowerCase());
                    }
                    return typeof value === 'string' && value.toLowerCase().includes(searchTerm.toLowerCase());
                })
            );
        }
        
        return filtered;
    }, [records, searchTerm, selectedMonth]);
    
    const displayFields = [
        { key: 'questionType' as const, label: 'Question Type' },
        { key: 'question' as const, label: 'Question' },
        { key: 'answer' as const, label: 'Answer' },
        { key: 'responder' as const, label: 'Responder' },
        { key: 'asker' as const, label: 'Asker' },
        { key: 'reference' as const, label: 'Reference' },
        { key: 'duration' as const, label: 'Duration' },
        { key: 'timestamp' as const, label: 'Timestamp' },
    ];

    const handleDeleteClick = (record: DataRecord) => {
        setRecordToDelete(record);
    };

    const confirmDelete = () => {
        if (recordToDelete) {
            deleteRecord(recordToDelete.id);
            setRecordToDelete(null);
        }
    };

    const cancelDelete = () => {
        setRecordToDelete(null);
    };


    return (
        <div className="h-full flex flex-col p-4 md:p-6 bg-gray-900 text-white overflow-hidden">
            <div className="flex-1 bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700 flex flex-col overflow-hidden">
                <h2 className="text-2xl font-bold mb-4 text-indigo-400">Dashboard</h2>
                <div className="flex flex-col md:flex-row gap-4 mb-4">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            placeholder="Search records..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 pl-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                        />
                        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <SearchIcon className="w-5 h-5 text-gray-400"/>
                        </div>
                    </div>
                    <div className="relative">
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="w-full md:w-auto bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition appearance-none pr-10"
                        >
                            <option value="">All Months</option>
                            {monthOptions.map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                            <ChevronDownIcon className="w-5 h-5 text-gray-400"/>
                        </div>
                    </div>
                </div>
                <div className="flex-1 overflow-auto custom-scrollbar">
                    <table className="w-full text-left table-auto">
                        <thead className="sticky top-0 bg-gray-700/80 backdrop-blur-sm">
                            <tr>
                                {displayFields.map(({label}) => <th key={label} className="p-3 font-semibold tracking-wider">{label}</th>)}
                                <th className="p-3 font-semibold tracking-wider text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRecords.length > 0 ? (
                                filteredRecords.map(record => (
                                    <tr key={record.id} className="border-b border-gray-700 hover:bg-gray-700/50 transition-colors duration-200">
                                        {/* FIX: Refactored cell rendering to fix type errors. Dates are now properly formatted, and the icon title prop is correctly handled. */}
                                        {displayFields.map(({key}) => 
                                            <td key={key} className="p-3 text-sm text-gray-300 align-top break-all">
                                                {key === 'question' ? (
                                                    <div className="flex items-center gap-2">
                                                        <span>{record[key]}</span>
                                                        {record.verified && <span title="Verified"><VerifiedIcon className="w-5 h-5 text-green-400 flex-shrink-0" /></span>}
                                                    </div>
                                                ) : (
                                                    record[key] instanceof Date
                                                        ? record[key].toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
                                                        : record[key]
                                                )}
                                            </td>
                                        )}
                                        <td className="p-3 text-sm text-gray-300 align-top text-right">
                                            {userRole === 'admin' && (
                                                <div className="flex items-center justify-end space-x-2">
                                                    <button
                                                        onClick={() => onEdit(record)}
                                                        className="text-gray-400 hover:text-blue-400 transition-colors"
                                                        title="Edit Record"
                                                        aria-label={`Edit record for "${record.question}"`}
                                                    >
                                                        <PencilIcon className="w-5 h-5" />
                                                    </button>
                                                     <button
                                                        onClick={() => toggleVerifiedStatus(record.id)}
                                                        className={`transition-colors ${record.verified ? 'text-green-400 hover:text-green-300' : 'text-gray-500 hover:text-green-400'}`}
                                                        title={record.verified ? 'Mark as Unverified' : 'Mark as Verified'}
                                                        aria-label={record.verified ? 'Mark as unverified' : 'Mark as verified'}
                                                    >
                                                        <VerifiedIcon className="w-5 h-5" />
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDeleteClick(record)} 
                                                        className="text-gray-400 hover:text-red-500 transition-colors"
                                                        aria-label={`Delete record for "${record.question}"`}
                                                    >
                                                        <TrashIcon className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={displayFields.length + 1} className="text-center p-6 text-gray-500">
                                        {records.length === 0 ? "No data added yet." : "No records match your search."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
            {recordToDelete && (
                <div 
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
                    aria-modal="true"
                    role="dialog"
                >
                    <div className="bg-gray-800 rounded-xl shadow-2xl p-6 border border-gray-700 max-w-sm w-full mx-4">
                        <h3 className="text-lg font-bold text-white mb-2">Confirm Deletion</h3>
                        <p className="text-gray-300 mb-6">Are you sure you want to delete this record? This action cannot be undone.</p>
                        <p className="text-sm bg-gray-900/50 p-3 rounded-md border border-gray-600 text-gray-400 truncate mb-6">
                            <strong>Question:</strong> {recordToDelete.question}
                        </p>
                        <div className="flex justify-end space-x-4">
                            <button
                                onClick={cancelDelete}
                                className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-gray-600 hover:bg-gray-500 text-white"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-red-600 hover:bg-red-700 text-white"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
