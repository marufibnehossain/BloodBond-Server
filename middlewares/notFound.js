export const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: "The requested endpoint was not found."
    });
};