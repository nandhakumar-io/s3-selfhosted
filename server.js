import express from "express";
import multer from "multer";
import fs from "fs";
import {
    S3Client,
    PutObjectCommand,
    ListObjectsV2Command,
    GetObjectCommand,
    DeleteObjectCommand

} from "@aws-sdk/client-s3";
import dotenv from "dotenv";
dotenv.config();  // This loads variable in .env to the global object process.env we can access the varianles using process.env.<variable-name>

const app = express();

const upload = multer({ dest: "uploads/" }); //  store uploaded files in uploads/ directory temporarily

//const BUCKET = process.env.S3_BUCKET;

app.get("/config", (req,res) => {
    res.json({bucket: process.env.S3_BUCKET});
});
app.use(express.static('.')); // ← last
const s3 = new S3Client ({
    region: "us-east-1",
    endpoint: process.env.S3_ENDPOINT, 
    forcePathStyle: true,  //seaweed expects this format http://server/bucket/object 
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET
    }
});
app.post("/upload", upload.single("file"), async (req, res) => {
    try {

    const fileStream = fs.createReadStream(req.file.path);
    const command = new PutObjectCommand ({
        Bucket: process.env.S3_BUCKET,
        Key: req.file.originalname,
        Body: fileStream    });
    await s3.send(command);
    res.send("file uploaded successfuly");
    } catch (error) {
        console.log(error);
        res.status(500).send("Upload Failed");
    };

});
 app.get("/files", async(req,res) => {
     const command = new ListObjectsV2Command({
     Bucket: process.env.S3_BUCKET
 });
     const data = await s3.send(command);
     res.json(data.Contents || []); // returns an empty array when the bucket is empty
});
 app.get("/file/:name", async(req,res) => {
     try {

     const filename = req.params.name;
     const command = new GetObjectCommand ({
         Bucket: process.env.S3_BUCKET,
         Key: filename 
     });
     const data = await s3.send(command);
     res.setHeader( "Content-Disposition", `attachment; filename="${filename}"`);
     data.Body.pipe(res);
     } catch (error) {
         console.log(error);
         res.status(500).send("Download Unsuccessful");
     };
    });
app.delete("/file/:name", async(req,res) => {
    try {
    
    const filename = req.params.name;

    const command = new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: filename 
    });
    await s3.send(command);
    res.send(" File ${filename} deleted Successfully ");
    } catch (error) {
        console.log(error);
        res.status(500).send("Deletetion Unsuccessful");
    };
});
app.listen(2000, () => {
    console.log("server is running on port 2000");
});

  


