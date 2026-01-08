import express from "express";
import { getNowPlayingMovies } from "../controllers/showController.js";
// import axios from "axios";

const showRouter = express.Router();

showRouter.get("/now-playing", getNowPlayingMovies);

export default showRouter;
