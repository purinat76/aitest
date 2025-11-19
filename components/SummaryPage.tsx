import React, { useMemo, useState } from 'react';
import { DataRecord } from '../types';
import { ChartBarIcon, UsersIcon, DocumentDuplicateIcon, ChevronDownIcon, ChevronUpIcon } from './icons';

interface SummaryPageProps {
    records: DataRecord[];
}

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon }) => (
    <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700 flex items-center space-x-4">
        <div className="p-3 bg-gray-700/50 rounded-lg">
            {icon}
        </div>
        <div>
            <p className="text-sm text-gray-400 font-medium">{title}</p>
            <p className="text-3xl font-bold text-white">{value}</p>
        </div>
    </div>
);

interface BarChartProps {
    title: string;
    data: { [key: string]: number };
}

const BarChart: React.FC<BarChartProps> = ({ title, data }) => {
    // FIX: Explicitly cast sorting values to number to resolve 'unknown' type error from Object.entries.
    const sortedData = useMemo(() => Object.entries(data).sort(([, a], [, b]) => (b as number) - (a as number)), [data]);
    // FIX: Cast Object.values result to number[] to resolve 'unknown' type error with spread operator.
    const maxValue = useMemo(() => Math.max(...(Object.values(data) as number[]), 1), [data]);

    return (
        <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700 h-full">
            <h3 className="text-lg font-bold mb-4 text-indigo-400">{title}</h3>
            <div className="space-y-3">
                {sortedData.length > 0 ? sortedData.map(([label, value]) => (
                    <div key={label} className="grid grid-cols-4 gap-2 items-center">
                        <div className="text-sm text-gray-300 truncate col-span-1">{label}</div>
                        <div className="col-span-3 flex items-center">
                            <div 
                                className="bg-gradient-to-r from-indigo-500 to-purple-500 h-6 rounded-sm"
                                style={{ width: `${((value as number) / maxValue) * 100}%` }}
                            ></div>
                            <span className="ml-2 text-sm font-semibold text-white">{value as number}</span>
                        </div>
                    </div>
                )) : <p className="text-sm text-gray-500">No data for this period.</p>}
            </div>
        </div>
    );
};


export const SummaryPage: React.FC<SummaryPageProps> = ({ records }) => {

    const summaryStats = useMemo(() => {
        const totalRecords = records.length;
        const uniqueResponders = new Set(records.map(r => r.responder)).size;
        const uniqueAskers = new Set(records.map(r => r.asker)).size;
        return { totalRecords, uniqueResponders, uniqueAskers };
    }, [records]);

    const responderData = useMemo(() => {
        return records.reduce((acc, record) => {
            acc[record.responder] = (acc[record.responder] || 0) + 1;
            return acc;
        }, {} as { [key: string]: number });
    }, [records]);

    const askerData = useMemo(() => {
        return records.reduce((acc, record) => {
            acc[record.asker] = (acc[record.asker] || 0) + 1;
            return acc;
        }, {} as { [key: string]: number });
    }, [records]);
    
    const monthlyData = useMemo(() => {
        const groupedByMonth: { [key: string]: DataRecord[] } = {};

        records.forEach(record => {
            const monthKey = record.timestamp.toISOString().slice(0, 7); // "YYYY-MM"
            if (!groupedByMonth[monthKey]) {
                groupedByMonth[monthKey] = [];
            }
            groupedByMonth[monthKey].push(record);
        });

        return Object.entries(groupedByMonth)
            .map(([monthKey, monthRecords]) => {
                const [year, monthNum] = monthKey.split('-');
                const date = new Date(parseInt(year), parseInt(monthNum) - 1);
                const monthLabel = date.toLocaleString('default', { month: 'long', year: 'numeric' });
                
                const responderContributions = monthRecords.reduce((acc, record) => {
                    acc[record.responder] = (acc[record.responder] || 0) + 1;
                    return acc;
                }, {} as { [key: string]: number });

                const askerContributions = monthRecords.reduce((acc, record) => {
                    acc[record.asker] = (acc[record.asker] || 0) + 1;
                    return acc;
                }, {} as { [key: string]: number });

                const questionTypeContributions = monthRecords.reduce((acc, record) => {
                    acc[record.questionType] = (acc[record.questionType] || 0) + 1;
                    return acc;
                }, {} as { [key: string]: number });

                return {
                    monthKey,
                    monthLabel,
                    totalRecords: monthRecords.length,
                    uniqueResponders: new Set(monthRecords.map(r => r.responder)).size,
                    uniqueAskers: new Set(monthRecords.map(r => r.asker)).size,
                    responderContributions,
                    askerContributions,
                    questionTypeContributions,
                };
            })
            .sort((a, b) => b.monthKey.localeCompare(a.monthKey)); // Sort descending by YYYY-MM
    }, [records]);

    const [expandedMonth, setExpandedMonth] = useState<string | null>(monthlyData.length > 0 ? monthlyData[0].monthKey : null);

    const toggleMonth = (monthKey: string) => {
        setExpandedMonth(prev => (prev === monthKey ? null : monthKey));
    };


    return (
        <div className="h-full p-4 md:p-6 space-y-6 custom-scrollbar overflow-y-auto">
            <h2 className="text-3xl font-bold text-white">Data Summary</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                    title="Total Records" 
                    value={summaryStats.totalRecords}
                    icon={<DocumentDuplicateIcon className="w-6 h-6 text-indigo-400"/>}
                />
                 <StatCard 
                    title="Unique Responders" 
                    value={summaryStats.uniqueResponders}
                    icon={<UsersIcon className="w-6 h-6 text-green-400"/>}
                />
                 <StatCard 
                    title="Unique Askers" 
                    value={summaryStats.uniqueAskers}
                    icon={<UsersIcon className="w-6 h-6 text-yellow-400"/>}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <BarChart title="Contributions by Responder" data={responderData} />
                 <BarChart title="Questions by Asker" data={askerData} />
            </div>

            <div className="space-y-4">
                <h2 className="text-2xl font-bold text-white mt-8">Monthly Breakdown</h2>
                 {monthlyData.length === 0 && <p className="text-gray-500">No data available to generate a monthly breakdown.</p>}
                {monthlyData.map(({ monthKey, monthLabel, totalRecords, uniqueResponders, uniqueAskers, responderContributions, askerContributions, questionTypeContributions }) => (
                    <div key={monthKey} className="bg-gray-800 rounded-xl shadow-lg border border-gray-700 overflow-hidden">
                        <button
                            onClick={() => toggleMonth(monthKey)}
                            className="w-full flex justify-between items-center p-4 text-left font-semibold text-lg hover:bg-gray-700/50 transition-colors"
                        >
                            <span>{monthLabel}</span>
                            {expandedMonth === monthKey ? <ChevronUpIcon className="w-6 h-6" /> : <ChevronDownIcon className="w-6 h-6" />}
                        </button>
                        {expandedMonth === monthKey && (
                            <div className="p-6 bg-gray-800/50 border-t border-gray-700 space-y-8">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
                                     <div>
                                        <p className="text-sm text-gray-400 font-medium">Total Records</p>
                                        <p className="text-4xl font-bold text-white">{totalRecords}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-400 font-medium">Unique Responders</p>
                                        <p className="text-4xl font-bold text-green-400">{uniqueResponders}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-400 font-medium">Unique Askers</p>
                                        <p className="text-4xl font-bold text-yellow-400">{uniqueAskers}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                    <BarChart title="Contributions by Responder" data={responderContributions} />
                                    <BarChart title="Contributions by Asker" data={askerContributions} />
                                    <BarChart title="Contributions by Question Type" data={questionTypeContributions} />
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

        </div>
    );
};
