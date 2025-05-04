import express from 'express';
import { storage } from './storage.js';
import { z } from 'zod';
import { insertStabilityStudySchema, insertStabilityTimepointSchema } from '../shared/schema.js';

export const stabilityRouter = express.Router();

// Get all stability studies
stabilityRouter.get('/studies', async (req, res) => {
  try {
    const studies = await storage.listStabilityStudies();
    res.json(studies);
  } catch (error) {
    console.error("Error fetching stability studies:", error);
    res.status(500).json({ message: "Failed to fetch stability studies" });
  }
});

// Get a specific stability study
stabilityRouter.get('/studies/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid study ID" });
    }

    const study = await storage.getStabilityStudy(id);
    if (!study) {
      return res.status(404).json({ message: "Stability study not found" });
    }

    res.json(study);
  } catch (error) {
    console.error("Error fetching stability study:", error);
    res.status(500).json({ message: "Failed to fetch stability study" });
  }
});

// Get stability studies by batch
stabilityRouter.get('/batch/:batchId/studies', async (req, res) => {
  try {
    const batchId = parseInt(req.params.batchId);
    if (isNaN(batchId)) {
      return res.status(400).json({ message: "Invalid batch ID" });
    }

    const studies = await storage.getStabilityStudiesByBatch(batchId);
    res.json(studies);
  } catch (error) {
    console.error("Error fetching batch stability studies:", error);
    res.status(500).json({ message: "Failed to fetch stability studies for batch" });
  }
});

// Create a new stability study
stabilityRouter.post('/studies', async (req, res) => {
  try {
    const validatedData = insertStabilityStudySchema.parse(req.body);
    const study = await storage.createStabilityStudy(validatedData);
    
    // Create timepoints based on study type
    const startDate = new Date(study.startDate);
    
    // Define timepoints based on study type
    let months: number[] = [];
    
    switch(study.studyType.toLowerCase()) {
      case 'accelerated':
        months = [0, 1, 2, 3, 6];
        break;
      case 'intermediate':
        months = [0, 3, 6, 9, 12];
        break;
      case 'long_term':
      default:
        months = [0, 3, 6, 9, 12, 18, 24, 36];
        break;
    }
    
    // Create timepoints
    for (const month of months) {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + month);
      
      await storage.createStabilityTimepoint({
        studyId: study.id,
        month,
        dueDate: dueDate.toISOString().split('T')[0], // format as YYYY-MM-DD
        status: 'scheduled',
        notes: null,
        isPulled: null,
        pulledDate: null,
        pulledBy: null
      });
    }
    
    res.status(201).json(study);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid study data", errors: error.errors });
    }
    console.error("Error creating stability study:", error);
    res.status(500).json({ message: "Failed to create stability study" });
  }
});

// Update a stability study
stabilityRouter.patch('/studies/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid study ID" });
    }

    const study = await storage.getStabilityStudy(id);
    if (!study) {
      return res.status(404).json({ message: "Stability study not found" });
    }

    // Only allow updating certain fields
    const allowedUpdates = ['status', 'endDate', 'notes', 'storageConditions'];
    const updates: Record<string, any> = {};

    for (const [key, value] of Object.entries(req.body)) {
      if (allowedUpdates.includes(key)) {
        updates[key] = value;
      }
    }

    const updatedStudy = await storage.updateStabilityStudy(id, updates);
    res.json(updatedStudy);
  } catch (error) {
    console.error("Error updating stability study:", error);
    res.status(500).json({ message: "Failed to update stability study" });
  }
});

// Get timepoints for a specific study
stabilityRouter.get('/studies/:studyId/timepoints', async (req, res) => {
  try {
    const studyId = parseInt(req.params.studyId);
    if (isNaN(studyId)) {
      return res.status(400).json({ message: "Invalid study ID" });
    }

    const timepoints = await storage.getTimepointsByStudy(studyId);
    res.json(timepoints);
  } catch (error) {
    console.error("Error fetching timepoints:", error);
    res.status(500).json({ message: "Failed to fetch timepoints" });
  }
});

// Get a specific timepoint
stabilityRouter.get('/timepoints/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid timepoint ID" });
    }

    const timepoint = await storage.getStabilityTimepoint(id);
    if (!timepoint) {
      return res.status(404).json({ message: "Timepoint not found" });
    }

    res.json(timepoint);
  } catch (error) {
    console.error("Error fetching timepoint:", error);
    res.status(500).json({ message: "Failed to fetch timepoint" });
  }
});

// Update a timepoint
stabilityRouter.patch('/timepoints/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid timepoint ID" });
    }

    const timepoint = await storage.getStabilityTimepoint(id);
    if (!timepoint) {
      return res.status(404).json({ message: "Timepoint not found" });
    }

    // Only allow updating certain fields
    const allowedUpdates = ['status', 'notes', 'isPulled', 'pulledDate', 'pulledBy'];
    const updates: Record<string, any> = {};

    for (const [key, value] of Object.entries(req.body)) {
      if (allowedUpdates.includes(key)) {
        updates[key] = value;
      }
    }

    const updatedTimepoint = await storage.updateStabilityTimepoint(id, updates);
    res.json(updatedTimepoint);
  } catch (error) {
    console.error("Error updating timepoint:", error);
    res.status(500).json({ message: "Failed to update timepoint" });
  }
});

// Get upcoming timepoints for scheduling
stabilityRouter.get('/upcoming-timepoints/:days', async (req, res) => {
  try {
    const days = parseInt(req.params.days) || 30; // Default to 30 days
    
    const timepoints = await storage.getUpcomingTimepoints(days);
    res.json(timepoints);
  } catch (error) {
    console.error("Error fetching upcoming timepoints:", error);
    res.status(500).json({ message: "Failed to fetch upcoming timepoints" });
  }
});