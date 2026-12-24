const express = require("express");
const router = express.Router();

const { getAllCalls } = require("../controllers/callsController");

router.get("/:userId", getAllCalls);

module.exports = router;