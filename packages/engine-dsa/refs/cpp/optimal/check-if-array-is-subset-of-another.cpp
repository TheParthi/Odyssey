bool solve(vector<int>& arr1, vector<int>& arr2) {
    unordered_map<int, int> stock;
    for (int y : arr2) stock[y]++;
    for (int x : arr1) {
        auto it = stock.find(x);
        if (it == stock.end() || it->second == 0) return false;
        it->second--;
    }
    return true;
}
