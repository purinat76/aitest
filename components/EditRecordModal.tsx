import React, { useState, useEffect } from 'react';
import { DataRecord } from '../types';
import { ChevronDownIcon } from './icons';

interface EditRecordModalProps {
    record: DataRecord;
    onSave: (updatedRecord: DataRecord) => void;
    onCancel: () => void;
}

type FormState = Omit<DataRecord, 'id' | 'timestamp' | 'duration' | 'verified'>;

export const EditRecordModal: React.FC<EditRecordModalProps> = ({ record, onSave, onCancel }) => {
    const [formData, setFormData] = useState<FormState>({
        question: '',
        questionType: 'General Inquiry',
        answer: '',
        responder: '',
        asker: 'Doctor',
        reference: 'iMed',
    });
    const [internetUrl, setInternetUrl] = useState('');
    const [durationValue, setDurationValue] = useState('');
    const [durationUnit, setDurationUnit] = useState('minutes');
    const [formError, setFormError] = useState<string | null>(null);

    useEffect(() => {
        if (record) {
            setFormData({
                question: record.question,
                questionType: record.questionType,
                answer: record.answer,
                responder: record.responder,
                asker: record.asker,
                reference: record.reference.startsWith('http') ? 'Internet' : record.reference,
            });

            const durationParts = record.duration.split(' ');
            if (durationParts.length >= 2) {
                setDurationValue(durationParts[0]);
                const unit = durationParts[1].toLowerCase();
                if (unit.startsWith('second')) setDurationUnit('seconds');
                else if (unit.startsWith('minute')) setDurationUnit('minutes');
                else if (unit.startsWith('hour')) setDurationUnit('hours');
                else setDurationUnit('minutes');
            }

            if (record.reference.startsWith('http')) {
                setInternetUrl(record.reference);
            } else {
                setInternetUrl('');
            }
        }
    }, [record]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === 'reference' && value !== 'Internet') {
            setInternetUrl('');
        }
        setFormData(prev => ({ ...prev, [name]: value as any }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const allTextFieldsFilled = Object.values(formData).every(val => typeof val === 'string' && val.trim() !== '');
        let isReferenceValid = false;
        let finalReferenceValue = formData.reference;

        if (formData.reference === 'Internet') {
            if (internetUrl.trim() !== '') {
                try {
                    new URL(internetUrl);
                    isReferenceValid = true;
                    finalReferenceValue = internetUrl;
                } catch (_) {
                    setFormError('Please enter a valid URL.');
                    return;
                }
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
            if (!isDurationValid) {
                errorMsg += 'Please enter a valid, positive number for the duration.';
            }
            setFormError(errorMsg.trim());
            return;
        }
        
        const unitLabel = durationNumber === 1 ? durationUnit.slice(0, -1) : durationUnit;
        const finalDuration = `${durationValue} ${unitLabel}`;
        
        const updatedRecord: DataRecord = {
            ...record,
            ...formData,
            reference: finalReferenceValue,
            duration: finalDuration,
        };
        
        onSave(updatedRecord);
    };

    const formFields: { key: keyof FormState; label: string; type?: 'text' | 'select'; options?: string[] }[] = [
        { key: 'question', label: 'Question', type: 'text' },
        { key: 'questionType', label: 'Question Type', type: 'select', options: ['General Inquiry', 'Medical Advice', 'Procedure Information', 'Administrative', 'Other'] },
        { key: 'answer', label: 'Answer', type: 'text' },
        { key: 'responder', label: 'Responder', type: 'text' },
        { key: 'asker', label: 'Asker', type: 'select', options: ['Doctor', 'Nurse', 'Patient', 'Others'] },
        { key: 'reference', label: 'Reference', type: 'select', options: ['iMed', 'Internet', 'Leaflet', 'Internal File'] },
    ];
    
    return (
        <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            aria-modal="true"
            role="dialog"
            onClick={onCancel}
        >
            <div 
                className="bg-gray-800 rounded-xl shadow-2xl p-6 border border-gray-700 max-w-4xl w-full mx-4 custom-scrollbar overflow-y-auto max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
            >
                <h3 className="text-xl font-bold text-white mb-6">Edit Record</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {formFields.map(({ key, label, type = 'text', options }) => (
                            <div key={key} className="relative">
                                {type === 'select' && options ? (
                                    <>
                                        <label htmlFor={`edit-${key}`} className="text-xs text-gray-400 mb-1 block">{label}</label>
                                        <select
                                            name={key}
                                            id={`edit-${key}`}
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
                                        <label htmlFor={`edit-${key}`} className="text-xs text-gray-400 mb-1 block">{label}</label>
                                        <input
                                            type="text"
                                            name={key}
                                            id={`edit-${key}`}
                                            value={formData[key as keyof FormState]}
                                            onChange={handleInputChange}
                                            className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                        />
                                    </>
                                )}
                            </div>
                        ))}
                        <div className="flex items-end space-x-2">
                             <div className="flex-grow">
                                <label htmlFor="edit-durationValue" className="text-xs text-gray-400 mb-1 block">Duration</label>
                                <input
                                    type="number"
                                    name="durationValue"
                                    id="edit-durationValue"
                                    value={durationValue}
                                    onChange={(e) => setDurationValue(e.target.value)}
                                    min="1"
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                />
                             </div>
                             <div className="relative">
                                <select
                                    name="durationUnit"
                                    id="edit-durationUnit"
                                    value={durationUnit}
                                    onChange={(e) => setDurationUnit(e.target.value)}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition appearance-none pr-10 mt-5"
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
                                <label htmlFor="edit-internetUrl" className="text-xs text-gray-400 mb-1 block">URL</label>
                                <input
                                    type="url"
                                    name="internetUrl"
                                    id="edit-internetUrl"
                                    value={internetUrl}
                                    onChange={(e) => setInternetUrl(e.target.value)}
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                />
                            </div>
                        )}
                    </div>
                    {formError && <p className="text-red-400 text-sm mt-2">{formError}</p>}
                    <div className="flex justify-end space-x-4 pt-4">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-gray-600 hover:bg-gray-500 text-white"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-indigo-600 hover:bg-indigo-700 text-white"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
