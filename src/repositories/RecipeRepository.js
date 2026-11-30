export default class RecipeRepository {
  constructor(adapter) {
    this.adapter = adapter;
  }

  getAll() {
    return this.adapter.getAllFiles();
  }

  create(recipe) {
    return this.adapter.createFile(recipe);
  }

  update(recipeId, recipe) {
    return this.adapter.updateFile(recipeId + '.json', recipe);
  }

  delete(recipeId, { revision } = {}) {
    return this.adapter.deleteFile(recipeId + '.json', revision);
  }
}
