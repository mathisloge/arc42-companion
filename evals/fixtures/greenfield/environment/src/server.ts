import express from "express";
import { Pool } from "pg";
import { checkout } from "./orders/checkout";
import { search } from "./search/search";

const app = express();
const db = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(express.json());
app.get("/healthz", (_req, res) => res.send("ok"));
app.get("/api/search", (req, res) => search(db, req, res));
app.post("/api/checkout", (req, res) => checkout(db, req, res));

app.listen(8080);
