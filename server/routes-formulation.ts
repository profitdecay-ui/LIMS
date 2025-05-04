import { Express, Request, Response } from "express";
import { storage } from "./storage";

export function registerFormulationRoutes(app: Express) {
  // Get ingredients for a specific formulation
  app.get("/api/formulations/:id/ingredients", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid formulation ID" });
      }

      // Get ingredients for this formulation
      const ingredients = await storage.getFormulationIngredients(id);
      
      // Map actualQuantity to amountAdded for client compatibility
      const mappedIngredients = ingredients.map(ingredient => ({
        ...ingredient,
        amountAdded: ingredient.actualQuantity,
        amountUnit: ingredient.actualQuantity ? ingredient.unit : null
      }));
      
      res.json(mappedIngredients);
    } catch (error) {
      console.error("Error fetching formulation ingredients:", error);
      res.status(500).json({ error: "Failed to fetch formulation ingredients" });
    }
  });

  // Get a specific formulation by ID with all its ingredients
  app.get("/api/formulations/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid formulation ID" });
      }

      const formulation = await storage.getFormulation(id);
      if (!formulation) {
        return res.status(404).json({ error: "Formulation not found" });
      }

      // Get ingredients for this formulation
      const ingredients = await storage.getFormulationIngredients(id);
      
      // Map actualQuantity to amountAdded for client compatibility
      const mappedIngredients = ingredients.map(ingredient => ({
        ...ingredient,
        amountAdded: ingredient.actualQuantity,
        amountUnit: ingredient.actualQuantity ? ingredient.unit : null
      }));
      
      // Return formulation with its ingredients
      res.json({
        ...formulation,
        ingredients: mappedIngredients
      });
    } catch (error) {
      console.error("Error fetching formulation:", error);
      res.status(500).json({ error: "Failed to fetch formulation" });
    }
  });

  // Get formulations for a product
  app.get("/api/products/:id/formulations", async (req: Request, res: Response) => {
    try {
      const productId = parseInt(req.params.id);
      if (isNaN(productId)) {
        return res.status(400).json({ error: "Invalid product ID" });
      }

      const formulations = await storage.getFormulationsByProduct(productId);
      
      // Enrich each formulation with its ingredients
      const enrichedFormulations = await Promise.all(
        formulations.map(async (formulation) => {
          const ingredients = await storage.getFormulationIngredients(formulation.id);
          
          // Map actualQuantity to amountAdded for client compatibility
          const mappedIngredients = ingredients.map(ingredient => ({
            ...ingredient,
            amountAdded: ingredient.actualQuantity,
            amountUnit: ingredient.actualQuantity ? ingredient.unit : null
          }));
          
          return {
            ...formulation,
            ingredients: mappedIngredients
          };
        })
      );
      
      res.json(enrichedFormulations);
    } catch (error) {
      console.error("Error fetching formulations:", error);
      res.status(500).json({ error: "Failed to fetch formulations" });
    }
  });

  // Create a new formulation
  app.post("/api/formulations", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const formulationData = {
        ...req.body,
        createdBy: req.user!.id
      };
      
      const newFormulation = await storage.createFormulation(formulationData);
      res.status(201).json(newFormulation);
    } catch (error) {
      console.error("Error creating formulation:", error);
      res.status(500).json({ error: "Failed to create formulation" });
    }
  });

  // Add an ingredient to a formulation
  app.post("/api/formulation-ingredients", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const ingredientData = req.body;
      const newIngredient = await storage.addFormulationIngredient(ingredientData);
      
      if (!newIngredient) {
        return res.status(400).json({ error: "Failed to add ingredient" });
      }
      
      // Map actualQuantity back to amountAdded in the response for client compatibility
      const responseMapped = {
        ...newIngredient,
        amountAdded: newIngredient.actualQuantity,
        amountUnit: newIngredient.actualQuantity ? newIngredient.unit : null
      };
      
      res.status(201).json(responseMapped);
    } catch (error) {
      console.error("Error adding formulation ingredient:", error);
      res.status(500).json({ error: "Failed to add formulation ingredient" });
    }
  });
  
  // Update a formulation
  app.put("/api/formulations/:id", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid formulation ID" });
      }

      const updateData = req.body;
      const auditReason = updateData.auditReason;
      
      if (!auditReason) {
        return res.status(400).json({ error: "Audit reason is required" });
      }

      // Check if the formulation exists
      const formulation = await storage.getFormulation(id);
      if (!formulation) {
        return res.status(404).json({ error: "Formulation not found" });
      }

      // Extract only updatable fields
      const formulationUpdate = {
        productId: updateData.productId,
        version: updateData.version,
        name: updateData.name,
        code: updateData.code,
        status: updateData.status || 'draft',
        description: updateData.description
      };

      console.log("Updating formulation:", id, formulationUpdate);
      
      // Update the formulation
      const updatedFormulation = await storage.updateFormulation(id, formulationUpdate);
      
      if (!updatedFormulation) {
        return res.status(500).json({ error: "Failed to update formulation" });
      }

      // Create audit log for the update
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'update',
        entityType: 'formulation',
        details: {
          targetId: id,
          reason: auditReason,
          changes: JSON.stringify({
            previous: formulation,
            updated: formulationUpdate
          })
        }
      });

      res.json(updatedFormulation);
    } catch (error) {
      console.error("Error updating formulation:", error);
      res.status(500).json({ error: "Failed to update formulation" });
    }
  });

  // Delete all ingredients for a formulation
  app.delete("/api/formulations/:id/ingredients", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const formulationId = parseInt(req.params.id);
      if (isNaN(formulationId)) {
        return res.status(400).json({ error: "Invalid formulation ID" });
      }
      
      // First check if the formulation exists
      const formulation = await storage.getFormulation(formulationId);
      if (!formulation) {
        return res.status(404).json({ error: "Formulation not found" });
      }
      
      // Delete all ingredients for this formulation
      await storage.deleteFormulationIngredients(formulationId);
      console.log(`Deleted all ingredients for formulation ${formulationId}`);
      
      res.json({ success: true, message: "All ingredients deleted successfully" });
    } catch (error) {
      console.error("Error deleting formulation ingredients:", error);
      res.status(500).json({ error: "Failed to delete formulation ingredients" });
    }
  });

  // Delete a formulation
  app.delete("/api/formulations/:id", async (req: Request, res: Response) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid formulation ID" });
      }
      
      const { auditReason } = req.body;
      if (!auditReason) {
        return res.status(400).json({ error: "Audit reason is required" });
      }
      
      // First check if the formulation exists
      const formulation = await storage.getFormulation(id);
      if (!formulation) {
        return res.status(404).json({ error: "Formulation not found" });
      }
      
      // Create audit log for the deletion
      await storage.createActivityLog({
        userId: req.user!.id,
        action: 'delete',
        entityType: 'formulation',
        details: {
          targetId: id,
          reason: auditReason,
          formulationCode: formulation.code,
          formulationName: formulation.name
        }
      });
      
      // Delete the formulation and its ingredients
      await storage.deleteFormulation(id);
      
      res.json({ success: true, message: "Formulation deleted successfully" });
    } catch (error) {
      console.error("Error deleting formulation:", error);
      res.status(500).json({ error: "Failed to delete formulation" });
    }
  });
}