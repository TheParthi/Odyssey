vector<int> solve(vector<int>& poly1, vector<int>& poly2) {
    vector<int> out(poly1.size() + poly2.size() - 1, 0);
    for (size_t i = 0; i < poly1.size(); i++)
        for (size_t j = 0; j < poly2.size(); j++) out[i + j] += poly1[i] * poly2[j];
    return out;
}
