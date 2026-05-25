import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import path from 'path';
import { existsSync } from 'fs';
import routes from './routes';

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api', routes);

// In production, serve the built client from a single backend origin.
const clientBuildPath = path.resolve(__dirname, '../../client/build');
if (existsSync(clientBuildPath)) {
    app.use(express.static(clientBuildPath));
    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
            next();
            return;
        }

        res.sendFile(path.join(clientBuildPath, 'index.html'));
    });
}

// Error handling middleware
app.use((err: any, req: any, res: any, next: any) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Something broke!', error: err.message });
});

export default app;