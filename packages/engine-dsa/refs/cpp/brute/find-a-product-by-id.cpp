int solve(vector<Product>& products, int targetId) {
    vector<int> matches;
    for (int i = 0; i < (int)products.size(); i++) {
        if (products[i].id == targetId) matches.push_back(i);
    }
    if (matches.empty()) return -1;
    return matches[0];
}
