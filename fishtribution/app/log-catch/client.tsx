'use client';

import { ArrowLeftIcon } from '@heroicons/react/24/outline';

import { useRouter } from 'next/navigation';

import { useEffect, useRef, useState } from 'react';

import Button from "../../components/Button";
import TextArea from "../../components/TextArea";
import DropdownSelect from "../../components/DropdownSelect";
import DateTimeSelect from "../../components/DateTimeSelect";
import CatchPhotoScroller from "../../components/CatchPhotoScroller";
import Link from 'next/link';
import NumberInput from '../../components/NumberInput';
import ImageInput from '@/components/ImageInput';
import TaxonIDPopover from '@/components/TaxonIDPopover';
import type { FishSpecies } from '@/lib/types/fishSpecies';
import { Point } from 'geojson';
import MapSelectPopover from '@/components/MapSelectPopover';
import type { CatchSubmission } from '@/types/Catch';
import { createCatch } from '@/actions/catch';

type Photo = { id: string; file: File; url: string };
type WorkerMessage =
    | { type: 'ready' | 'error' }
    | { type: 'result'; suggestion: { scientificName: string; confidence: number } | null };

export default function LogCatchClient() {
    const router = useRouter();

    const [taxonPopoverOpen, setTaxonPopoverOpen] = useState(false);
    const [mapSelectPopoverOpen, setMapSelectPopoverOpen] = useState(false);
    const [selectedTaxon, setSelectedTaxon] = useState<FishSpecies | null>(null);
    const [selectedLocation, setSelectedLocation] = useState<Point | null>(null);
    const [length, setLength] = useState<number | null>(null);
    const [weight, setWeight] = useState<number | null>(null);
    const [baitOrLure, setBaitOrLure] = useState<string | null>(null);
    const [caughtAt, setCaughtAt] = useState<string>('');
    const [notes, setNotes] = useState<string | null>(null);

    const [submissionErrMsg, setSubmissionErrMsg] = useState<string | null>(null);
    const [taxonErr, setTaxonErr] = useState<boolean>(false);
    const [caughtAtErr, setCaughtAtErr] = useState<boolean>(false);

    const [species, setSpecies] = useState<FishSpecies[]>([]);
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
    const [identifying, setIdentifying] = useState(false);
    const [identificationStatus, setIdentificationStatus] = useState('');
    const [suggestion, setSuggestion] = useState<{ taxon: FishSpecies; confidence: number } | null>(null);
    const [saving, setSaving] = useState(false);
    const [savedCatchId, setSavedCatchId] = useState<string | null>(null);
    const pendingCatchId = useRef<string | null>(null);
    const photoUrls = useRef(new Set<string>());
    const workerRef = useRef<Worker | null>(null);
    const savedPhotos = useRef(new Set<string>());
    const submissionInProgress = useRef(false);

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/fishSpecies', { signal: controller.signal })
            .then(async response => {
                if (!response.ok) throw new Error('Species are unavailable.');
                const data = await response.json() as { species: FishSpecies[] };
                setSpecies(data.species);
            })
            .catch(() => {
                if (!controller.signal.aborted) setIdentificationStatus('Species are unavailable.');
            });
        const urls = photoUrls.current;
        return () => {
            controller.abort();
            workerRef.current?.terminate();
            workerRef.current = null;
            for (const url of urls) URL.revokeObjectURL(url);
        };
    }, []);

    function addPhotos(files: File[]) {
        const added = files.filter(file => file.type.startsWith('image/') && file.size > 0 && file.size <= 10 * 1024 * 1024)
            .map(file => {
                const url = URL.createObjectURL(file);
                photoUrls.current.add(url);
                return { id: crypto.randomUUID(), file, url };
            });
        setSubmissionErrMsg(added.length === files.length ? null : 'Choose image files up to 10 MB each.');
        setPhotos(previous => [...previous, ...added]);
        if (!selectedPhotoId && added[0]) setSelectedPhotoId(added[0].id);
    }

    function removePhoto(id: string) {
        const photo = photos.find(item => item.id === id);
        if (!photo) return;
        URL.revokeObjectURL(photo.url);
        photoUrls.current.delete(photo.url);
        const remaining = photos.filter(item => item.id !== id);
        setPhotos(remaining);
        if (selectedPhotoId === id) selectPhoto(remaining[0]?.id ?? null);
    }

    function selectPhoto(id: string | null) {
        setSelectedPhotoId(id);
        setSuggestion(null);
        setIdentificationStatus('');
    }

    async function identifyPhoto() {
        const photo = photos.find(item => item.id === selectedPhotoId);
        if (!photo || identifying) return;
        setIdentifying(true);
        setSuggestion(null);
        setIdentificationStatus('Identifying photo…');
        try {
            const existingWorker = workerRef.current;
            const worker = existingWorker ?? new Worker(new URL('./litert.worker.ts', import.meta.url), { type: 'module' });
            workerRef.current = worker;
            const bitmap = await createImageBitmap(photo.file);
            if (workerRef.current !== worker) {
                bitmap.close();
                return;
            }
            let transferred = false;
            const run = () => {
                worker.postMessage({ type: 'run', bitmap }, [bitmap]);
                transferred = true;
            };
            const cleanup = () => {
                worker.removeEventListener('error', fail);
                worker.removeEventListener('message', receive);
            };
            const fail = () => {
                cleanup();
                if (!transferred) bitmap.close();
                worker.terminate();
                workerRef.current = null;
                setIdentifying(false);
                setIdentificationStatus('Photo identification is unavailable. Choose a species manually.');
            };
            const receive = ({ data }: MessageEvent<WorkerMessage>) => {
                if (data.type === 'ready') {
                    try { run(); } catch { fail(); }
                }
                if (data.type === 'error') fail();
                if (data.type === 'result') {
                    cleanup();
                    const prediction = data.suggestion;
                    const taxon = species.find(item => item.scientific_name.trim().toLowerCase() === prediction?.scientificName);
                    setSuggestion(taxon && prediction ? { taxon, confidence: prediction.confidence } : null);
                    setIdentificationStatus(taxon ? '' : 'No matching species found. Choose a species manually.');
                    setIdentifying(false);
                }
            };
            worker.addEventListener('error', fail);
            worker.addEventListener('message', receive);
            try {
                if (existingWorker) run();
                else worker.postMessage({ type: 'init' });
            } catch {
                fail();
            }
        } catch {
            workerRef.current?.terminate();
            workerRef.current = null;
            setIdentifying(false);
            setIdentificationStatus('Photo identification is unavailable. Choose a species manually.');
        }
    }

    async function saveCatch(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (submissionInProgress.current || identifying) return;
        setTaxonErr(!selectedTaxon);
        const date = new Date(caughtAt);
        const validDate = Number.isFinite(date.getTime());
        setCaughtAtErr(!validDate);
        if (!selectedTaxon || !validDate) {
            setSubmissionErrMsg(!selectedTaxon && !validDate ? 'Identification and date & time are required.' :
                !selectedTaxon ? 'Identification is required.' : 'Date & time are required.');
            return;
        }
        if ([length, weight].some(value => value !== null && (!Number.isFinite(value) || value <= 0))) {
            setSubmissionErrMsg('Measurements must be positive.');
            return;
        }
        submissionInProgress.current = true;
        setSaving(true);
        setSubmissionErrMsg(null);
        let catchId = savedCatchId;
        try {
            if (!catchId) {
                pendingCatchId.current ??= crypto.randomUUID();
                const submission: CatchSubmission = {
                    catch_id: pendingCatchId.current,
                    taxon_id: selectedTaxon.id,
                    pos: selectedLocation,
                    length_cm: length,
                    weight_kg: weight,
                    bait_or_lure: baitOrLure,
                    notes,
                    caught_at: date,
                };
                catchId = await createCatch(submission);
                setSavedCatchId(catchId);
            }
            for (const { id, file } of photos) {
                if (savedPhotos.current.has(id)) continue;
                const data = new FormData();
                data.set('catchId', catchId);
                data.set('imageId', id);
                data.set('file', file);
                const response = await fetch('/api/upload', { method: 'POST', body: data });
                if (!response.ok) throw new Error('Upload failed');
                savedPhotos.current.add(id);
            }
            router.replace('/home');
            router.refresh();
        } catch {
            setSubmissionErrMsg(catchId ? 'Catch saved. Retry to upload the remaining photos.' : 'Could not save the catch. Try again.');
        } finally {
            submissionInProgress.current = false;
            setSaving(false);
        }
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

            <form onSubmit={saveCatch}>
                <TaxonIDPopover
                    isOpen={taxonPopoverOpen}
                    onClose={() => setTaxonPopoverOpen(false)}
                    species={species}
                    setSelectedTaxon={setSelectedTaxon}
                />

                <MapSelectPopover
                    isOpen={mapSelectPopoverOpen}
                    onClose={() => setMapSelectPopoverOpen(false)}
                    selectedLocation={selectedLocation}
                    setSelectedLocation={setSelectedLocation}
                />

                {submissionErrMsg && (
                    <div role="alert" className="w-full rounded-md border-2 !border-red-500 bg-red-100 p-3 text-red-800">
                        {submissionErrMsg}
                    </div>
                )}

                <CatchPhotoScroller className="my-4 justify-center" photos={photos} selectedPhotoId={selectedPhotoId}
                    disabled={saving || identifying || Boolean(savedCatchId)} onSelect={selectPhoto} onRemove={removePhoto} />
                <div className="flex items-center justify-center gap-24">
                    <ImageInput source="camera" onFiles={addPhotos} disabled={saving || identifying || Boolean(savedCatchId)} />
                    <ImageInput source="gallery" onFiles={addPhotos} disabled={saving || identifying || Boolean(savedCatchId)} />
                </div>
                <div className="my-4 w-full border-t border-gray-300"/>
                <fieldset className="min-w-0" disabled={saving || Boolean(savedCatchId)}>
                    <h3 className="font-title text font-medium">
                        Identification
                    </h3>
                    <Button fullWidth
                        size="lg"
                        type="button"
                        className="mb-2"
                        onClick={() => setTaxonPopoverOpen(true)}
                        disabled={identifying}
                        isError={taxonErr ? true : false}
                    >{selectedTaxon ? selectedTaxon.scientific_name : "Select species"}</Button>
                    <Button type="button" variant="outline" className="mb-2" onClick={identifyPhoto}
                        disabled={!selectedPhotoId || identifying || species.length === 0}>Identify from photo</Button>
                    {suggestion && <p className="mb-2 text-sm" role="status">
                        {suggestion.taxon.common_name} ({Math.round(suggestion.confidence * 100)}% confidence)
                        <Button type="button" variant="outline" size="sm" className="ml-2" onClick={() => {
                            setSelectedTaxon(suggestion.taxon);
                            setTaxonErr(false);
                            setSuggestion(null);
                        }}>Use suggestion</Button>
                    </p>}
                    {identificationStatus && <p className="mb-2 text-sm" role="status">{identificationStatus}</p>}
                    <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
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
                                type="button"
                                className="mb-2"
                                onClick={() => setMapSelectPopoverOpen(true)}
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
                </fieldset>
                <div className="flex gap-4">
                    <Button
                        className="flex-1"
                        variant="outline"
                        type="button"
                        onClick={() => savedCatchId ? router.replace('/home') : router.back()}
                    >
                        {savedCatchId ? 'Return home' : 'Cancel'}
                    </Button>
                    <Button
                        className="flex-1"
                        type="submit"
                        disabled={saving || identifying}
                    >
                        {saving ? 'Saving…' : savedCatchId ? 'Retry photo upload' : 'Submit'}
                    </Button>
                </div>
            </form>
        </div>
    )
}
