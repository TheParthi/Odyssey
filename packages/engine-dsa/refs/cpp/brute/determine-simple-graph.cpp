bool solve(vector<int>& degrees) {
    vector<int> d = degrees;
    while (!d.empty()) {
        sort(d.begin(), d.end(), greater<int>());
        int top = d[0];
        d.erase(d.begin());
        if (top > (int)d.size() || (top > 0 && d[top - 1] == 0)) return false;
        for (int i = 0; i < top; i++) d[i]--;
    }
    return true;
}
