require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());

/* -----------------------------
   Multer Setup
----------------------------- */

const upload = multer({
  dest: "uploads/"
});

/* -----------------------------
   Test Route
----------------------------- */

app.get("/", (req, res) => {
  res.send("CertiChain Backend Running");
});

/* -----------------------------
   Upload Test Route
----------------------------- */

app.post("/upload-test", upload.single("file"), (req, res) => {

  if (!req.file) {
    return res.status(400).send("No file uploaded");
  }

  res.json({
    message: "File uploaded successfully",
    fileInfo: req.file
  });

});

/* -----------------------------
   Upload to IPFS (Pinata)
----------------------------- */

app.post("/upload", upload.single("file"), async (req, res) => {

  try {

    if (!req.file) {
      return res.status(400).send("No file uploaded");
    }

    const data = new FormData();

    data.append("file", fs.createReadStream(req.file.path));

    // Upload PDF to IPFS
    const fileUpload = await axios.post(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      data,
      {
        maxBodyLength: "Infinity",
        headers: {
          "Content-Type": `multipart/form-data; boundary=${data._boundary}`,
          pinata_api_key: process.env.PINATA_API_KEY,
          pinata_secret_api_key: process.env.PINATA_SECRET_API_KEY
        }
      }
    );

    const fileHash = fileUpload.data.IpfsHash;

    const fileURL = `https://gateway.pinata.cloud/ipfs/${fileHash}`;

    // Create metadata
    const metadata = {
      name: "Certificate NFT",
      description: "Blockchain verified certificate",
      file: fileURL
    };

    // Upload metadata to IPFS
    const metadataUpload = await axios.post(
      "https://api.pinata.cloud/pinning/pinJSONToIPFS",
      metadata,
      {
        headers: {
          pinata_api_key: process.env.PINATA_API_KEY,
          pinata_secret_api_key: process.env.PINATA_SECRET_API_KEY
        }
      }
    );

    const metadataHash = metadataUpload.data.IpfsHash;

    const metadataURL = `https://gateway.pinata.cloud/ipfs/${metadataHash}`;

    res.json({
      certificateIPFS: fileURL,
      metadataURI: metadataURL
    });

  } catch (error) {

    console.error(error);
    res.status(500).send("Upload failed");

  }

});
/* -----------------------------
   Start Server
----------------------------- */

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});