import fs from 'node:fs/promises';

const DATA_FILE_PATH = 'data.json';

export const overrideRecordingsTable = async (data) => fs.writeFile(DATA_FILE_PATH, JSON.stringify(data, null, 2));

export const updateRecordingsTable = async (apiInstance, targetId) => {
	const recordings = await apiInstance.getAllRecordingsV2(targetId);

	const recordingsData = Object.fromEntries(
		recordings.map(({ id, duration, targetid: targetId }) =>
			[
				id,
				{
					id,
					duration,
					targetId,
					clipIds: [],
				}
			],
		)
	);

	await overrideRecordingsTable(recordingsData);

	return recordingsData;
};

export const getRecordingsTable = async () =>
	JSON.parse(await fs.readFile(DATA_FILE_PATH, { encoding: 'utf-8' }));