import {
  getAllCategoriesFromDB,
  getCategoryByIdFromDB,
  createCategoryInDB,
  updateCategoryInDB,
  deleteCategoryFromDB,
  countListingsInCategoryFromDB,
} from "./model.js";

function isValidId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

export async function getAllCategories(req, res) {
  try {
    const categories = await getAllCategoriesFromDB();
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    return res.status(500).json({ message: "Failed to load categories", error: error.message });
  }
}

export async function createCategory(req, res) {
  try {
    const { name, description, image, isActive } = req.body || {};
    if (!name?.trim()) {
      return res.status(400).json({ message: "Category name is required" });
    }

    const data = {
      name: name.trim(),
      description: description?.trim() || "",
      image: image?.trim() || "",
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      createdAt: new Date(),
    };

    const result = await createCategoryInDB(data);
    return res.status(201).json({
      success: true,
      message: "Category created",
      insertedId: result.insertedId,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create category", error: error.message });
  }
}

export async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid category ID" });

    const { name, description, image, isActive } = req.body || {};
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (image !== undefined) updateData.image = image.trim();
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    const result = await updateCategoryInDB(id, updateData);
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Category not found" });
    }

    return res.status(200).json({ success: true, message: "Category updated" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update category", error: error.message });
  }
}

export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: "Invalid category ID" });

    const category = await getCategoryByIdFromDB(id);
    if (!category) return res.status(404).json({ message: "Category not found" });

    const count = await countListingsInCategoryFromDB(category.name);
    if (count > 0) {
      return res.status(400).json({
        message: `Cannot delete: ${count} listing(s) use this category`,
      });
    }

    await deleteCategoryFromDB(id);
    return res.status(200).json({ success: true, message: "Category deleted" });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete category", error: error.message });
  }
}