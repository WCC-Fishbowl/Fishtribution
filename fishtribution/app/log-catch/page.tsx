'use client';

import {
    ArrowUpOnSquareIcon,
} from '@heroicons/react/24/outline';
import {
    CameraIcon,
} from '@heroicons/react/24/solid';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';

import Button from "../../components/Button"
import TextArea from "../../components/TextArea"
import DropdownSelect from "../../components/DropdownSelect"
import DateTimeSelect from "../../components/DateTimeSelect"
import CatchPhotoScroller from "../../components/CatchPhotoScroller"

type LoadStatus = 'loading' | 'ready' | 'error'

export default function LogCatchPage() {
    const router = useRouter();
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

    return <div className="flex flex-col overflow-y-scroll pt-4 pb-8 px-12 font-sans">
        <h1 className="flex justify-center font-title text-3xl font-medium">
            Log Catch
        </h1>
        <CatchPhotoScroller className="my-4 justify-center"/>
        <div className="flex items-center justify-center gap-24">
            <button
                type="button"
                aria-label="Take Photo"
                className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
                onClick={() => console.log("Take Photo")}
            >
                <CameraIcon className="h-full w-full"/>
            </button>
            <button
                type="button"
                aria-label="Upload Photo"
                className="h-9 w-9 text-brand-primary hover:text-brand-primary-light"
                onClick={() => console.log("Upload Photo")}
            >
                <ArrowUpOnSquareIcon className="h-full w-full"/>
            </button>
        </div>
        <div className="my-4 w-full border-t border-gray-300"/>
        <h3 className="font-title text font-medium">
            Identification
        </h3>
        <Button fullWidth
            size="lg"
            className="mb-2"
            onClick={handleRun}
            disabled={modelLoadStatus !== 'ready' || running}
        >{running ? 'Identifying' : 'Identify'}</Button>
        <div className="grid grid-cols-2 gap-4">
            <div>
                <h3 className="font-title text font-medium">
                    Date & Time
                </h3>
                <DateTimeSelect fullWidth className="mb-2"/>
                <h3 className="font-title text font-medium">
                    Lure
                </h3>
                <DropdownSelect fullWidth
                    name="lure"
                    defaultValue="unknown"
                    className="mb-2"
                >
                    <option value="unknown">None/Unknown</option>
                    <option value="fly">Fly</option>
                    <option value="hard-bait">Hard Bait/Crankbait</option>
                    <option value="jig">Jig</option>
                    <option value="soft-bait">Soft Bait</option>
                    <option value="spinner">Spinner</option>
                    <option value="spoon">Spoon</option>
                    <option value="other">Other</option>
                </DropdownSelect>
                <h3 className="font-title text font-medium">
                    Rod & Reel
                </h3>
                <DropdownSelect fullWidth
                    name="rod-reel"
                    defaultValue="unknown"
                    className="mb-2"
                >
                    <option value="unknown">Unknown</option>
                    <option value="casting">Casting</option>
                    <option value="fly-rod">Fly Rod</option>
                    <option value="ice-fishing">Ice Fishing</option>
                    <option value="spinning">Spinning</option>
                    <option value="trolling">Trolling</option>
                    <option value="other">Mixed/Other</option>
                </DropdownSelect>
            </div>
            <div>
                <h3 className="font-title text font-medium">
                    Location
                </h3>
                <Button fullWidth
                    variant="outline"
                    className="mb-2"
                >-.----, -.----</Button>
                <h3 className="font-title text font-medium">
                    Bait
                </h3>
                <DropdownSelect fullWidth
                    name="bait"
                    defaultValue="unknown"
                    className="mb-2"
                >
                    <option value="unknown">None/Unknown</option>
                    <option value="worm">Worm/Leech</option>
                    <option value="fish">Fish</option>
                    <option value="insect">Insect/Larva</option>
                    <option value="eggs">Eggs/Spawn</option>
                    <option value="processed">Processed Bait</option>
                    <option value="other">Other</option>
                </DropdownSelect>
                <h3 className="font-title text font-medium">
                    Technique
                </h3>
                <DropdownSelect fullWidth
                    name="technique"
                    defaultValue="unknown"
                    className="mb-2"
                >
                    <option value="unknown">Unknown</option>
                    <option value="cast-retrieve">Cast & Retrieve</option>
                    <option value="still-fishing">Still Fishing</option>
                    <option value="fly-fishing">Fly Fishing</option>
                    <option value="ice-fishing">Ice Fishing</option>
                    <option value="jigging">Jigging</option>
                    <option value="trolling">Trolling</option>
                    <option value="other">Other</option>
                </DropdownSelect>
            </div>
        </div>
        <h3 className="font-title text font-medium">
            Notes
        </h3>
        <TextArea fullWidth
            rows={5}
            placeholder="Type here..."
            name="notes"
            className="mb-4"
        />
        <div className="flex gap-4">
            <Button
                className="flex-1"
                variant="outline"
            >
                Cancel
            </Button>
            <Button className="flex-1">
                Submit
            </Button>
        </div>
    </div>
}