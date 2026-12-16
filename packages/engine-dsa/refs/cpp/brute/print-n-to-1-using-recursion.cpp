static vector<int> countDown(int k) {
    if (k == 0) return {};
    vector<int> rest = countDown(k - 1);
    vector<int> fresh;
    fresh.push_back(k);
    fresh.insert(fresh.end(), rest.begin(), rest.end());
    return fresh;
}

vector<int> solve(int n) {
    return countDown(n);
}
