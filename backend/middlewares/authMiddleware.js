
const jwt = require("jsonwebtoken");

exports.authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Missing or invalid Authorization header"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        if (!process.env.SECRET_KEY) {
            console.log("SECRET_KEY is missing!");
            return res.status(500).json({
                error: "Server JWT configuration error"
            });
        }

        const decoded = jwt.verify(token, process.env.SECRET_KEY);

        console.log("JWT verified successfully");

        req.userId = decoded.userId;
        next();

    } catch (error) {
        console.log("JWT verification failed:", error.message);

        return res.status(401).json({
            error: error.message
        });
    }
};
