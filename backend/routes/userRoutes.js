const express = require("express");
const { registerUser, loginUser, getUser, updateProfile, changePassword, deleteAccount } = require("../controllers/userController");
const { authMiddleware } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", authMiddleware, getUser);
router.put("/me", authMiddleware, updateProfile);
router.put("/me/password", authMiddleware, changePassword);
router.delete("/me", authMiddleware, deleteAccount);


module.exports = router;
