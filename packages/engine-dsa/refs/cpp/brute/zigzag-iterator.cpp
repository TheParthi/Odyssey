vector<long long> solve(vector<long long>& v1, vector<int>& v2) {
    vector<long long> all;
    size_t longest = max(v1.size(), v2.size());
    for (size_t k = 0; k < longest; k++) {
        if (k < v1.size()) all.push_back(v1[k]);
        if (k < v2.size()) all.push_back((long long)v2[k]);
    }
    vector<long long> out;
    size_t at = 0;
    while (at < all.size()) {
        out.push_back(all[at]);
        at++;
    }
    return out;
}
