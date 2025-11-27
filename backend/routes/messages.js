const express = require("express");
const Message = require("../models/message");

const router = express.Router();

// Get all messages
router.get("/", async (req, res) => {
  try {
    const messages = await Message.find().populate("sender", "username").sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Send a new message
router.post("/", async (req, res) => {
  try {
    const { senderId, text } = req.body;
    if (!senderId || !text) return res.status(400).json({ message: "Missing fields" });

    const newMessage = new Message({ sender: senderId, text });
    await newMessage.save();
    const populated = await newMessage.populate("sender", "username");
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
