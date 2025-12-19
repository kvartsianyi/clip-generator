import Api, { CLIP_MAX_DURATION } from './api.js';
import { getRecordingsTable, updateRecordingsTable, overrideRecordingsTable } from './storage.js';
import { formatElapsedTime } from './utils.js';

// CHANGE HERE
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxOTA3MzA0OjA6MTowOi0xNzI4MDA6N2U1MTQ0MjExNmQ0NGZiNWI3ODJlMTlhZDMxZDFkZjQiLCJuYW1lIjoibmV3MjM0Njc4MiIsInNjb3BlIjoiYWNjb3VudCIsIm5iZiI6MTc1Nzg1MzcxOCwiZXhwIjoxNzYwNDQ1NzE4fQ.pey3e9z3lmZhBMprQk13eCMzosU6HCEVBif0AD1diiI';
const targetId = 984085; // CHANGE HERE
const recordingId = 64230808; // CHANGE HERE

const api = new Api(token);

let recordingsTable = await getRecordingsTable();
const isTargetExisted = Object.values(recordingsTable)?.[0]?.targetId === targetId;
const isRecordingExisted = recordingsTable[recordingId];

if (!isTargetExisted || !isRecordingExisted) {
	const reason = !isTargetExisted ? 'Target' : 'Recording';

	console.log(`${reason} not found. Updating cache...`);
	recordingsTable = await updateRecordingsTable(api, targetId);
}

const recording = recordingsTable[recordingId];

if (!recording) throw new Error('Recording not found!');

const createClipsFromRecord = async (recording) => {
	const recordingDuration =  recording.duration;
	const clipIds = [];
	const totalClips = Math.ceil(recording.duration / CLIP_MAX_DURATION);
	const startTime = Date.now();

	let clipStart = 0;
	let clipCount = 1;

	console.log(`Starting clip creation: total ${recordingDuration}s to process`);
	console.log(`-----------------------------------------------------------------`);

	try {
		while (clipStart < recordingDuration) {
			const durationLeft = recordingDuration - clipStart;
			const clipDuration = durationLeft >= CLIP_MAX_DURATION ? CLIP_MAX_DURATION : durationLeft;

			console.log(`Clip ${clipCount}/${totalClips} | Start: ${clipStart}s | Duration: ${clipDuration}s`);

			const result = await api.createClip(recording.id,`${recording.id}_${clipStart}_${clipDuration}`, clipStart);

			if (result.error) {
				throw new Error(result.error);
			}

			clipIds.push(result.clipid);
			
			clipCount++;
			clipStart += clipDuration;
		}
	} catch (err) {
		console.error('Error while creating clip:', err.message);
	}

	const endTime = Date.now();

	console.log(`-----------------------------------------------------------------`);
	console.log(`Finished creating (${clipIds.filter(Boolean).length}) clips for record #${recording.id}`);
	console.log(`Total elapsed time: ${formatElapsedTime(endTime - startTime)}`);

	return clipIds;
};

const clipIds = await createClipsFromRecord(recording);

recordingsTable[recording.id].clipIds = clipIds;
await overrideRecordingsTable(recordingsTable);
