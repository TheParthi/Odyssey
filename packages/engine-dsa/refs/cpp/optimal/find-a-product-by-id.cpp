int solve(vector<Product>& products, int targetId) {
    for (int i = 0; i < (int)products.size(); i++) if (products[i].id == targetId) return i;
    return -1;
}
