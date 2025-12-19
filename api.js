import axios from 'axios';

// const PROXY_URL = 'https://web-production-1caf.up.railway.app/';
// const PROXY_URL = 'https://cors-anywhere.com/';
const PROXY_URL = '';
const API_BASE_URL = 'https://streamrecorder.io/api';
const DEFAULT_HEADERS = {
	'accept': '*/*',
	'accept-language': 'uk,en-US;q=0.9,en;q=0.8,ru;q=0.7',
	'cache-control': 'no-cache',
	'pragma': 'no-cache',
	'priority': 'u=1, i',
	'referer': 'https://streamrecorder.io/userrecordings',
	'sec-ch-ua': '"Not)A;Brand";v="8", "Chromium";v="138", "Google Chrome";v="138"',
	'sec-ch-ua-mobile': '?0',
	'sec-ch-ua-platform': '"Windows"',
	'sec-fetch-dest': 'empty',
	'sec-fetch-mode': 'cors',
	'sec-fetch-site': 'same-origin',
	'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
	'Origin': 'https://streamrecorder.io/userrecordings',
};
export const CLIP_MAX_DURATION = 600;
// Service allow 1 req per minute after rate limit error
const MAX_RETRIES = 7;
const RETRY_DELAY = 10 * 1000;

class Api {
	constructor(token) {
		this.api = axios.create({
			baseURL: PROXY_URL + API_BASE_URL,
			headers: {
				...DEFAULT_HEADERS,
				'Authorization': `Bearer ${token}`,
			},
		});

		this.#applyRetryStrategy();
	}

	async getRecordingsV2(targetId, offset, limit) {
		const response = await this.api.get('/user/recordingsv2', { 
			params: {
				targetid: targetId,
				offset,
				limit, // default limit is 25
			}
		});

		return response.data;
	}

	async getAllRecordingsV2(targetId) {
		const limit = 25;

		let totalCount;
		let offset = 0;
		let data = [];

		while (!offset || totalCount > offset) {
			const { count_total, data: recordings } = await this.getRecordingsV2(targetId, offset, limit);

			if (typeof totalCount === 'undefined') {
				totalCount = count_total;
			}

			data = [...data, ...recordings];
			offset += limit;
		};

		return data;
	}

	async createClip(recordingId, title, clipStart = 0, clipDuration = CLIP_MAX_DURATION) {
		const response = await this.api.get('/user/createclip', { 
			params: {
				clip_start: clipStart,
				clip_duration: clipDuration,
				recordingid: recordingId,
				is_public: false,
				title,
			}
		});

		return response.data;
	}

	async downloadClip(clipId) {
		const response = await this.api.get('/user/downloadclip', { 
			params: {
				clipid: clipId,
			}
		});

		return response.data;
	}

	async deleteClip(clipId) {
		const response = await this.api.get('/user/deleteclip', { 
			params: {
				clipid: clipId,
			}
		});

		return response.data;
	}

	#applyRetryStrategy() {
		this.api.interceptors.response.use(
			async (response) => {
				const config = response.config;

				if (response.data?.error === 'Rate limit exceeded') {
					config._retryCount = config._retryCount || 0;

					if (!config._retryCount) {
						// console.warn(`Rate limited. Retrying up to ${MAX_RETRIES} times with delay of ${RETRY_DELAY}ms...`);
					}

					if (config._retryCount < MAX_RETRIES) {
						config._retryCount += 1;

						await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
						return this.api(config);
					} else {
						return Promise.reject(
							new Error('Max retries reached due to rate limiting.')
						);
					}
				}

				return response;
			},
			(error) => {
				return Promise.reject(error);
			}
		);
	}
};

export default Api;