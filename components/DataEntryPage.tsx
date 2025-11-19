

import React, { useState, useCallback } from 'react';
import { DataRecord } from '../types';
import useTranscription from '../hooks/useTranscription';
import { MicrophoneIcon, StopIcon, ChevronDownIcon } from './icons';

interface DataEntryPageProps {
    addRecord: (record: Omit<DataRecord, 'id' | 'timestamp' | 'verified'>) => void;
}

const initialFormState: Omit<DataRecord, 'id' | 'duration' | 'timestamp' | 'verified'> = {
    question: '',
    questionType: 'Drug information',
    answer: '',
    responder: '',
    asker: 'Doctor',
    reference: 'iMed',
};

type FormField = keyof typeof initialFormState;

export const DataEntryPage: React.FC<DataEntryPageProps> = ({ addRecord }) => {
    const [formData, setFormData] = useState(initialFormState);
    const [internetUrl, setInternetUrl] = useState('');
    const [otherReference, setOtherReference] = useState('');
    const [durationValue, setDurationValue] = useState('');
    const [durationUnit, setDurationUnit] = useState('minutes');
    const [activeField, setActiveField] = useState<FormField | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    
    const handleTranscriptUpdate = useCallback((transcript: string) => {
        if (activeField) {
            setFormData(prev => ({ ...prev, [activeField]: transcript }));
        }
    }, [activeField]);

    // Prefer browser native SpeechRecognition for Thai (th-TH) when available; falls back to Google Live API
    const { isRecording, start, stop, error: transcriptionError } = useTranscription(handleTranscriptUpdate, { language: 'th-TH', preferBrowserSpeechAPI: true });

    const handleMicClick = (field: FormField) => {
        if (isRecording) {
            stop();
            if (activeField === field) {
                setActiveField(null);
            } else {
                setActiveField(field);
                start();
            }
        } else {
            setActiveField(field);
            setFormData(prev => ({ ...prev, [field]: '' })); // Clear field on new recording
            start();
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === 'reference') {
            if (value !== 'Internet') {
                setInternetUrl('');
            }
            if (value !== 'Others') {
                setOtherReference('');
            }
        }
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        
        const textFields = { ...formData };
        const allTextFieldsFilled = Object.values(textFields).every(val => typeof val === 'string' && val.trim() !== '');

        let isReferenceValid = false;
        let finalReferenceValue = formData.reference;

        if (formData.reference === 'Internet') {
            if (internetUrl.trim() !== '') {
                try {
                    new URL(internetUrl); // Validate URL format
                    isReferenceValid = true;
                    finalReferenceValue = internetUrl;
                } catch (_) {
                    setFormError('Please enter a valid URL.');
                    return;
                }
            }
        } else if (formData.reference === 'Others') {
            if (otherReference.trim() !== '') {
                isReferenceValid = true;
                finalReferenceValue = otherReference;
            }
        } else {
            isReferenceValid = true;
        }

        const durationNumber = parseFloat(durationValue);
        const isDurationValid = !isNaN(durationNumber) && durationNumber > 0;

        if (!allTextFieldsFilled || !isReferenceValid || !isDurationValid) {
            let errorMsg = 'All fields are required. ';
            if (formData.reference === 'Internet' && internetUrl.trim() === '') {
                errorMsg += 'If "Internet" is selected, a URL must be provided. ';
            }
            if (formData.reference === 'Others' && otherReference.trim() === '') {
                errorMsg += 'If "Others" is selected, a reference must be provided. ';
            }
            if (!isDurationValid) {
                errorMsg += 'Please enter a valid, positive number for the duration.';
            }
            setFormError(errorMsg.trim());
            return;
        }
        
        const unitLabel = durationNumber === 1 ? durationUnit.slice(0, -1) : durationUnit;
        const finalDuration = `${durationValue} ${unitLabel}`;
        
        addRecord({ ...formData, reference: finalReferenceValue, duration: finalDuration });
        
        setFormData(initialFormState);
        setInternetUrl('');
        setOtherReference('');
        setDurationValue('');
        setDurationUnit('minutes');
    };

    const formFields: { key: FormField; label: string; type?: 'text' | 'select'; options?: string[] }[] = [
        { key: 'question', label: 'Question', type: 'text' },
        { key: 'questionType', label: 'Question Type', type: 'select', options: ['Drug information', 'Availability/Price', 'Drug interaction/Compatibility', 'Herbals', 'Vaccine', 'Others'] },
        { key: 'answer', label: 'Answer', type: 'text' },
        { key: 'responder', label: 'Responder', type: 'text' },
        { key: 'asker', label: 'Asker', type: 'select', options: ['Doctor', 'Nurse', 'Patient', 'Others'] },
        { key: 'reference', label: 'Reference', type: 'select', options: ['iMed', 'Lexicomp', 'Micromedex', 'Mims', 'Internet', 'Leaflet', 'Internal File', 'Others'] },
    ];

    const voiceEnabledFields: FormField[] = ['question', 'answer'];

    return (
        <div className="h-full p-4 md:p-6 bg-gray-900 text-white">
            <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700 max-w-4xl mx-auto">
                <h2 className="text-2xl font-bold mb-4 text-indigo-400">Data Entry Form</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {formFields.map(({ key, label, type = 'text', options }) => (
                            <div key={key} className="relative">
                                {type === 'select' && options ? (
                                    <>
                                        <label htmlFor={key} className="text-xs text-gray-400 mb-1 block">{label}</label>
                                        <select
                                            name={key}
                                            id={key}
                                            value={formData[key]}
                                            onChange={handleInputChange}
                                            className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition appearance-none pr-10"
                                        >
                                            {options.map(option => (
                                                <option key={option} value={option} className="bg-gray-800 text-white">{option}</option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 top-6 flex items-center px-2 pointer-events-none">
                                            <ChevronDownIcon className="w-5 h-5 text-gray-400"/>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <label htmlFor={key} className="text-xs text-gray-400 mb-1 block">
                                            {label}
                                            {key === 'responder' && <span className="text-gray-500 ml-1">(Staff ID)</span>}
                                        </label>
                                        <input
                                            type="text"
                                            name={key}
                                            id={key}
                                            placeholder={key === 'responder' ? 'Enter Staff ID' : label}
                                            value={formData[key as FormField]}
                                            onChange={handleInputChange}
                                            className={`w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${
                                                voiceEnabledFields.includes(key) ? 'pr-12' : ''
                                            }`}
                                        />
                                    </>
                                )}
                                {voiceEnabledFields.includes(key) && (
                                    <button
                                        type="button"
                                        onClick={() => handleMicClick(key)}
                                        className={`absolute inset-y-0 right-0 top-6 flex items-center px-3 rounded-r-lg transition-colors duration-200 ${
                                            isRecording && activeField === key ? 'text-red-500 bg-gray-600 animate-pulse' : 'text-gray-400 hover:text-white'
                                        }`}
                                    >
                                        {isRecording && activeField === key ? <StopIcon className="w-5 h-5"/> : <MicrophoneIcon className="w-5 h-5"/>}
                                    </button>
                                )}
                            </div>
                        ))}
                        <div className="flex items-end space-x-2">
                             <div className="flex-grow">
                                <label htmlFor="durationValue" className="text-xs text-gray-400 mb-1 block">Duration</label>
                                <input
                                    type="number"
                                    name="durationValue"
                                    id="durationValue"
                                    placeholder="e.g., 15"
                                    value={durationValue}
                                    onChange={(e) => setDurationValue(e.target.value)}
                                    min="1"
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                />
                             </div>
                             <div className="relative">
                                <select
                                    name="durationUnit"
                                    id="durationUnit"
                                    value={durationUnit}
                                    onChange={(e) => setDurationUnit(e.target.value)}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition appearance-none pr-10"
                                >
                                    <option value="seconds">Seconds</option>
                                    <option value="minutes">Minutes</option>
                                    <option value="hours">Hours</option>
                                </select>
                                <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                                     <ChevronDownIcon className="w-5 h-5 text-gray-400"/>
                                 </div>
                             </div>
                        </div>
                         {formData.reference === 'Internet' && (
                            <div className="relative md:col-span-2 lg:col-span-1">
                                <label htmlFor="internetUrl" className="text-xs text-gray-400 mb-1 block">URL</label>
                                <input
                                    type="url"
                                    name="internetUrl"
                                    id="internetUrl"
                                    placeholder="https://example.com"
                                    value={internetUrl}
                                    onChange={(e) => setInternetUrl(e.target.value)}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                />
                            </div>
                        )}
                        {formData.reference === 'Others' && (
                            <div className="relative md:col-span-2 lg:col-span-1">
                                <label htmlFor="otherReference" className="text-xs text-gray-400 mb-1 block">Reference Details</label>
                                <input
                                    type="text"
                                    name="otherReference"
                                    id="otherReference"
                                    placeholder="Enter reference details"
                                    value={otherReference}
                                    onChange={(e) => setOtherReference(e.target.value)}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                />
                            </div>
                        )}
                    </div>
                    {formError && <p className="text-red-400 text-sm mt-2">{formError}</p>}
                    {transcriptionError && <p className="text-red-400 text-sm mt-2">{transcriptionError}</p>}
                    <button 
                        type="submit" 
                        className="w-full md:w-auto bg-indigo-600 px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-wait transition-colors duration-200"
                    >
                        Add Record
                    </button>
                </form>
            </div>
        </div>
    );
};
