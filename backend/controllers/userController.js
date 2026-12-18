const User = require("../models/userModel");
const Canvas = require("../models/canvasModel");
const jwt = require("jsonwebtoken");

// Read at call time: dotenv is loaded in server.js before routes are required.
const secretKey = () => process.env.SECRET_KEY;

// Register User
exports.registerUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 50) : "";

        if (!email || !password) {
            return res.status(400).json({ error: "All fields are required" });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: "User already exists" });
        }

        const newUser = new User({ email, password, name });
        await newUser.save();

        res.status(201).json({ message: "User registered successfully!" });
    } catch (error) {
        res.status(500).json({ error: "Registration failed", details: error.message });
    }
};

// Login User
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ error: "Invalid credentials" });

        const isMatch = await user.comparePassword(password);
        if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

        const token = jwt.sign({ userId: user._id }, secretKey(), { expiresIn: "7d" });

        res.json({ message: "Login successful", token });
    } catch (error) {
        res.status(500).json({ error: "Login failed", details: error.message });
    }
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// Public shape of a user, with stats about their boards.
const buildProfile = async (user) => {
    const [owned, sharedWithMe, sharedByMe] = await Promise.all([
        Canvas.countDocuments({ owner: user._id }),
        Canvas.countDocuments({ shared: user._id }),
        Canvas.find({ owner: user._id, "shared.0": { $exists: true } }).select("shared").lean(),
    ]);
    const collaborators = new Set(sharedByMe.flatMap((c) => c.shared.map(String)));
    return {
        _id: user._id,
        email: user.email,
        name: user.name || "",
        avatarColor: user.avatarColor || "",
        // Accounts created before timestamps existed fall back to the id's creation time.
        memberSince: user.createdAt || user._id.getTimestamp(),
        stats: {
            boardsOwned: owned,
            boardsSharedWithMe: sharedWithMe,
            boardsIShared: sharedByMe.length,
            collaborators: collaborators.size,
        },
    };
};

// Get User Details
exports.getUser = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("-password");
        if (!user) return res.status(404).json({ error: "User not found" });

        res.json(await buildProfile(user));
    } catch (error) {
        res.status(500).json({ error: "Failed to get user", details: error.message });
    }
};

// Update display name and avatar colour
exports.updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ error: "User not found" });

        const { name, avatarColor } = req.body;
        if (name !== undefined) {
            if (typeof name !== "string" || name.trim().length > 50) {
                return res.status(400).json({ error: "Name must be 50 characters or fewer" });
            }
            user.name = name.trim();
        }
        if (avatarColor !== undefined) {
            if (avatarColor !== "" && !HEX_COLOR.test(avatarColor)) {
                return res.status(400).json({ error: "Invalid colour" });
            }
            user.avatarColor = avatarColor;
        }
        await user.save();
        res.json(await buildProfile(user));
    } catch (error) {
        res.status(500).json({ error: "Failed to update profile", details: error.message });
    }
};

// Change password (requires the current one)
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: "Both current and new password are required" });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({ error: "New password must be at least 6 characters" });
        }
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ error: "User not found" });

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) return res.status(400).json({ error: "Current password is incorrect" });

        user.password = newPassword; // hashed by the pre-save hook
        await user.save();
        res.json({ message: "Password updated" });
    } catch (error) {
        res.status(500).json({ error: "Failed to change password", details: error.message });
    }
};

// Delete account: removes the user's own boards and their access to shared ones
exports.deleteAccount = async (req, res) => {
    try {
        const { password } = req.body || {};
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ error: "User not found" });

        if (!password || !(await user.comparePassword(password))) {
            return res.status(400).json({ error: "Password is incorrect" });
        }

        await Canvas.deleteMany({ owner: user._id });
        await Canvas.updateMany({ shared: user._id }, { $pull: { shared: user._id } });
        await User.findByIdAndDelete(user._id);
        res.json({ message: "Account deleted" });
    } catch (error) {
        res.status(500).json({ error: "Failed to delete account", details: error.message });
    }
};
