'use client';

import { ArrowLeftIcon } from '@heroicons/react/24/outline';

import { useRouter } from 'next/navigation';

import React, { useEffect, useRef, useState } from 'react';

import Button from "../../components/Button";
import TextArea from "../../components/TextArea";
import DropdownSelect from "../../components/DropdownSelect";
import DateTimeSelect from "../../components/DateTimeSelect";
import CatchPhotoScroller from "../../components/CatchPhotoScroller";
import Link from 'next/dist/client/link';
import NumberInput from '../../components/NumberInput';
import ImageInput from '@/components/ImageInput';
import TaxonIDPopover from '@/components/TaxonIDPopover';
import { FishTaxon } from '@/types/FishTaxon';
import { Point } from 'geojson';
import MapSelectPopover from '@/components/MapSelectPopover';
import { Catch } from '@/types/Catch';
import { createCatch } from '@/actions/catch';

type LogCatchClientProps = {
    user_id: string;
}

type LoadStatus = 'loading' | 'ready' | 'error'

export default function LogCatchClient({ user_id }: LogCatchClientProps) {
    const router = useRouter();

    const [taxonPopoverOpen, setTaxonPopoverOpen] = useState(false);
    const [mapSelectPopoverOpen, setMapSelectPopoverOpen] = useState(false);
    const [selectedTaxon, setSelectedTaxon] = useState<FishTaxon | null>(null);
    const [selectedLocation, setSelectedLocation] = useState<Point | null>(null);
    const [length, setLength] = useState<number | null>(null);
    const [weight, setWeight] = useState<number | null>(null);
    const [baitOrLure, setBaitOrLure] = useState<string | null>(null);
    const [caughtAt, setCaughtAt] = useState<string>('');
    const [notes, setNotes] = useState<string | null>(null);
    const [photos, setPhotos] = useState<{ id: string, file: File }[]>([]);
    const [selectedPhoto, setSelectedPhoto] = useState<string | null>(
        photos.length > 0 ? photos[0].id : null
    );

    const [submissionErrMsg, setSubmissionErrMsg] = useState<string | null>(null);
    const [taxonErr, setTaxonErr] = useState<boolean>(false);
    const [caughtAtErr, setCaughtAtErr] = useState<boolean>(false);
    
    const workerRef = useRef<Worker | null>(null);
    const nextId = useRef(0);
    const [modelLoadStatus, setModelLoadStatus] = useState<LoadStatus>('loading');
    const [file, setFile] = useState<File | null>(null);
    const [running, setRunning] = useState(false);
    const [result, setResult] = useState<Float32Array | null>(null);

    useEffect(() => {
        const worker = new Worker(
        new URL('./litert.worker.ts', import.meta.url),
        {type: 'module'});
        workerRef.current = worker;

        worker.onmessage = (e) => {
        const msg = e.data;
        if (msg.type === 'ready') setModelLoadStatus('ready');
        else if (msg.type === 'result') { setResult(msg.output); setRunning(false); }
        else if (msg.type === 'error') {
            console.error(msg.message);
            setModelLoadStatus((s) => (s === 'loading' ? 'error' : s));
            setRunning(false);
        }
        };

        worker.postMessage({ type: 'init', modelUrl: '/models/best_int8.tflite' });

        return () => worker.terminate();
    }, []);

    async function handleRun() {
    if (!file || !workerRef.current) return;
        setRunning(true);
        const bitmap = await createImageBitmap(file); // decoded off the main-thread render path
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

            <form onSubmit={async (e: React.SubmitEvent<HTMLFormElement>) => {
                e.preventDefault();

                setSubmissionErrMsg(selectedTaxon ? caughtAt ? null : "Date & Time Required" : caughtAt ? "Identification Required" : "Identification and Date & Time Required");
                setTaxonErr(!selectedTaxon);
                setCaughtAtErr(!caughtAt);
                            
                if (selectedTaxon && caughtAt) {
                    const submission: Catch = {
                        catch_id: crypto.randomUUID(),
                        taxon_id: selectedTaxon.taxon_id,
                        user_id: user_id,
                        pos: selectedLocation,
                        length_cm: length,
                        weight_kg: weight,
                        bait_or_lure: baitOrLure,
                        notes: notes,
                        caught_at: new Date(caughtAt),
                        created_at: new Date(),
                        updated_at: new Date(),
                        deleted_at: null,
                    }

                    await createCatch(submission);

                    for (const photo of photos) {
                        const formData = new FormData();
                        formData.append("file", photo.file);
                        formData.append("catchId", submission.catch_id);

                        const res = await fetch("/api/upload", {method: "POST", body: formData, });

                        if (!res.ok) {
                            const error = await res.json();
                            console.error("Upload failed:", res.status, error);
                            throw new Error(error.error || "Failed to upload images");
                        }
                    }
                    router.replace("/home");
                }
            }}>
                <TaxonIDPopover
                    isOpen={taxonPopoverOpen}
                    onClose={() => setTaxonPopoverOpen(false)}
                    setSelectedTaxon = {setSelectedTaxon}
                />

                <MapSelectPopover
                    isOpen={mapSelectPopoverOpen}
                    onClose={() => setMapSelectPopoverOpen(false)}
                    selectedLocation={selectedLocation}
                    setSelectedLocation={setSelectedLocation}
                />

                {submissionErrMsg && (
                    <div className="w-full rounded-md border-2 !border-red-500 bg-red-100 p-3 text-red-800">
                        {submissionErrMsg}
                    </div>
                )}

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
                        className="mb-2"
                        type="button"
                        onClick={handleRun}
                        disabled={modelLoadStatus !== 'ready' || running}
                        isError={taxonErr ? true : false}
                    >
                        {running ? 'Identifying' : "Identify"}
                    </Button>
                    <Button
                        size="lg"
                        className="mb-2"
                        type="button"
                        onClick={() => setTaxonPopoverOpen(true)}
                    >Select</Button>
                </div>
                <div>
                    {selectedTaxon ? selectedTaxon.scientific_name : "Unknown"}
                </div>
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
                    >
                        Submit
                    </Button>
                </div>
            </form>
        </div>
    )
}
