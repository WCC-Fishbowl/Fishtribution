'use client';

import { ArrowLeftIcon } from '@heroicons/react/24/outline';

import { useRouter } from 'next/navigation';

import React, { useEffect, useRef, useState } from 'react';

import Button from "../../components/Button";
import TextArea from "../../components/TextArea";
import DropdownSelect from "../../components/DropdownSelect";
import DateTimeSelect from "../../components/DateTimeSelect";
import CatchPhotoScroller from "../../components/CatchPhotoScroller";
import Link from 'next/link';
import NumberInput from '../../components/NumberInput';
import ImageInput from '@/components/ImageInput';
import { FishTaxon, FishTaxa } from '@/types/FishTaxon';
import { Point } from 'geojson';
import MapSelectPopover from '@/components/MapSelectPopover';
import type { CatchSubmission } from '@/types/Catch';
import { createCatch } from '@/actions/catch';

type LoadStatus = 'loading' | 'ready' | 'error'

type ClassificationResult = {
    classId: number;
    probability: number;
}

export default function LogCatchClient() {
    const router = useRouter();

    const [mapSelectPopoverOpen, setMapSelectPopoverOpen] = useState(false);
    const [selectedTaxon, setSelectedTaxon] = useState<FishTaxon | null>(null);
    const [selectedLocation, setSelectedLocation] = useState<Point | null>(null);
    const [length, setLength] = useState<number | null>(null);
    const [weight, setWeight] = useState<number | null>(null);
    const [baitOrLure, setBaitOrLure] = useState<string | null>(null);
    const [caughtAt, setCaughtAt] = useState<string>('');
    const [notes, setNotes] = useState<string | null>(null);
    const [photos, setPhotos] = useState<{ id: string, file: File }[]>([]);
    const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
    
    const savingRef = useRef(false);
    const pendingCatchId = useRef<string>(null);
    const savedPhotoIds = useRef(new Set<string>());
    const [saving, setSaving] = useState(false);
    const [savedCatchId, setSavedCatchId] = useState<string | null>(null);
    const [submissionErrMsg, setSubmissionErrMsg] = useState<string | null>(null);
    const [taxonErr, setTaxonErr] = useState<boolean>(false);
    const [caughtAtErr, setCaughtAtErr] = useState<boolean>(false);
    
    const workerRef = useRef<Worker | null>(null);
    const nextId = useRef(0);
    const [modelLoadStatus, setModelLoadStatus] = useState<LoadStatus>('loading');
    const [running, setRunning] = useState(false);
    const [result, setResult] = useState<Float32Array | null>(null);
    const [classificationResult, setClassificationResult] = useState<ClassificationResult | null>(null);
    const [aiSelectedTaxon, setAiSelectedTaxon] = useState<FishTaxon | null>(null);
    const [aiSelected, setAiSelected] = useState<FishTaxon | null>(null);
    const [aiError, setAiError] = useState<string | null>(null);  // Error message when AI fails

    useEffect(() => {
        const worker = new Worker(
            new URL('./litert.worker.ts', import.meta.url),
            {type: 'module'});
        workerRef.current = worker;

        worker.onmessage = (e) => {
            const msg = e.data;
            if (msg.type === 'ready') setModelLoadStatus('ready');
            else if (msg.type === 'result') {
                console.log("AI Classification:", JSON.stringify(msg));
                console.log(`[Internal] Class ID: ${msg.output}, Confidence: ${msg.probability.toFixed(4)}`);
                setResult(msg.output); 
                setClassificationResult({ 
                    classId: msg.output as number, 
                    probability: msg.probability 
                });
                
                // Store AI's top prediction from FishTaxa map separately
                if (typeof msg.output === 'number' && msg.output >= 0 && msg.output < FishTaxa.size) {
                    const aiSelected = FishTaxa.get(msg.output);
                    if (aiSelected) {
                        console.log("AI suggesting fish:", aiSelected.common_name, "(", aiSelected.scientific_name, ")");
                        setAiSelected(aiSelected); // Store AI suggestion separately
                        setAiSelectedTaxon(aiSelected);
                    } else {
                        console.warn("AI prediction class ID", msg.output, "not found in FishTaxa map");
                        setSubmissionErrMsg("AI identified a fish but the species is not in our database");
                    }
                } else {
                    console.error("Invalid AI classification output:", msg.output);
                }
            }
            // Handle error case - AI failed to identify with sufficient confidence
            else if (msg.type === 'error') {
                console.warn("AI Error:", msg.message || "AI could not identify the fish");
                setAiError(msg.message || "The model's confidence was too low. It could not successfully identify a fish for you.");
                setSelectedTaxon(null);  // Clear any previous AI selection
            }
            setRunning(false); 
        };

        worker.postMessage({ type: 'init', modelUrl: '/models/best_w8a32.tflite' });

        return () => worker.terminate();
    }, []);

    async function handleRun() {
        // Check if we have any photos, and that one is selected
        if (photos.length === 0 || !selectedPhoto || !workerRef.current) return;
        const selectedIndex = photos.findIndex(p => p.id === selectedPhoto);
        if (selectedIndex < 0 || !photos[selectedIndex].file) return;
        
        // Always reset running state and clear previous results before starting new inference
        setRunning(true);
        setResult(null);
        setClassificationResult(null);
        setAiSelected(null);       // Clear AI suggestion from previous run
        setSelectedTaxon(null);    // Keep AI suggestion separate, don't auto-apply
        setCaughtAtErr(false);     // Reset date/time error
        setTaxonErr(false);        // Reset taxon validation
        console.log("Beginning run...")
        const bitmap = await createImageBitmap(photos[selectedIndex].file); // use the selected photo
        workerRef.current.postMessage(
            { type: 'run', id: nextId.current++, bitmap },
            [bitmap] // transfer ownership, no copy
        );
    }

    return (
        <div className="flex flex-col pt-6 pb-8 px-6 font-sans">
            {/* Header */}
            <header className="flex items-center justify-between">
                <button
                    type="button"
                    aria-label="Back"
                    className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
                    onClick={() => router.back()}
                >
                    <ArrowLeftIcon className="h-full w-full"/>
                </button>

                <h1 className="font-title text-2xl font-bold">Log Catch</h1>

                <Link href="/profile" aria-label="Profile" className="h-9 w-9 rounded-full border border-red-300 p-0.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/betta.jpg" alt="" className="h-full w-full rounded-full object-cover" />
                </Link>
            </header>

            <div className="my-4 border-b border-zinc-200" />

            <form onSubmit={async (event: React.SubmitEvent<HTMLFormElement>) => {
                event.preventDefault();
                if (savingRef.current) return;

                const date = new Date(caughtAt);
                const validDate = Number.isFinite(date.getTime());
                setTaxonErr(!selectedTaxon);
                setCaughtAtErr(!validDate);
                if (!selectedTaxon || !validDate) {
                    setSubmissionErrMsg(!selectedTaxon ? 'Identification Required' : 'Date & Time Required');
                    return;
                }

                savingRef.current = true;
                setSaving(true);
                setSubmissionErrMsg(null);
                let catchId = savedCatchId;
                try {
                    if (!catchId) {
                        pendingCatchId.current ??= crypto.randomUUID();
                        catchId = await createCatch({
                            catch_id: pendingCatchId.current,
                            taxon_id: selectedTaxon.taxon_id,
                            pos: selectedLocation,
                            length_cm: length,
                            weight_kg: weight,
                            bait_or_lure: baitOrLure,
                            notes,
                            caught_at: date,
                        } satisfies CatchSubmission);
                        setSavedCatchId(catchId);
                    }

                    for (const photo of photos) {
                        if (savedPhotoIds.current.has(photo.id)) continue;
                        const formData = new FormData();
                        formData.set('file', photo.file);
                        formData.set('catchId', catchId);
                        formData.set('imageId', photo.id);
                        const response = await fetch('/api/upload', { method: 'POST', body: formData });
                        if (!response.ok) throw new Error('Upload failed.');
                        savedPhotoIds.current.add(photo.id);
                    }

                    router.replace('/home');
                    router.refresh();
                } catch {
                    setSubmissionErrMsg(catchId
                        ? 'Catch saved. Retry to upload the remaining photos.'
                        : 'Could not save the catch. Try again.');
                } finally {
                    setSaving(false);
                    savingRef.current = false;
                }
            }}>
                <fieldset disabled={saving || Boolean(savedCatchId)}>
                <CatchPhotoScroller
                    className="my-4 justify-center"
                    editPhotos={photos}
                    setEditPhotos={setPhotos}
                    selectedPhoto={selectedPhoto}
                    setSelectedPhoto={setSelectedPhoto}
                />
                <div className="flex items-center justify-center gap-24">
                    <ImageInput
                        source="camera"
                        setPhotos={setPhotos}
                        selectedPhoto={selectedPhoto}
                        setSelectedPhoto={setSelectedPhoto}
                    />
                    <ImageInput
                        source="gallery"
                        setPhotos={setPhotos}
                        selectedPhoto={selectedPhoto}
                        setSelectedPhoto={setSelectedPhoto}
                    />
                </div>
                <div className="my-4 w-full border-t border-gray-300"/>
                <h3 className="font-title text font-medium">
                    Identification
                </h3>
                <div className="flex items-center gap-4">
                    <Button fullWidth
                        size="lg"
                        className="flex-1 text-purple-600 hover:text-purple-700"
                        onClick={handleRun}
                        disabled={modelLoadStatus !== 'ready' || running}
                        isError={taxonErr ? true : false}
                    >
                        {running ? 'Identifying...' : "Identify"}
                    </Button>

                    <DropdownSelect
                        style={{ flex: '0 0 60%' }}
                        onChange={(e) => {
                            const index = parseInt(e.target.value);
                            if (!isNaN(index)) {
                                const fish = FishTaxa.get(index);
                                if (fish) {
                                    setSelectedTaxon(fish);
                                    // Do NOT clear AI suggestion - it should persist for user to see both
                                }
                            }
                        }}
                    >
                        <option value="">Select a species</option>
                        {[...FishTaxa.entries()]
                            .sort(([, a], [, b]) => a.common_name.localeCompare(b.common_name))
                            .map(([index, fish]) => (
                                <option key={index} value={index}>{fish.common_name}</option>
                            ))}
                    </DropdownSelect>

                </div>

                {/* AI Results - Combined Confidence and User Selection */}
                {classificationResult ? (
                    <div className="mt-4 p-5 bg-white border-2 border-green-300 rounded-lg shadow-sm">
                        <h3 className="font-title text-lg font-bold mb-3">
                            AI Classification
                        </h3>

                        {/* AI Suggestion - shows when AI has a valid prediction in database */}
                        {aiSelectedTaxon ? (
                            <div className="space-y-3">
                                {/* Autoselected Species */}
                                {aiSelected ? (
                                    <div className="pl-4 border-l-4 border-green-400 bg-green-50 rounded p-3">
                                        <h3 className="font-title text font-bold mb-2 flex items-center gap-2">
                                            <span className="text-green-700">AI Suggestion</span>
                                            <span className="ml-auto inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                                {Math.round(classificationResult.probability * 100)}% confidence
                                            </span>
                                        </h3>
                                        <p className="text-sm font-medium text-gray-800">
                                            {aiSelected.common_name}
                                        </p>
                                        <p className="font-mono text-xs text-gray-600 mt-1">
                                            <em>{aiSelected.scientific_name}</em>
                                        </p>

                                        {/* Accept Suggestion Button */}
                                        <div className="flex items-center justify-between pt-2 border-t border-green-200/60">
                                            <Button
                                                size="sm"
                                                variant="primary"
                                                disabled={!aiSelectedTaxon || selectedTaxon === aiSelectedTaxon}
                                                className={`bg-green-700 hover:bg-green-800 text-white text-sm font-medium shadow-sm ${!aiSelectedTaxon || selectedTaxon === aiSelectedTaxon ? 'cursor-default' : ''}`}
                                                onClick={() => {
                                                    if (aiSelectedTaxon) {
                                                        setSelectedTaxon(aiSelectedTaxon);
                                                        console.log("AI suggestion accepted:", aiSelectedTaxon.common_name);
                                                    }
                                                }}
                                            >
                                                {(selectedTaxon === aiSelectedTaxon) && <span className="inline-flex items-center gap-1"><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg> <span>Suggestion Accepted</span></span>}
                                                {!aiSelectedTaxon || selectedTaxon !== aiSelectedTaxon ? <>Accept Suggestion</> : null}
                                            </Button>
                                        </div>

                                        {/* Hint text */}
                                        <p className="text-xs italic text-gray-500 pl-4 mt-2 border-l-4 border-gray-300">
                                            Need a different species? Select it from the dropdown above.
                                        </p>

                                    </div>
                                ) : (
                                    // Error: Fish not in database
                                    <div className="pl-4 border-l-4 border-red-400 bg-red-50 rounded p-3">
                                        <p className="text-sm font-medium text-red-800">
                                            <strong>AI Error:</strong> The AI identified a fish but couldn&apos;t find its species in our database.
                                        </p>
                                    </div>
                                )}

                            </div>
                        ) : null}

                        {/* User Override - shows when user manually selected a different fish */}
                        {selectedTaxon && selectedTaxon !== aiSelectedTaxon ? (
                            <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-400 rounded-lg shadow-sm">
                                <h3 className="font-title text font-bold mb-2 flex items-center gap-2">
                                    <span className="text-blue-700">Your Selection</span>
                                    <span className="ml-auto inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                        Manual Override
                                    </span>
                                </h3>
                                <div>
                                    <p className="text-sm font-medium text-blue-800">
                                        {selectedTaxon.common_name}
                                    </p>
                                    <p className="font-mono text-xs mt-1">{selectedTaxon.scientific_name}</p>
                                </div>
                                <p className="text-xs italic text-blue-700 mt-2 pl-4 border-l-4 border-blue-300">
                                    You&apos;ve selected a different species than what the AI suggested.
                                </p>
                            </div>
                        ) : null}
                    </div>
                ) : aiError ? (
                    // AI Error - Model confidence was too low
                    <div className="mt-4 p-5 bg-red-50 border-2 border-red-300 rounded-lg shadow-sm">
                        <h3 className="font-title text-lg font-bold mb-2 flex items-center gap-2">
                            <span className="text-red-700">AI Identification</span>
                            <span className="ml-auto inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                Confidence too low
                            </span>
                        </h3>
                        <p className="text-sm text-red-800">{aiError}</p>
                        <p className="text-xs italic text-red-700 mt-2 pl-4 border-l-4 border-red-300">
                            Please select a fish manually from the dropdown above.
                        </p>
                    </div>
                ) : null}

                <div className="my-4 w-full border-t border-gray-300" />
                
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <h3 className="font-title text font-medium">
                            Date & Time
                        </h3>
                        <DateTimeSelect
                            fullWidth
                            className="mb-2"
                            value={caughtAt}
                            onChange={(date) => setCaughtAt(date.target.value)}
                            isError={caughtAtErr ? true : false}
                        />
                        <h3 className="font-title text font-medium">
                            Length
                        </h3>
                        <NumberInput
                            name="length"
                            fullWidth
                            className="mb-2"
                            unit="length"
                            step="tenths"
                            value={length ? length : undefined}
                            onChange={(e) => setLength(e.target.value ? parseFloat(e.target.value) : null)}
                        />
                    </div>
                    <div>
                        <h3 className="font-title text font-medium">
                            Location
                        </h3>
                        <Button fullWidth
                            variant="outline"
                            className="mb-2"
                            onClick={() => setMapSelectPopoverOpen(true)}
                            type="button"
                        >{selectedLocation ? `${selectedLocation.coordinates[1].toFixed(4)}°, ${selectedLocation.coordinates[0].toFixed(4)}°` : '-.----, -.----'}</Button>
                        <h3 className="font-title text font-medium">
                            Weight
                        </h3>
                        <NumberInput
                            name="weight"
                            fullWidth
                            className="mb-2"
                            unit="weight"
                            step="hundredths"
                            value={weight ? weight : undefined}
                            onChange={(e) => setWeight(e.target.value ? parseFloat(e.target.value) : null)}
                        />
                    </div>
                {mapSelectPopoverOpen && (
                    <MapSelectPopover 
                        isOpen={mapSelectPopoverOpen}
                        onClose={() => setMapSelectPopoverOpen(false)}
                        selectedLocation={selectedLocation}
                        setSelectedLocation={setSelectedLocation}
                    />
                )}
                </div>

                <h3 className="font-title text font-medium">
                    Bait or Lure
                </h3>
                <DropdownSelect fullWidth
                    name="bait-or-lure"
                    className="mb-2"
                    value={baitOrLure ? baitOrLure : "unknown"}
                    onChange={(e) => setBaitOrLure(e.target.value)}
                >
                    <option value="unknown">None/Unknown</option>
                    <option value="eggs">Eggs/Spawn</option>
                    <option value="fish">Fish</option>
                    <option value="fly">Fly Lure</option>
                    <option value="hard-bait">Hard Bait</option>
                    <option value="insect">Insect/Larva</option>
                    <option value="jig">Jig</option>
                    <option value="processed">Processed Bait</option>
                    <option value="soft-bait">Soft Bait</option>
                    <option value="spinner">Spinner</option>
                    <option value="spoon">Spoon</option>
                    <option value="worm">Worm/Leech</option>
                    <option value="other">Other</option>
                </DropdownSelect>
                <h3 className="font-title text font-medium">
                    Notes
                </h3>
                <TextArea fullWidth
                    rows={5}
                    placeholder="Type here..."
                    name="notes"
                    className="mb-4"
                    value={notes ? notes : ""}
                    onChange={(e) => setNotes(e.target.value ? e.target.value : null)}
                />
                </fieldset>
                {submissionErrMsg && <p role="alert" className="my-2 text-sm text-red-700">{submissionErrMsg}</p>}
                <div className="flex gap-4">
                    <Button
                        className="flex-1"
                        variant="outline"
                        onClick={() => router.back()}
                        type="button"
                    >
                        Cancel
                    </Button>
                    <Button
                        className="flex-1"
                        type="submit"
                        disabled={saving}
                    >
                        {saving ? 'Saving…' : savedCatchId ? 'Retry photo upload' : 'Submit'}
                    </Button>
                </div>
            </form>
        </div>
    )
}
