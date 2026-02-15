// IMPORTANT: Replace these with your actual Pinata keys from https://app.pinata.cloud/keys
const PINATA_API_KEY = "cc9b0b153ea12dec376b";
const PINATA_SECRET_API_KEY = "a3fd0d83b9c71f7fb498be9565a2f7a9106c82011b0d3fbc1781809a85127b71";

export const uploadFileToPinata = async (file) => {
    if (!file) {
        console.error("No file provided to uploadFileToPinata");
        return null;
    }

    const url = `https://api.pinata.cloud/pinning/pinFileToIPFS`;

    const formData = new FormData();
    formData.append('file', file);

    const metadata = JSON.stringify({
        name: file.name,
        keyvalues: {
            uploadedBy: 'LearnerDashboard',
            timestamp: Date.now()
        }
    });
    formData.append('pinataMetadata', metadata);

    const options = JSON.stringify({
        cidVersion: 0,
    });
    formData.append('pinataOptions', options);

    try {
        console.log("Initiating Pinata upload for:", file.name);

        const response = await fetch(url, {
            method: 'POST',
            mode: 'cors', // Explicitly set CORS
            headers: {
                'pinata_api_key': PINATA_API_KEY,
                'pinata_secret_api_key': PINATA_SECRET_API_KEY,
            },
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown server error' }));
            console.error("Pinata Server Error:", response.status, errorData);

            if (response.status === 401) {
                throw new Error("Invalid Pinata API Keys. Check src/utils/pinata.js");
            }
            throw new Error(errorData.error || `Upload failed with status ${response.status}`);
        }

        const data = await response.json();
        console.log("File uploaded to Pinata successfully:", data);
        return data.IpfsHash;

    } catch (error) {
        console.error("Pinata Upload Exception:", error);

        if (error.message === 'Failed to fetch' || error.name === 'TypeError') {
            throw new Error("Network Error: This is often caused by an Ad-Blocker (like Brave Shields, uBlock, or AdBlock Plus) blocking the Pinata API. Please disable your ad-blocker for this site and try again.");
        }

        throw error;
    }
};
