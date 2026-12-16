static void pickSeq(const vector<int>& a, int i, vector<int>& chosen, long long last, vector<int>& best) {
    if (i == (int)a.size()) {
        if (chosen.size() > best.size()) best = chosen;
        return;
    }
    if (a[i] > last) {
        chosen.push_back(a[i]);
        pickSeq(a, i + 1, chosen, a[i], best);
        chosen.pop_back();
    }
    pickSeq(a, i + 1, chosen, last, best);
}

vector<int> solve(vector<int>& arr) {
    vector<int>& a = arr;
    vector<int> chosen, best;
    pickSeq(a, 0, chosen, LLONG_MIN, best);
    return best;
}
