export function validateBody(schema) {
    return (req, res, next) => {
        // Parses, trims, and strips unknown fields automatically
        req.body = schema.parse(req.body);
        next();
    };
}